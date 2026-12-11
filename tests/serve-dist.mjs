import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const base = '/agency-in-view/';
const dist = resolve('dist');
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  if (path.startsWith(base)) {
    try {
      const file = resolve(dist, decodeURIComponent(path.slice(base.length) || 'index.html'));
      if (file.startsWith(dist + sep)) {
        const content = await readFile(file);
        response.writeHead(200, { 'Content-Type': contentTypes[extname(file)] ?? 'application/octet-stream' });
        response.end(content);
        return;
      }
    } catch {
      // An unavailable asset returns an ordinary 404.
    }
  }
  response.writeHead(404).end();
}).listen(4319, '127.0.0.1');
