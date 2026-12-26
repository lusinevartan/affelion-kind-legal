import http from 'node:http'; import { readFile } from 'node:fs/promises'; import path from 'node:path';
const root = process.argv[2]; const port = Number(process.argv[3] || 8099);
const types = { '.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.ttf':'font/ttf','.otf':'font/otf','.ico':'image/x-icon','.svg':'image/svg+xml','.woff2':'font/woff2' };
http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = path.join(root, p);
  try { const b = await readFile(f); res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); res.end(b); }
  catch { const b = await readFile(path.join(root, 'index.html')); res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(b); }
}).listen(port, () => console.log('serving', port));
