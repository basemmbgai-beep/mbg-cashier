/* خادم المزامنة المحلي للجهاز الرئيسي (شبكة المحل فقط — لا يحتاج إنترنت ولا اشتراك).
   run(js) تنفّذ كوداً داخل نافذة البرنامج الرئيسية وتُرجع النتيجة. */
const http = require('http');

function start(opt) {
  const { port, token, run } = opt;
  const srv = http.createServer((req, res) => {
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'content-type,x-token',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Private-Network': 'true'
    };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
    const send = (code, obj) => { res.writeHead(code, Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, cors)); res.end(JSON.stringify(obj)); };
    if (String(req.headers['x-token'] || '') !== String(token)) return send(401, { ok: false, err: 'bad-token' });
    const chunks = []; let size = 0;
    req.on('data', c => { size += c.length; if (size > 120 * 1024 * 1024) { req.destroy(); } else chunks.push(c); });
    req.on('end', async () => {
      try {
        const url = String(req.url || '').split('?')[0];
        const body = Buffer.concat(chunks).toString('utf8');
        const out = await run('window.syncServe(' + JSON.stringify(url) + ',' + JSON.stringify(body) + ')');
        send(200, out);
      } catch (e) { send(500, { ok: false, err: String(e && e.message || e) }); }
    });
  });
  srv.on('error', () => {});
  srv.listen(port, '0.0.0.0');
  return srv;
}

/* طلب HTTP من الجهاز الفرعي إلى الرئيسي (من عملية Electron الرئيسية فلا مشاكل CORS) */
function request(o) {
  return new Promise((resolve) => {
    try {
      const u = new URL(o.url);
      const r = http.request({ hostname: u.hostname, port: u.port || 80, path: u.pathname + u.search, method: o.method || 'GET',
        headers: Object.assign({ 'x-token': o.token || '', 'Content-Type': 'application/json' }, o.body ? { 'Content-Length': Buffer.byteLength(o.body) } : {}), timeout: o.timeout || 6000 }, (res) => {
        const ch = []; res.on('data', c => ch.push(c));
        res.on('end', () => { try { resolve({ ok: true, status: res.statusCode, json: JSON.parse(Buffer.concat(ch).toString('utf8')) }); } catch (e) { resolve({ ok: false, err: 'bad-json' }); } });
      });
      r.on('timeout', () => { r.destroy(); resolve({ ok: false, err: 'timeout' }); });
      r.on('error', (e) => resolve({ ok: false, err: String(e.code || e.message) }));
      if (o.body) r.write(o.body);
      r.end();
    } catch (e) { resolve({ ok: false, err: String(e.message) }); }
  });
}

module.exports = { start, request };
