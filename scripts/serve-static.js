#!/usr/bin/env node
/**
 * Zero-dependency static server with SPA fallback.
 *   node scripts/serve-static.js --dir mobile/dist --port 3001
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const readArg = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index !== -1 && args[index + 1] ? args[index + 1] : fallback;
};

const PORT = Number(readArg('port', 3001));
const ROOT = path.resolve(readArg('dir', 'mobile/dist'));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
};

if (!fs.existsSync(path.join(ROOT, 'index.html'))) {
  console.error(`index.html not found in ${ROOT}`);
  process.exit(1);
}

http
  .createServer((req, res) => {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const requested = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)));
    const insideRoot = requested.startsWith(ROOT);
    const filePath =
      insideRoot && fs.existsSync(requested) && fs.statSync(requested).isFile()
        ? requested
        : path.join(ROOT, 'index.html');

    fs.readFile(filePath, (error, content) => {
      if (error) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Failed to read file');
        return;
      }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream',
      });
      res.end(content);
    });
  })
  .listen(PORT, '127.0.0.1', () => {
    console.log(`Static server: http://localhost:${PORT} (${ROOT})`);
  });
