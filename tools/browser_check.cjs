#!/usr/bin/env node
/* Browser check: opens the built pages in Chrome at phone, tablet and desktop widths and uses them.
 *
 *   npm install --no-save playwright-core && node tools/browser_check.cjs
 *
 * check_site.py reads the HTML; this script checks what a visitor gets, on every language version of the
 * home page plus one page of each other type:
 *   - every width: no sideways scrolling, a one-row header, no script errors, no text printed over other text,
 *     no split numbers, no button text outside its button
 *     (long words in German, Russian, Spanish… overflow narrow columns), also with letters 5% wider, because
 *     phones and CI machines use other fonts than this one; if the nav links are folded,
 *     the menu button is there, opens a menu with every link and Log in, and Escape closes it
 *   - every booking, Log in, blog and paper link: one tap sends exactly one GA event, with a location
 *   - booking opens the questionnaire named in lead-form.js (or, when it names none, the WeCom form popup) on Chinese
 *     pages and the Calendly popup on all other pages; from a phone browser the questionnaire opens in the same tab.
 *     With PUSH set in lead-form.js, or when the receiver (SUBMIT_URL) answers, Chinese pages open our own form instead
 *   - on touchigh.com the booking events reach both the China team's tracker and Baidu Tongji
 * Nothing leaves the machine: other hosts are blocked and Calendly is a stub. Exit code 1 on any failure.
 * CHROME_PATH overrides the browser (default: the installed Google Chrome).
 */
const { chromium } = require('playwright-core');
const http = require('http'), fs = require('fs'), path = require('path');

const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const HOMES = ['/', '/?lang=en', ...['zh-hant', 'ja', 'ko', 'th', 'vi', 'id', 'ms', 'hi', 'fil', 'es', 'fr', 'de', 'pt', 'ar', 'ru'].map(c => `/${c}/`)];
const OTHERS = ['/supplier-ai-visibility/', '/amazon-ads-autopilot/?lang=en', '/blog/', '/blog/en/', '/blog/ja/',
  '/blog/zh/factory-to-brand-seo-aeo-geo-us/', '/blog/factory-to-brand-seo-aeo-geo-us/', '/blog/de/pepsi-india-case-study/', '/privacy/', '/zh/privacy/', '/zh-hant/terms/'];
const WIDTHS = [360, 390, 430, 768, 1024, 1280];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
const CALENDLY = 'window.Calendly={initPopupWidget:function(o){(window.__cal=window.__cal||[]).push(o.url)}};';
const LF = fs.readFileSync(path.join(ROOT, 'assets/js/lead-form.js'), 'utf8'), OWN = /var PUSH = '[^']+'/.test(LF);
const SURVEY = (/WEB_FORM_URL = '([^']*)'/.exec(LF) || [])[1] || '';
const failures = [];

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => {
    res.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
    res.end(e ? '' : d);
  });
});

async function newPage(browser, base, width, more) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, reducedMotion: 'reduce', ...more });
  await ctx.route(u => !u.href.startsWith(base), r => r.request().url().endsWith('/external/widget.js')
    ? r.fulfill({ contentType: 'text/javascript', body: CALENDLY }) : r.abort());
  return ctx.newPage();
}

// Runs in the page: pairs of visible text lines that cover each other.
function textOverlaps() {
  const lines = [], found = new Set(), walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const e = n.parentElement;
    if (!n.data.trim() || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || e.closest('header,script,style,svg,.skip')
      || (e.closest('details:not([open])') && !e.closest('summary'))) continue;
    const range = document.createRange(), size = parseFloat(getComputedStyle(e).fontSize);
    range.selectNodeContents(n);
    for (const b of range.getClientRects()) {
      const pad = Math.max(0, (b.height - size) / 2);   // compare the letters, not the line box
      if (b.width > 3) lines.push({ e, t: n.data.trim().slice(0, 30), l: b.left, r: b.right, top: b.top + pad, bottom: b.bottom - pad });
    }
  }
  lines.sort((a, b) => a.top - b.top);
  lines.forEach((a, i) => {
    for (let j = i + 1; j < lines.length && lines[j].top < a.bottom - 3; j++) {
      const b = lines[j];
      if (a.e !== b.e && Math.min(a.r, b.r) - Math.max(a.l, b.l) > 3) found.add(`"${a.t}" and "${b.t}"`);
    }
  });
  return [...found];
}

