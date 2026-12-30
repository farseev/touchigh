#!/usr/bin/env node
/* The whole way of a booking, with made-up data: page in Chrome -> booking form -> receiver (server.mjs) -> group message.
 *
 *   npm install --no-save playwright-core && node tools/booking-receiver/test.cjs [folder for screenshots]
 *
 * The pages are served under the real addresses https://touchigh.com and https://touchigh.ai (both point to this machine for
 * this browser only), so the address in lead-form.js, the cross-site rules and the event code are the real ones.
 * touchigh.com is the China edition, built here by tools/build_china.py, touchigh.ai is this folder. Every other host is unreachable. The group is a stand-in, unless WECOM_WEBHOOK is set: then a notice and one booking
 * marked 「测试」 are also sent to that real 企业微信 group. Needs openssl. CHROME_PATH overrides the browser. Exit code 1 on any failure.
 */
const { chromium } = require('playwright-core');
const http = require('http'), https = require('https'), fs = require('fs'), os = require('os'), path = require('path');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '../..'), SHOTS = process.argv[2] || '', REAL = process.env.WECOM_WEBHOOK || '';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'booking-')), FILE = path.join(TMP, 'bookings.jsonl');
const JS = fs.readFileSync(path.join(ROOT, 'assets/js/lead-form.js'), 'utf8');
const COM = path.join(TMP, 'com');   // the China edition
const SURVEY = /WEB_FORM_URL = '([^']*)'/.exec(JS)[1];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const IPHONE = { ...PHONE, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' };
const WECHAT = { ...PHONE, userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36 MicroMessenger/8.0' };
const DESK = { viewport: { width: 1280, height: 800 } };

let failed = 0, port = 0, rx = null, log = '', lose = 0, errcode = 0, wecom = true; const straight = [];   // lose: replies that get lost on the way; errcode: what the group answers
const group = [];
const ok = (what, yes) => { if (!yes) failed++; console.log(yes ? 'ok   ' : 'FAIL ', what); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async f => { for (let i = 0; i < 50 && !f(); i++) await wait(100); return f(); };
const rows = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)) : []);
const listen = (s, p = 0) => new Promise(r => s.listen(p, '127.0.0.1', () => r(s.address().port)));

async function receiver(env) {   // null = stopped; started the way BOOKING-API-zh.md says; the allowed sites are the program's own default
  if (rx) { rx.kill(); await wait(200); }
  if (!env) { rx = null; return; }
  const free = http.createServer(); port = await listen(free); await new Promise(r => free.close(r));
  rx = spawn(process.execPath, [path.join(__dirname, 'server.mjs')], { env: { ...process.env, WECOM_WEBHOOK: '', WECOM_MENTION: '', BOOKING_FILE: FILE, PORT: port, RETRY_SECONDS: 1, ...env }, stdio: ['ignore', 'inherit', 'pipe'] });
  rx.stderr.on('data', d => { log += d; process.stderr.write(d); });
  for (let i = 0; i < 50; i++) { if (await fetch(`http://127.0.0.1:${port}/`).then(() => true, () => false)) return; await wait(100); }
  throw new Error('the receiver does not start');
}

