#!/usr/bin/env node
/**
 * Zero-dependency preview server for the production web build.
 *
 *   node scripts/preview.js [--port 3000] [--api http://localhost:5001]
 *
 * Serves client/build with SPA fallback (so /dashboard etc. work on refresh)
 * and proxies /api + /health to the API server. Useful for local demos and
 * for verifying the exact bundle that ships.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const readArg = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index !== -1 && args[index + 1] ? args[index + 1] : fallback;
};

const PORT = Number(readArg('port', process.env.PORT || 3000));
const API_URL = readArg('api', process.env.API_URL || 'http://localhost:5001');
const BUILD_DIR = path.resolve(__dirname, '..', 'client', 'build');
const API = new URL(API_URL);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json',
  '.woff2': 'font/woff2',
};

if (!fs.existsSync(path.join(BUILD_DIR, 'index.html'))) {
  console.error('client/build not found. Run "npm run build" first.');
  process.exit(1);
}

function proxy(req, res) {
  const proxyReq = http.request(
    {
      hostname: API.hostname,
      port: API.port || 80,
      path: req.url,
      method: req.method,
      headers: { ...req.headers, host: API.host },
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res);
    },
  );
  proxyReq.on('error', () => {
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({ error: 'API server is not reachable. Start it with "npm run server".' }),
    );
  });
  req.pipe(proxyReq);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (url.pathname.startsWith('/api/') || url.pathname === '/health') {
    proxy(req, res);
    return;
  }

  const requested = path.normalize(path.join(BUILD_DIR, decodeURIComponent(url.pathname)));
  const insideBuild = requested.startsWith(BUILD_DIR);
  let filePath =
    insideBuild && fs.existsSync(requested) && fs.statSync(requested).isFile()
      ? requested
      : path.join(BUILD_DIR, 'index.html');

  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Failed to read file');
      return;
    }
    const ext = path.extname(filePath);
    const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream' };
    if (filePath.includes(`${path.sep}static${path.sep}`)) {
      headers['Cache-Control'] = 'public, max-age=31536000, immutable';
    }
    res.writeHead(200, headers);
    res.end(content);
  });
});

server.listen(PORT, () => {
  console.log(`Web preview: http://localhost:${PORT} (API -> ${API_URL})`);
});
