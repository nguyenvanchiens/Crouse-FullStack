// Static server tối giản cho lúc phát triển: `node server.js` rồi mở http://localhost:5173
// Gửi đúng các header trong _headers (kể cả CSP), để lỗi do CSP lộ ra ở máy thay vì sau khi deploy.
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(process.env.ROOT || __dirname);
const PORT = Number(process.env.PORT) || 5173;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.wasm': 'application/wasm', '.gz': 'application/gzip'
};
const SECURITY = Object.fromEntries(fs.readFileSync(path.join(__dirname, '_headers'), 'utf8').replace(/\r/g, '').split('\n').slice(1)
  .reduce((a, l) => { if (a.end || !/^\s+\S/.test(l)) a.end = true; else { const i = l.indexOf(':'); a.push([l.slice(0, i).trim(), l.slice(i + 1).trim()]); } return a; }, []));

http.createServer((req, res) => {
  let urlPath;
  try { urlPath = decodeURIComponent(req.url.split('?')[0]); } catch (e) { res.writeHead(400); return res.end('Bad request'); }
  const file = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Not found'); }
    res.writeHead(200, { ...SECURITY, 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}).listen(PORT, () => console.log(`DevPath: http://localhost:${PORT}`));
