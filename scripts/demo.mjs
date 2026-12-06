// Demo of Paprika without access to the Abes web services : serves the demo build (dist-demo/)
// and answers the Qualinka web services (/data/..., /predict/...) with the responses recorded
// for the interface tests (tests/e2e/har/). Only the recorded searches work.
// Usage : npm run demo  (builds dist-demo/, then runs this server on http://localhost:3200)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('dist-demo');
const port = Number(process.argv[2] || 3200);
const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
};

// Recorded Qualinka responses, by method and path + query (the POST bodies are not compared)
const recorded = new Map();
const harDir = path.resolve('tests', 'e2e', 'har');
for (const file of fs.readdirSync(harDir).filter((f) => f.endsWith('.har'))) {
    for (const entry of JSON.parse(fs.readFileSync(path.join(harDir, file), 'utf8')).log.entries) {
        const url = new URL(entry.request.url);
        if (url.hostname !== 'qualinka.idref.fr') continue;
        const key = entry.request.method + ' ' + url.pathname + url.search;
        if (!recorded.has(key)) recorded.set(key, entry.response);
    }
}
const searches = new Set([...recorded.keys()]
    .map((k) => k.match(/find-ra-idref\/api\/v2\/req\?firstName=([^&]*)&lastName=([^&]*)/))
    .filter(Boolean).map((m) => `lastname=${m[2]}&firstname=${m[1]}`));

function replay(req, res) {
    const url = new URL(req.url, 'http://localhost');
    const response = recorded.get(req.method + ' ' + url.pathname + url.search);
    if (!response) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Not recorded : only the searches of the tests can be replayed');
    }
    const headers = {};
    for (const { name, value } of response.headers) {
        if (/^(content-type|location)$/i.test(name)) headers[name] = value;
    }
    const content = response.content || {};
    const body = content.encoding === 'base64' ? Buffer.from(content.text || '', 'base64') : (content.text || '');
    res.writeHead(response.status, headers);
    res.end(body);
}

http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (urlPath.startsWith('/data/') || urlPath.startsWith('/predict/')) return replay(req, res);
    let file = path.join(root, urlPath);
    if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    fs.readFile(file, (err, data) => {
        if (err) { res.writeHead(404); return res.end('Not found'); }
        res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
        res.end(data);
    });
}).listen(port, () => {
    console.log(`Paprika demo on http://localhost:${port} (${recorded.size} recorded responses). Searches :`);
    for (const s of searches) console.log(`  http://localhost:${port}/?${s}`);
});
