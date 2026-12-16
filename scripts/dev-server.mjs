// Minimaler statischer Dev-Server (nur Node-Bordmittel, kein Paket-Download noetig).
// Schickt ETags mit: die App merkt daran, dass sich die Datei geaendert hat, und laedt sich selbst neu.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = process.env.PORT || 5173;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };

http.createServer(async (req, res) => {
  try {
    var urlPath = decodeURIComponent(req.url.split('?')[0]);
    if (urlPath === '/') urlPath = '/index.html';
    var filePath = path.resolve(root, '.' + urlPath);
    // Nichts ausserhalb des Ordners und keine Punkt-Dateien (.env, .git) ausliefern
    if (!filePath.startsWith(root + path.sep) || path.relative(root, filePath).split(path.sep).some(p => p.startsWith('.'))) throw new Error('gesperrt');
    var info = await stat(filePath), data = await readFile(filePath);
    res.writeHead(200, { 'Content-Type': types[path.extname(filePath)] || 'application/octet-stream', 'Cache-Control': 'no-store', ETag: '"' + info.mtimeMs + '-' + info.size + '"' });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}).listen(port, 'localhost', () => console.log('Dev-Server läuft auf http://localhost:' + port));
