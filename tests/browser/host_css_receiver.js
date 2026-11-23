/* One-shot receiver for the host app's stylesheets, used by tests/browser/look_sweep.js.
   Run: node tests/browser/host_css_receiver.js [allowedOrigin]   (listens on 127.0.0.1:8765, exits after one POST /css).
   With allowedOrigin (for example the app's origin) any request with a different Origin header gets 403.
   Writes tests/browser/fixtures/host-css/NN-<name>.css in cascade order and manifest.json
   { capturedFrom, files }. The folder is git-ignored.

   Browser side: open the app page (read-only, f?p=139:2), then run this in its console:

   (async () => {
     const sheets = [], skipped = [];
     for (const s of document.styleSheets) {
       const o = s.ownerNode;
       if (o && o.tagName === 'STYLE' && /\/\* vd-flutter \*\//.test(o.textContent)) { skipped.push('vd-flutter style'); continue; }
       let text = '', name = '';
       if (s.href) { name = s.href.split('?')[0].split('/').slice(-2).join('-'); try { text = await (await fetch(s.href)).text(); } catch (e) { skipped.push(s.href + ' (' + e.message + ')'); continue; } }
       else if (o && o.tagName === 'STYLE') { name = 'inline-' + sheets.length; text = o.textContent; }
       else { skipped.push('unreadable sheet'); continue; }
       sheets.push({ name, text });
     }
     const r = await fetch('http://127.0.0.1:8765/css', { method: 'POST', headers: { 'Content-Type': 'text/plain' },
       body: JSON.stringify({ url: location.href.replace(/[?#].*$/, ''), sheets }) });
     console.log(await r.text());
     console.log('skipped sheets: ' + (skipped.length ? skipped.join(', ') : 'none'));
   })();
*/
const http = require('http');
const fs = require('fs');
const path = require('path');

const ALLOWED = process.argv[2] || '';
const MAX_BODY = 20 * 1024 * 1024;
const DIR = path.join(__dirname, 'fixtures', 'host-css');
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': '*',
  'Access-Control-Allow-Private-Network': 'true' };

const server = http.createServer((req, res) => {
  if (ALLOWED && req.headers.origin !== ALLOWED) { res.writeHead(403, CORS); return res.end(); }
  if (req.method === 'OPTIONS') { res.writeHead(204, CORS); return res.end(); }
  if (req.method !== 'POST' || req.url !== '/css') { res.writeHead(404, CORS); return res.end(); }
  let body = '', size = 0, tooBig = false;
  req.setEncoding('utf8');
  req.on('data', (d) => {
    if (tooBig) return;
    size += Buffer.byteLength(d);
    if (size > MAX_BODY) { tooBig = true; body = ''; res.writeHead(413, CORS); res.end(); return; }
    body += d;
  });
  req.on('end', () => {
    if (tooBig) return;
    try {
      const data = JSON.parse(body);
      const sheets = Array.isArray(data.sheets) ? data.sheets : [];
      fs.mkdirSync(DIR, { recursive: true });
      fs.readdirSync(DIR).forEach((f) => { if (/\.css$|^manifest\.json$/.test(f)) fs.unlinkSync(path.join(DIR, f)); });
      const files = sheets.map((s, i) => {
        const name = String(s.name || 'sheet').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/\.css$/i, '').slice(0, 80);
        const file = String(i + 1).padStart(2, '0') + '-' + name + '.css';
        fs.writeFileSync(path.join(DIR, file), String(s.text || ''));
        return file;
      });
      fs.writeFileSync(path.join(DIR, 'manifest.json'), JSON.stringify({ capturedFrom: (() => { try { return new URL(String(data.url)).pathname; } catch (e) { return ''; } })(), files }, null, 2));
      res.writeHead(200, Object.assign({ 'Content-Type': 'application/json' }, CORS));
      res.end(JSON.stringify({ ok: true, count: files.length }));
      console.log('captured ' + files.length + ' sheets into ' + DIR);
    } catch (e) {
      res.writeHead(400, CORS); res.end(JSON.stringify({ ok: false, error: String(e.message) }));
      console.error('bad request: ' + e.message); return;
    }
    server.close(); setTimeout(() => process.exit(0), 100);
  });
});
server.listen(8765, '127.0.0.1', () => console.log('waiting for POST http://127.0.0.1:8765/css'));
