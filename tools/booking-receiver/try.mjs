// Fill in the booking form yourself on this computer and see the message arrive in the 企业微信 group.
//
//   node tools/booking-receiver/try.mjs <text file with the group's push address>           opens http://localhost:8123/
//   node tools/booking-receiver/try.mjs <text file with the group's push address> --check   sends a notice and one made-up booking, then stops
//
// Without a file the messages are only shown here. Every message starts with 【测试】. The push address is never printed.
// Nothing is published and no statistics are sent. The bookings go to try-bookings.jsonl in the system's temp folder,
// which is deleted at the next start. The pages and the receiver are the real ones; only the place the form sends to is this computer.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '../..');
const args = process.argv.slice(2), check = args.includes('--check'), from = args.find(a => !a.startsWith('--'));
const PORT = Number(process.env.PORT || 8123), SITE = `http://localhost:${PORT}`, FILE = path.join(os.tmpdir(), 'try-bookings.jsonl');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.json': 'application/json' };

let hook = '';
if (from) {
  hook = (/https:\/\/qyapi\.weixin\.qq\.com\/cgi-bin\/webhook\/send\?key=[\w-]+/.exec(fs.readFileSync(from).toString('utf8').replace(/\0/g, '')) || [''])[0];
  if (!hook) { console.error('没有在文件里找到企业微信的推送地址（应以 https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key= 开头）'); process.exit(1); }
}

const listen = (s, p = 0) => new Promise((ok, no) => { s.on('error', no); s.listen(p, '127.0.0.1', () => ok(s.address().port)); });
async function group(content, more = {}) {   // one message to the group; gives back 企业微信's own answer
  const text = { ...more, content: '【测试】' + content };
  let code = 0;
  if (hook) code = await fetch(hook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ msgtype: 'text', text }), signal: AbortSignal.timeout(8000) })
    .then(r => r.json()).then(j => j.errcode, e => e.name);
  console.log(hook ? (code === 0 ? '企业微信群已收下：' : `企业微信群没有收下（${code}）：`) : '没有推送地址，只在这里显示：', content.split('\n')[0]);
  if (!hook) console.log(content);
  return code;
}

for (const f of [FILE, FILE + '.told']) fs.rmSync(f, { force: true });
// between the receiver and the group: puts 【测试】 in front
const relay = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', async () => { const { content, ...more } = JSON.parse(b).text; r.end(JSON.stringify({ errcode: await group(content, more) })); }); });
const free = http.createServer(), rport = await listen(free); await new Promise(r => free.close(r));
const rx = spawn(process.execPath, [path.join(HERE, 'server.mjs')], { stdio: 'inherit',
  env: { ...process.env, BOOKING_FILE: FILE, PORT: rport, ORIGINS: SITE, WECOM_WEBHOOK: `http://127.0.0.1:${await listen(relay)}/`, WECOM_MENTION: process.env.WECOM_MENTION || '' } });
const stop = code => { rx.kill(); process.exit(code); };
process.on('SIGINT', () => stop(0)); process.on('SIGTERM', () => stop(0));
const up = async () => { for (let i = 0; i < 50; i++) { if (await fetch(`http://127.0.0.1:${rport}/`).then(() => true, () => false)) return; await new Promise(r => setTimeout(r, 100)); } throw new Error('the receiver does not start'); };
await up();

if (check) {
  let code = await group('官网预约表单接通测试。下一条是编的预约，请不要联系。');
  if (code === 0) {
    const b = { id: 'check' + Date.now(), name: '测试，请不要联系', phone: '13800000000', company: '示例五金厂', product: '卫浴扶手', way: '微信', slot: '上午', agree: true, page: '测试' };
    const s = await fetch(`http://127.0.0.1:${rport}/api/booking`, { method: 'POST', headers: { Origin: SITE, 'Content-Type': 'text/plain' }, body: JSON.stringify(b) }).then(r => r.status);
    for (let i = 0; i < 120 && !fs.readFileSync(FILE + '.told', 'utf8').includes(b.id); i++) await new Promise(r => setTimeout(r, 100));
    const stored = fs.readFileSync(FILE, 'utf8').includes(b.id), told = fs.readFileSync(FILE + '.told', 'utf8').includes(b.id);
    console.log(`接收程序回应 ${s}，${stored ? '已存下' : '没有存下'}，${!hook ? '消息只显示在上面' : told ? '群里已收到' : '群里没有收到'}`);
    code = s === 200 && stored && told ? 0 : 1;
  }
  stop(code === 0 ? 0 : 1);
}

const web = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]);
  if (p === '/api/booking') {
    const on = http.request({ port: rport, host: '127.0.0.1', path: q.url, method: q.method, headers: q.headers }, a => { r.writeHead(a.statusCode, a.headers); a.pipe(r); });
    on.on('error', () => { r.writeHead(502); r.end(); }); q.pipe(on); return;
  }
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(path.join(ROOT, path.sep)) || /[\\/]\.git/.test(f)) { r.writeHead(404); r.end(); return; }
  fs.readFile(f, (e, d) => {
    if (!e && p === '/assets/js/lead-form.js') d = d.toString('utf8').replace(/var SUBMIT_URL = '[^']*'/, "var SUBMIT_URL = '/api/booking'");
    r.writeHead(e ? 404 : 200, { 'content-type': e ? 'text/plain' : TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(e ? '' : d);
  });
});
await listen(web, PORT);
console.log(`打开 ${SITE}/ ，点「预约沟通」填一次。按 Ctrl+C 停止。`);