// Runs in the page: numbers split over two lines, button text that leaves its button, header buttons on two lines.
function brokenText() {
  const found = new Set(), walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const e = n.parentElement, t = n.data.trim();
    if (!t || !e.checkVisibility({ visibilityProperty: true }) || e.closest('script,style,svg,.skip')) continue;
    const range = document.createRange(), btn = e.closest('.th-btn');
    range.selectNodeContents(n);
    const lines = [...range.getClientRects()].filter(b => b.width > 3), tops = new Set(lines.map(b => Math.round(b.top)));
    if (tops.size > 1 && /^[\d.,\s]+$/.test(t)) found.add(`the number "${t}" is split over ${tops.size} lines`);
    if (!btn) continue;
    const box = btn.getBoundingClientRect(), size = parseFloat(getComputedStyle(e).fontSize);
    if (tops.size > 1 && btn.closest('header')) found.add(`header button "${t}" takes ${tops.size} lines`);
    if (lines.some(b => { const pad = Math.max(0, (b.height - size) / 2); return b.top + pad < box.top || b.bottom - pad > box.bottom || b.left < box.left || b.right > box.right + 1; }))
      found.add(`text runs out of the button "${t.slice(0, 30)}"`);
  }
  return [...found];
}

// Runs in the page: every letter takes 5% of its size more room, like a phone whose own font is wider than Inter.
// Uses an attribute, not inline styles: the page's CSS selects on style="…".
function widenLetters() {
  const all = [...document.querySelectorAll('body *')].filter(e => !e.closest('svg,script,style'));
  const px = all.map(e => { const c = getComputedStyle(e); return ((parseFloat(c.letterSpacing) || 0) + 0.05 * parseFloat(c.fontSize)).toFixed(2); });
  all.forEach((e, i) => e.setAttribute('data-wide', px[i]));
  const css = document.createElement('style');
  css.textContent = [...new Set(px)].map(v => `[data-wide="${v}"]{letter-spacing:${v}px!important}`).join('');
  document.head.append(css);
  dispatchEvent(new Event('resize'));   // the header measures itself again, as it does once the fonts are in
}