(async () => {
  const robot = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => { if (!errcode) group.push(JSON.parse(b)); r.end(JSON.stringify({ errcode })); }); });
  const hook = `http://127.0.0.1:${await listen(robot)}/send?key=test`;

  const build = (to, edits) => execFileSync('python3', ['-c', 'import sys; sys.path.insert(0, sys.argv[1]); import build_china as b; b.EDITS_FILE = sys.argv[3] or b.EDITS_FILE; b.main(sys.argv[2])', path.join(ROOT, 'tools'), to, edits || ''], { stdio: ['ignore', 'ignore', 'pipe'] });
  build(COM);

  // the web server: files, and /api/booking passed on to the receiver, like nginx on touchigh.com
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=touchigh.com', '-keyout', path.join(TMP, 'k.pem'), '-out', path.join(TMP, 'c.pem')], { stdio: 'ignore' });
  const web = https.createServer({ key: fs.readFileSync(path.join(TMP, 'k.pem')), cert: fs.readFileSync(path.join(TMP, 'c.pem')) }, (q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]);
    if (q.headers.host === 'qyapi.weixin.qq.com') {   // stands in for the real group: takes what a page posts straight to it, and like the real one lets no page read the answer
      if (!wecom) { q.socket.destroy(); return; }
      let b = ''; q.on('data', d => b += d); q.on('end', () => { straight.push({ url: q.url, method: q.method, type: q.headers['content-type'], ...JSON.parse(b) }); r.writeHead(200, { 'content-type': 'application/json' }); r.end('{"errcode":0}'); }); return;
    }
    if (p === '/api/booking') {
      if (/touchigh\.ai/.test(q.headers.host)) { r.writeHead(405); r.end(); return; }   // GitHub Pages takes no form
      const on = http.request({ port, host: '127.0.0.1', path: q.url, method: q.method, headers: { ...q.headers, 'x-real-ip': q.socket.remoteAddress } }, a => { if (lose > 0) { lose--; a.resume(); q.socket.destroy(); return; } r.writeHead(a.statusCode, a.headers); a.pipe(r); });
      on.on('error', () => { r.writeHead(502); r.end(); }); q.pipe(on); return;
    }
    if (p.endsWith('/')) p += 'index.html';
    fs.readFile(path.join(/touchigh\.com/.test(q.headers.host) ? COM : ROOT, p), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(e ? '' : d); });
  });
  const at = await listen(web), here = ['touchigh.com', 'www.touchigh.com', 'touchigh.ai', 'localhost', 'qyapi.weixin.qq.com'].map(h => `MAP ${h} 127.0.0.1:${at}`).join(', ');

  const browser = await chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    args: ['--no-sandbox', '--no-proxy-server', `--host-resolver-rules=${here}, MAP * ~NOTFOUND`],
  });
  const visit = async (url, more, tap = l => l.click(), form = true, zh = true) => {
    const c = await browser.newContext({ ignoreHTTPSErrors: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai', deviceScaleFactor: SHOTS ? 2 : 1, ...more });
    const p = await c.newPage();
    p.on('pageerror', e => ok(`${url}: no script error (${e.message})`, false));
    const asked = p.waitForResponse(r => r.url().endsWith('/api/booking') && r.request().method() === 'GET', { timeout: 5000 }).catch(() => {});
    await p.goto(url, { waitUntil: 'load' });
    if (zh && !url.includes('demo')) await asked;   // the page asks whether the receiver is there
    await wait(100);
    await tap(p.locator('a[href*="calendly.com/a-touchigh"]:visible').first(), p);
    if (!form) return p;
    await p.waitForSelector('.thbf form', { timeout: 5000 });
    return p;
  };
  const fill = async (p, company) => {
    await p.fill('#thbf-name', '测试'); await p.fill('#thbf-phone', '138 0000 0000');
    await p.fill('#thbf-company', company); await p.fill('#thbf-product', '卫浴扶手'); await p.check('[name=agree]');
  };
  const shot = (p, n) => SHOTS && (fs.mkdirSync(SHOTS, { recursive: true }), p.screenshot({ path: path.join(SHOTS, n + '.png') }));
  const sent = p => p.evaluate(() => ({
    all: (window.dataLayer || []).map(a => [].slice.call(a)).filter(a => a[0] === 'event').map(a => a[1] + ' ' + JSON.stringify(a[2])),
    baidu: [...(window._hmt || [])].map(a => [...a].join(' ')), own: [...(window.thTrackQ || [])].map(a => a[1] && a[1].cta),
  }));
  const n = (list, x) => list.filter(y => y === x).length;

  try {
    // both editions carry the same form and say so in the privacy policy; what is for touchigh.com alone stays there
    const read = (dir, f) => fs.readFileSync(path.join(dir, f), 'utf8'), LF = 'assets/js/lead-form.js';
    ok('touchigh.ai and touchigh.com have the same lead-form.js, and it sends to https://touchigh.com/api/booking', read(COM, LF) === JS && /SUBMIT_URL = 'https:\/\/touchigh\.com\/api\/booking'/.test(JS));
    ok('the privacy policy describes the form, on both sites', [ROOT, COM].every(d => read(d, 'zh/privacy/index.html').includes('会在本页打开预约表单') && read(d, 'privacy/index.html').includes('opens a booking form on the page itself')) && read(ROOT, 'zh-hant/privacy/index.html').includes('會在本頁打開預約表單'));
    const EDITS = path.join(TMP, 'edits.json'), CN = path.join(TMP, 'cn'), put = (file, find, replace) => fs.writeFileSync(EDITS, JSON.stringify({ edits: [{ file, find, replace }] }));
    put(LF, "var BIZ_QR_IMG = '';", "var BIZ_QR_IMG = 'x';"); build(CN, EDITS);
    ok('an edit in china_edits.json is only on touchigh.com, with a new ?v= so that no cached copy is used', read(CN, LF).includes("BIZ_QR_IMG = 'x'") && /lead-form\.js\?v=\d+-cn-[0-9a-f]{8}"/.test(read(CN, 'zh/privacy/index.html')));
    put('zh/privacy/index.html', '没有这句话', ''); let stopped = false; try { build(CN, EDITS); } catch (x) { stopped = /0 times instead of once/.test(x.stderr); }
    ok('an edit whose text is no longer there stops the build', stopped);

    // no receiver yet: the page posts to the group itself
    const direct = async (url, more, company) => { const q = await visit(url, more); await fill(q, company); await q.click('.thbf-send'); await q.waitForSelector('.thbf-end, .thbf-fail:visible', { timeout: 5000 }); return q; };
    const thanked = async q => (await q.locator('.thbf-end h2').count()) === 1;
    let d = await direct('https://touchigh.com/', DESK, '示例五金厂'), g = straight[0], s = await sent(d);
    ok('no receiver, touchigh.com: the group gets the booking from the page, once', await thanked(d) && straight.length === 1 && g.method === 'POST' && g.msgtype === 'text' && /^\/cgi-bin\/webhook\/send\?key=[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(g.url));
    ok('in words the colleagues can use', /^官网新预约，请在 1 个工作日内联系\n称呼：测试\n手机号：138 0000 0000\n公司：示例五金厂\n主营产品：卫浴扶手\n(.+\n)*提交时间：\d\d\/\d\d \d\d:\d\d\n来自页面：touchigh\.com\/$/.test(g.text.content));
    ok('and Baidu Tongji and the own tracker count it once', n(s.baidu, '_trackPageview /booking/sent/') === 1 && n(s.baidu, '_trackEvent booking generate_lead nav') === 1 && n(s.own, 'generate-lead-nav') === 1 && !/138|测试|示例|扶手/.test(JSON.stringify(s)));
    d = await direct('https://touchigh.ai/', IPHONE, '示例灯具厂'); s = await sent(d);
    ok('no receiver, touchigh.ai on a phone in the mainland: sent, and counted by the own tracker', await thanked(d) && straight.length === 2 && s.own.filter(x => /^generate-lead-/.test(x)).length === 1);
    const abroad = await visit('https://touchigh.ai/zh-hant/', { ...DESK, timezoneId: 'Asia/Singapore' });
    const ga = await abroad.waitForSelector('script[src^="https://www.googletagmanager.com/gtag/js?id=G-"]', { state: 'attached', timeout: 8000 }).then(() => true, () => false);
    await fill(abroad, '示例家具廠'); await abroad.click('.thbf-send'); await abroad.waitForSelector('.thbf-end');
    ok('no receiver, touchigh.ai from abroad: sent, and Google Analytics gets generate_lead once', straight.length === 3 && ga && (await sent(abroad)).all.filter(x => x === 'generate_lead {"location":"nav","form":"booking"}').length === 1);
    d = await direct('https://localhost/', DESK, '示例'); ok('from any other host the message is marked 【测试】', straight.length === 4 && straight[3].text.content.startsWith('【测试】官网新预约'));
    d = await visit('https://touchigh.com/', DESK); await fill(d, '机器人'); await d.evaluate(() => { document.querySelector('.thbf-hp input').value = 'x'; }); await d.click('.thbf-send'); await d.waitForSelector('.thbf-end');
    ok('a robot that fills the hidden field is not sent and not counted', straight.length === 4 && !(await sent(d)).all.some(x => x.startsWith('generate_lead')));
    d = await visit('https://touchigh.com/', DESK); await fill(d, '长'.repeat(60)); await d.fill('#thbf-product', '长'.repeat(80)); await d.click('.thbf-more, summary').catch(() => {}); await d.click('.thbf-send'); await d.waitForSelector('.thbf-end');
    ok('a long booking stays under the 2048 bytes 企业微信 takes', Buffer.byteLength(straight[4].text.content) <= 2048);
    wecom = false; d = await direct('https://touchigh.com/', DESK, '示例泵厂'); s = await sent(d);
    ok('企业微信 not reachable: not counted, what was typed stays, the questionnaire is offered', !(await thanked(d)) && straight.length === 5 && !s.all.some(x => x.startsWith('generate_lead')) && (await d.inputValue('#thbf-company')) === '示例泵厂' && await d.isVisible('.thbf-alt'));
    wecom = true; await d.click('.thbf-send'); await d.waitForSelector('.thbf-end'); ok('and a second try goes through', straight.length === 6);
    await receiver({ WECOM_WEBHOOK: '' });
    d = await direct('https://touchigh.com/', DESK, '示例'); ok('receiver without the address of the group: the page posts itself', await thanked(d) && straight.length === 7 && rows().length === 0);
    await receiver({ WECOM_WEBHOOK: hook, WECOM_MENTION: '13900000000' });

    // touchigh.com, computer
    let p = await visit('https://touchigh.com/', DESK);
    ok('the consent box is not ticked for the visitor', !(await p.isChecked('[name=agree]')));
    await shot(p, '1-computer-form');
    await p.click('.thbf-send'); await wait(300);
    ok('an empty form is not sent', rows().length === 0 && await p.isVisible('.thbf form'));
    await fill(p, '示例五金厂'); await p.uncheck('[name=agree]'); await p.click('.thbf-send'); await wait(300);
    ok('nothing is sent without consent', rows().length === 0);
    await p.check('[name=agree]');
    await p.evaluate(() => { const b = document.querySelector('.thbf-send'); b.click(); b.click(); });
    await p.waitForSelector('.thbf-end');
    ok('touchigh.com, computer: the visitor sees 「已收到您的预约」', (await p.textContent('.thbf-end h2')) === '已收到您的预约');
    await shot(p, '2-computer-received');
    ok('a double click is stored once', rows().length === 1 && rows()[0].phone === '138 0000 0000' && rows()[0].agree === true);
    await until(() => group.length);
    const m = group[0] && group[0].text;
    ok('the group gets one message with name, phone, company and product', group.length === 1 && ['测试', '138 0000 0000', '示例五金厂', '卫浴扶手'].every(x => m.content.includes(x)));
    ok('the colleague in charge is @-ed', m && m.mentioned_mobile_list.join() === '13900000000');
    let e = await sent(p);
    ok('Baidu Tongji gets the submission once, as an event and as a page view', n(e.baidu, '_trackEvent booking generate_lead nav') === 1 && n(e.baidu, '_trackPageview /booking/sent/') === 1);
    ok('the own tracker gets the submission once', n(e.own, 'generate-lead-nav') === 1);
    ok('nothing the visitor typed is in any event', !/138|测试|示例|扶手/.test(JSON.stringify(e)));

    // touchigh.ai from the mainland: the form goes to the other site, so the browser's cross-site rules count
    p = await visit('https://touchigh.ai/', IPHONE); await shot(p, '3-phone-form');
    await fill(p, '示例灯具厂'); await p.click('.thbf-send'); await p.waitForSelector('.thbf-end');
    ok('touchigh.ai, iPhone: received across sites', rows().length === 2 && rows()[1].page.startsWith('touchigh.ai'));
    await shot(p, '4-phone-received');
    p = await visit('https://touchigh.ai/zh-hant/', WECHAT);
    await fill(p, '示例家具廠'); await p.click('.thbf-send'); await p.waitForSelector('.thbf-end');
    ok("touchigh.ai, traditional Chinese, WeChat's browser: received", rows().length === 3 && rows()[2].company === '示例家具廠');
    p = await visit('https://www.touchigh.com/', DESK);
    await fill(p, '示例玩具厂'); await p.click('.thbf-send'); await p.waitForSelector('.thbf-end');
    ok('www.touchigh.com: received', rows().length === 4);
    await until(() => group.length === 4); ok('one message per booking', group.length === 4);

    // only Chinese pages use the form
    const cal = async url => { const q = await visit(url, DESK, async (l, x) => { await x.evaluate(() => { window.__cal = []; window.Calendly = { initPopupWidget: o => window.__cal.push(o.url) }; }); await l.click(); }, false, false); return (await q.evaluate(() => window.__cal.length)) === 1 && !(await q.locator('.thbf').count()); };
    ok('English, Japanese and Arabic pages still open Calendly, with the receiver running', (await Promise.all(['https://touchigh.ai/ja/', 'https://touchigh.ai/ar/', 'https://touchigh.ai/blog/en/', 'https://touchigh.com/blog/en/', 'https://touchigh.com/?lang=en'].map(cal))).every(Boolean));

    ok('with the receiver running the page posts nothing to the group itself', straight.length === 7);

    // things visitors do: double click, select text past the edge, paste a number from the contacts, correct a typo
    await receiver({ WECOM_WEBHOOK: hook });
    p = await visit('https://touchigh.com/', DESK, l => l.dblclick()); await wait(200);
    ok('a double click on the button leaves the form open', await p.isVisible('.thbf form'));
    await p.fill('#thbf-phone', '\u202d１３８００００００００\u202c'); await wait(500);
    const box = await p.locator('#thbf-phone').boundingBox();
    await p.mouse.move(box.x + 40, box.y + 10); await p.mouse.down(); await p.mouse.move(1270, box.y + 10, { steps: 5 }); await p.mouse.up(); await wait(100);
    ok('selecting text past the edge of the card leaves the form open', await p.isVisible('.thbf form'));
    await p.fill('#thbf-name', '测试'); await p.fill('#thbf-company', '示例工具厂'); await p.fill('#thbf-product', '螺丝刀'); await p.check('[name=agree]');
    let had = rows().length; lose = 9;   // a browser may send once more by itself, so lose those too
    await p.click('.thbf-send'); await p.waitForSelector('.thbf-fail:visible', { timeout: 5000 }); lose = 0;
    ok('a number pasted with invisible marks and full-width digits is taken', rows().length === had + 1 && rows()[had].phone === '13800000000');
    await p.keyboard.press('Escape'); await p.locator('a[href*="calendly.com/a-touchigh"]:visible').first().click();   // close, open again
    await p.check('[name=agree]'); lose = 9;
    await p.click('.thbf-send'); await p.waitForSelector('.thbf-fail:visible', { timeout: 5000 }); lose = 0;
    ok('the reply got lost and the same is sent again: stored once', rows().length === had + 1);
    await p.fill('#thbf-phone', '13900000001'); await p.click('.thbf-send'); await p.waitForSelector('.thbf-end');
    ok('a corrected number after a lost reply is stored, not dropped', rows().length === had + 2 && rows()[had + 1].phone === '13900000001');
    e = await sent(p); ok('and counts as one submission', n(e.baidu, '_trackEvent booking generate_lead nav') === 1);
    p = await visit('https://touchigh.com/', DESK); await fill(p, '机器人');
    await p.evaluate(() => { document.querySelector('.thbf-hp input').value = 'x'; }); had = rows().length;
    await p.click('.thbf-send'); await p.waitForSelector('.thbf-end'); e = await sent(p);
    ok('a robot that fills the hidden field is not stored and not counted', rows().length === had && !e.all.some(x => x.startsWith('generate_lead')));
    p = await visit('https://localhost/?booking=demo', DESK); await fill(p, '预览'); let calls = 0; p.on('request', r => { if (r.method() === 'POST') calls++; });
    await p.click('.thbf-send'); await p.waitForSelector('.thbf-end'); await wait(200);
    ok('?booking=demo sends nothing', calls === 0 && rows().length === had);
    ok('no CSS that browsers before 2021 drop from the popup (inset)', !/\.thlf-back\{[^}]*inset:/.test(JS));

    // the group does not take messages for a while, then the receiver starts again
    const told = c => group.filter(g => g.text.content.includes(c)).length;
    errcode = 45009; await receiver({ WECOM_WEBHOOK: hook });
    p = await visit('https://touchigh.com/', DESK); await fill(p, '示例水泵厂'); await p.click('.thbf-send'); await p.waitForSelector('.thbf-end');
    await until(() => log.includes('NOT DELIVERED yet'));
    ok('the group refuses: the visitor is still told it was received, and the log says so', rows().at(-1).company === '示例水泵厂' && log.includes('NOT DELIVERED yet') && !told('示例水泵厂'));
    errcode = 0; await until(() => told('示例水泵厂'));
    ok('it is sent again until the group has it', told('示例水泵厂') === 1);
    // it sends first and notes it right after: stopped in between it would send once more (better twice than never)
    await until(() => fs.readFileSync(FILE + '.told', 'utf8').includes(rows().at(-1).id));
    const all = group.length; await receiver({ WECOM_WEBHOOK: hook }); await wait(1500);
    ok('after a restart nothing is sent twice', group.length === all && told('示例水泵厂') === 1);

    // the receiver goes down while the form is open
    p = await visit('https://touchigh.com/', IPHONE); await fill(p, '示例包装厂');
    const side = await visit('https://touchigh.com/', { ...IPHONE, viewport: { width: 667, height: 375 } });
    const old = await visit('https://touchigh.com/', IPHONE, async (l, q) => {   // an old browser, and a server that never answers
      await q.evaluate(() => { delete window.AbortController; window.fetch = () => new Promise(() => {}); const t = window.setTimeout; window.setTimeout = (f, ms) => t(f, ms === 15000 ? 300 : ms); });
      await l.click();
    });
    await receiver(null);
    ok('the questionnaire is not offered before a failure', !(await p.isVisible('.thbf-alt')));
    await p.click('.thbf-send'); await p.waitForSelector('.thbf-fail:visible', { timeout: 20000 });
    e = await sent(p);
    ok('server down: what was typed stays, no submission is counted', (await p.inputValue('#thbf-company')) === '示例包装厂' && !e.all.some(x => x.startsWith('generate_lead')) && !e.baidu.some(x => x.includes('/booking/sent/')));
    await shot(p, '5-phone-server-down');
    const gone = p.waitForRequest(r => r.isNavigationRequest(), { timeout: 5000 }).then(r => r.url(), () => '');
    await p.click('.thbf-alt'); ok('server down: the questionnaire is offered and opens', (await gone) === SURVEY);

    p = side; await fill(p, '示例包装厂'); await p.click('.thbf-send');
    await p.waitForSelector('.thbf-fail:visible', { timeout: 20000 });
    ok('server down, phone held sideways: the questionnaire button can be seen', await p.isVisible('.thbf-alt'));
    p = old;
    await fill(p, '示例包装厂'); await p.click('.thbf-send');
    ok('no answer: the wait ends, in old browsers too', await p.waitForSelector('.thbf-fail:visible', { timeout: 3000 }).then(() => true, () => false));

    // back up: the same visitor can send, and what must be refused
    await receiver({ WECOM_WEBHOOK: hook });
    const post = (body, origin = 'https://touchigh.com') => fetch(`http://127.0.0.1:${port}/api/booking`, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'text/plain' }, body: typeof body === 'string' ? body : JSON.stringify(body) }).then(r => r.status);
    const good = { id: 'x1', name: 'a', phone: '13800000000', company: 'c', product: 'p', agree: true }, before = rows().length;
    ok('refused: another website, no consent, no phone number, junk, too long', (await post(good, 'https://example.org')) === 403 && (await post({ ...good, agree: false })) === 400
      && (await post({ ...good, phone: 'abc' })) === 400 && (await post('{')) === 400 && (await post('x'.repeat(9000)).catch(() => 0)) !== 200);
    ok('a filled hidden field is dropped', (await post({ ...good, fax: '1' })) === 200 && rows().length === before);
    log = ''; await post('{"name":张三,"phone":13800000000}'); await wait(100);
    ok('nothing of a broken request is in the log', log.includes('bad JSON') && !/张|138/.test(log));
    await receiver({ WECOM_WEBHOOK: hook });
    await Promise.all([1, 2, 3].map(() => post(good))); await receiver({ WECOM_WEBHOOK: hook }); await post(good);
    ok('the same booking three times at once and once more after a restart is stored once', rows().length === before + 1);
    const none = spawn(process.execPath, [path.join(__dirname, 'server.mjs')], { env: { ...process.env, WECOM_WEBHOOK: '', BOOKING_FILE: path.join(TMP, 'none', 'x.jsonl'), PORT: 0 }, stdio: 'ignore' });
    ok('it does not start when it cannot store anything', (await Promise.race([new Promise(r => none.on('exit', r)), wait(3000)])) === 1); none.kill();
    let last; for (let i = 0; i < 12; i++) last = await post({ ...good, id: 'r' + i });
    ok('more than 10 an hour from one address are refused', last === 429);

    if (REAL) {   // one booking to the real group
      let code = 'no answer';     // passes the receiver's messages on, to see what the group itself answers
      const relay = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', async () => {
        code = await fetch(REAL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: b }).then(x => x.json()).then(x => x.errcode, x => x.name);
        r.end(JSON.stringify({ errcode: code })); }); });
      await receiver({ WECOM_WEBHOOK: `http://127.0.0.1:${await listen(relay)}/`, WECOM_MENTION: process.env.WECOM_MENTION || '', RETRY_SECONDS: 30,
        BOOKING_FILE: path.join(TMP, 'real.jsonl') });   // a new file, or the made-up bookings above would go to the real group
      const say = { msgtype: 'text', text: { content: '【测试】官网预约表单接通测试。下一条是编的预约，请不要联系。' } };
      const r = await fetch(REAL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(say) }).then(x => x.json()).catch(x => ({ errcode: x.name }));
      ok(`the real 企业微信 group takes messages (errcode ${r.errcode})`, r.errcode === 0);   // never print the address
      ok('a test booking is stored', (await post({ ...good, id: 'real' + Date.now(), name: '测试，请不要联系', company: '示例五金厂', product: '卫浴扶手' })) === 200);
      for (let i = 0; i < 100 && code === 'no answer'; i++) await wait(100);
      ok(`the real group takes the booking message (errcode ${code})`, code === 0);
      relay.close();
    } else console.log('note  no WECOM_WEBHOOK: a stand-in was used for the 企业微信 group');
  } catch (x) { ok('the test runs to the end: ' + x.message.split('\n')[0], false); }

  if (group[0]) console.log('\nWhat the group gets:\n' + group[0].text.content);
  await receiver(null); await browser.close(); web.close(); robot.close(); fs.rmSync(TMP, { recursive: true, force: true });
  console.log(failed ? `\n${failed} FAILED` : '\nall passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); if (rx) rx.kill(); process.exit(1); });
