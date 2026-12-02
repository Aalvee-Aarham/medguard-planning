import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', 'dist');
const port = Number(process.env.PORT ?? 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
};

const SUBPATHS = ['/profile', '/ward', '/dashboard', '/admin'];

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] ?? 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  const reqPath = decodeURIComponent((req.url ?? '/').split('?')[0]);

  if (SUBPATHS.includes(reqPath)) {
    res.writeHead(302, { Location: `${reqPath}/` });
    res.end();
    return;
  }

  const rel = reqPath.replace(/^\/+/, '');
  const candidate = path.resolve(root, rel);
  if (candidate.startsWith(root) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    sendFile(res, candidate);
    return;
  }

  // Subpath SPA fallback
  for (const sub of SUBPATHS) {
    if (reqPath === sub || reqPath.startsWith(`${sub}/`)) {
      const idx = path.join(root, sub.slice(1), 'index.html');
      if (fs.existsSync(idx)) {
        sendFile(res, idx);
        return;
      }
    }
  }

  const rootIdx = path.join(root, 'index.html');
  if (fs.existsSync(rootIdx)) {
    sendFile(res, rootIdx);
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(port, '127.0.0.1', () => {
  console.log(`MedGuard Unified Platform serving at http://127.0.0.1:${port}/`);
});
