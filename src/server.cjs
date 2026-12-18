const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const files = { '/': ['mobile.html','text/html'], '/desktop': ['desktop.html','text/html'],
  '/style.css': ['style.css','text/css'], '/dashboard.js': ['dashboard.js','text/javascript'],
  '/desktop.js': ['desktop.js','text/javascript'], '/icon.svg': ['icon.svg','image/svg+xml'] };
function addresses(port) {
  return Object.values(os.networkInterfaces()).flat().filter(n => n && n.family === 'IPv4' && !n.internal)
    .map(n => 'http://' + n.address + ':' + port + '/');
}
function createServer(initial) {
  let state = initial;
  const clients = new Set();
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (req.method !== 'GET') { res.writeHead(405); res.end(); return; }
    if (url.pathname === '/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Connection': 'keep-alive' });
      clients.add(res);
      res.write('data: ' + JSON.stringify(state) + '\n\n');
      req.on('close', () => clients.delete(res));
      return;
    }
    const entry = files[url.pathname];
    if (!entry) { res.writeHead(404); res.end('Not found'); return; }
    fs.readFile(path.join(__dirname, '../public', entry[0]), (err, data) => {
      if (err) { res.writeHead(500); res.end('Unable to load display'); return; }
      res.writeHead(200, { 'Content-Type': entry[1] + '; charset=utf-8' }); res.end(data);
    });
  });
  return {
    listen(port = 8765, lan = true) {
      return new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
          server.removeListener('error', reject);
          resolve(server.address().port);
        });
      });
    },
    publish(next) {
      state = next;
      const message = 'data: ' + JSON.stringify(state) + '\n\n';
      for (const res of clients) if (!res.destroyed) res.write(message);
    },
    close() { for (const res of clients) res.end(); server.close(); },
    addresses
  };
}
module.exports = { createServer, addresses };
