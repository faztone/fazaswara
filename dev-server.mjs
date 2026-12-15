import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { adminPages } from './admin-nav.js';
const root = process.cwd();
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.webp':'image/webp' };
createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const normalized = path.replace(/\/+$/, '') + '/';
    const adminRoute = Object.values(adminPages).some(page => page.path === normalized);
    const target = resolve(root, '.' + (path === '/' ? '/index.html' : adminRoute ? '/admin.html' : normalized === '/student/' ? '/student.html' : path));
    if (!target.startsWith(root + sep) || !types[extname(target)]) { res.writeHead(403).end(); return; }
    const content = await readFile(target);
    res.writeHead(200, { 'Content-Type': types[extname(target)] }); res.end(content);
  } catch { res.writeHead(404).end('Not found'); }
}).listen(8000, '127.0.0.1', () => console.log('http://localhost:8000'));
