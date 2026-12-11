// Servidor local simples: node tools/serve.mjs [porta]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const porta = Number(process.argv[2]) || 8123;
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
// Modo "ponte" (só com SALVAR=1): deixa o Claude gravar em conteudo/*.json a resposta do ChatGPT.
const PONTE = process.env.SALVAR === '1';
http.createServer((req, res) => {
  if (PONTE && req.url.startsWith('/__ponte')) {
    const cors = { 'Access-Control-Allow-Origin': 'https://chatgpt.com', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'POST,GET,OPTIONS', 'Access-Control-Allow-Private-Network': 'true' };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
    const u = new URL(req.url, 'http://x'); const nome = u.searchParams.get('nome') || '';
    if (req.method === 'POST' && /^[a-z_]+\.json$/.test(nome)) {
      let corpo = ''; req.on('data', (d) => { corpo += d; if (corpo.length > 3e6) req.destroy(); });
      req.on('end', () => {
        try { JSON.parse(corpo); } catch (e) { res.writeHead(400, cors); return res.end('JSON inválido: ' + e.message); }
        fs.writeFileSync(path.join(raiz, 'conteudo', nome), corpo, 'utf8'); res.writeHead(200, cors); res.end('ok ' + corpo.length);
      });
      return;
    }
    if (req.method === 'GET') { res.writeHead(200, { ...cors, 'Content-Type': 'text/plain; charset=utf-8' }); return res.end(fs.readFileSync(path.join(raiz, 'conteudo', 'PROMPT-CHATGPT.md'), 'utf8')); }
    res.writeHead(400, cors); return res.end('pedido inválido');
  }
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(raiz, p);
  if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'Content-Type': tipos[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(f).pipe(res);
}).listen(porta, () => console.log('Última Marca em http://localhost:' + porta));