async function checkLayout(page, base, url, width) {
  const fail = m => failures.push(`${url} @${width}px: ${m}`);
  const onError = e => fail(`script error: ${e.message}`);
  page.on('pageerror', onError);
  await page.goto(base + url);
  const look = () => page.evaluate(() => {
    const seen = e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
    const h = document.querySelector('header'), links = [...h.querySelectorAll('nav a')];
    const row = [...h.querySelectorAll('.brand,a[href="#top"],.lm-btn,.menu-btn,.th-menu,a[href*="calendly.com"],a[href*="pro.touchigh.ai"]')]
      .filter(e => seen(e) && !e.closest('nav')).map(e => e.getBoundingClientRect()).sort((a, b) => a.left - b.left);
    return {
      over: document.documentElement.scrollWidth - innerWidth, height: h.getBoundingClientRect().height,
      out: row.some(b => b.left < -1 || b.right > innerWidth + 1), overlap: row.some((b, i) => i && b.left < row[i - 1].right - 1),
      wrapped: links.some(a => seen(a) && a.getBoundingClientRect().height > 40) && !h.matches('.open') && !h.querySelector('nav.open'),
      nav: links.filter(seen).length, menu: [...h.querySelectorAll('.menu-btn,.th-menu')].some(seen),
      login: [...h.querySelectorAll('a[href*="pro.touchigh.ai"]')].some(seen),
    };
  });
  const home = HOMES.includes(url), r = await look();
  if (r.over > 1 && home) fail(`page scrolls sideways by ${r.over}px`);
  if (r.out) fail('header runs off the screen');
  if (r.overlap) fail('header items overlap');
  if (home && (r.wrapped || r.height > 72)) fail('header wraps onto a second line');
  if (home) for (const o of await page.evaluate(textOverlaps)) fail(`text overlaps: ${o}`);
  if (home) for (const o of await page.evaluate(brokenText)) fail(o);
  if (r.nav < 5) {
    if (!r.menu) fail('nav links are hidden and there is no menu button');
    else {
      await page.click('header .menu-btn, header .th-menu');
      const o = await look();
      if (o.nav < 5) fail(`menu opens with ${o.nav} links`);
      if (home && !o.login) fail('no Log in in the open menu');
      if (home) {
        await page.keyboard.press('Escape');
        if ((await look()).nav) fail('Escape does not close the menu');
      }
    }
  } else if (home && !r.login) fail('no Log in in the header');
  if (home) {
    await page.evaluate(widenLetters);
    const w = await look();
    if (w.over > 1) fail(`with a wider font the page scrolls sideways by ${w.over}px`);
    if (w.out || w.overlap) fail('with a wider font the header does not fit');
    for (const o of await page.evaluate(textOverlaps)) fail(`with a wider font text overlaps: ${o}`);
    for (const o of await page.evaluate(brokenText)) fail(`with a wider font ${o}`);
  }
  page.off('pageerror', onError);
}

async function checkClicks(page, base, url) {
  await page.goto(base + url);
  await page.waitForTimeout(150);
  const zh = await page.evaluate(() => /^zh/i.test(document.documentElement.lang));
  const out = await page.evaluate(([home, survey]) => {
    addEventListener('click', e => e.preventDefault());                       // stay on the page
    const events = () => dataLayer.filter(a => a[0] === 'event');
    const res = [], opened = [];
    window.open = u => { opened.push(String(u)); return null; };              // the questionnaire opens in a new tab
    for (const a of document.querySelectorAll('a[href]')) {
      const h = a.getAttribute('href');
      if (a.dataset.short || a.closest('.thlf-back')) continue;
      const want = h.startsWith('https://calendly.com/') ? 'book_call_click'
        : h.startsWith('https://pro.touchigh.ai') && (home || a.closest('header')) ? (/pro_click/.test(a.getAttribute('onclick')) ? 'pro_click' : 'login_click')
          : home && h.startsWith('/blog/') ? 'blog_click'
            : home && /^https:\/\/(dl\.acm|doi)\.org\//.test(h) ? 'paper_click' : null;
      if (!want) continue;
      const before = events().length, cal = (window.__cal || []).length, tabs = opened.length;
      a.click();
      const got = events().slice(before), hit = got.filter(e => e[1] === want);
      const form = document.querySelector('.thlf-back');
      const bad = hit.length !== 1 ? `${want} sent ${hit.length} times` : !(hit[0][2] || {}).location ? `${want} has no location` : null;
      const popup = want === 'book_call_click' ? (form ? 'form' : opened.length > tabs ? (opened[tabs] === survey ? 'form' : opened[tabs]) : (window.__cal || []).length > cal ? 'calendly' : 'none') : null;
      if (form) form.querySelector('.thlf-x').click();
      res.push({ want, text: a.textContent.trim().slice(0, 30), loc: hit[0] && (hit[0][2] || {}).location, bad, popup });
    }
    return res;
  }, [HOMES.includes(url), SURVEY]);
  if (!out.some(r => r.want === 'book_call_click')) failures.push(`${url}: no booking link found`);
  for (const r of out) {
    if (r.bad) failures.push(`${url}: "${r.text}" ${r.bad}`);
    if (r.popup && r.popup !== (zh ? 'form' : 'calendly')) failures.push(`${url}: "${r.text}" opens ${r.popup}, expected ${zh ? 'the form or questionnaire' : 'Calendly'}`);
  }
  return out.length;
}

// A phone browser leaves the page for the questionnaire in the same tab. With `up` the receiver answers: our own form opens on the page.
async function checkPhoneBooking(browser, base, url, up) {
  const page = await newPage(browser, base, 390, { isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  if (up) await page.context().route('https://touchigh.com/api/booking', r => r.fulfill({ json: { ok: true }, headers: { 'access-control-allow-origin': '*' } }));
  const left = page.waitForRequest(r => r.isNavigationRequest() && !r.url().startsWith(base + url), { timeout: 5000 }).then(r => r.url(), () => 'nothing');
  await page.goto(base + url);
  await page.waitForTimeout(up ? 500 : 150);   // a visitor may tap before the receiver has answered
  await page.evaluate(() => document.querySelector('a[href*="calendly.com/a-touchigh"]').click());
  if (up || OWN) {
    if (!await page.waitForSelector('.thbf form', { timeout: 3000 }).then(() => true, () => false)) failures.push(`${url}: our own booking form does not open in a phone browser`);
    return;
  }
  const got = await left;
  if (got !== SURVEY) failures.push(`${url}: booking from a phone browser opens ${got}, expected ${SURVEY}`);
}

// On touchigh.com every event must reach both the China team's tracker and Baidu Tongji (the page is served under that name, both are stubs).
async function checkChinaEvents(browser, base) {
  const page = await newPage(browser, base, 1280), fail = m => failures.push(`touchigh.com: ${m}`);
  await page.context().route('https://touchigh.com/**', async r => r.fulfill({ response: await page.request.get(base + new URL(r.request().url()).pathname) }));
  await page.goto('https://touchigh.com/');
  await page.waitForFunction(() => window._hmt && window.thTrack && document.readyState === 'complete', null, { timeout: 5000 }).catch(() => {});
  const got = await page.evaluate(() => {
    window.open = () => null;
    [...document.querySelectorAll('header a[href*="calendly.com/a-touchigh"]')].find(a => a.checkVisibility()).click();
    gtag('event', 'generate_lead', { location: 'test' });
    return { baidu: [...(window._hmt || [])].map(a => [...a].join(' ')), own: [...(window.thTrackQ || [])].map(a => a[1] && a[1].cta) };
  });
  for (const e of ['booking book_call_click nav', 'booking generate_lead test']) if (got.baidu.filter(x => x === '_trackEvent ' + e).length !== 1) fail(`Baidu does not get "${e}" once`);
  for (const e of ['/booking/opened/', '/booking/sent/']) if (got.baidu.filter(x => x === '_trackPageview ' + e).length !== 1) fail(`Baidu does not get the page view ${e} once`);
  for (const e of ['book-call-click-nav', 'generate-lead-test']) if (got.own.filter(x => x === e).length !== 1) fail(`track.js does not get "${e}" once`);
}

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] } : { channel: 'chrome' });
  let clicks = 0;
  try {
    await Promise.all([
      ...WIDTHS.map(async w => { const p = await newPage(browser, base, w); for (const u of [...HOMES, ...OTHERS]) await checkLayout(p, base, u, w); }),
      (async () => { const p = await newPage(browser, base, 1280); for (const u of [...HOMES, ...OTHERS]) clicks += await checkClicks(p, base, u); })(),
      checkChinaEvents(browser, base),
      ...(SURVEY ? ['/', '/zh-hant/', '/blog/', '/zh/privacy/'] : []).flatMap(u => [checkPhoneBooking(browser, base, u), checkPhoneBooking(browser, base, u, true)]),
    ]);
  } catch (e) { failures.push('check stopped: ' + e.message); }
  await browser.close();
  server.close();
  failures.forEach(f => console.log('FAIL:', f));
  console.log(`${HOMES.length + OTHERS.length} pages at ${WIDTHS.length} widths, ${clicks} links tapped, ${failures.length} failures`);
  process.exit(failures.length ? 1 : 0);
});
