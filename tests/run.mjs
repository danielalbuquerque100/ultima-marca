// Testes da simulação (rodam no Node, sem navegador): npm test
import { generateWorld, W, H, T, REGIOES, walkable } from '../src/sim/world.js';

let falhas = 0;
const ok = (c, msg) => { console.log((c ? 'OK   ' : 'FALHA') + ' ' + msg); if (!c) falhas++; };

// 1. Mundo determinístico
const a = generateWorld(1337), b = generateWorld(1337), c = generateWorld(99);
ok(a.tiles.every((v, i) => v === b.tiles[i]), 'mesmo seed gera o mesmo mapa');
ok(!a.tiles.every((v, i) => v === c.tiles[i]), 'seed diferente gera mapa diferente');

// 2. Proporção de terra e tipos
const cont = new Array(9).fill(0);
for (const t of a.tiles) cont[t]++;
const terra = (W * H - cont[T.DEEP] - cont[T.SHALLOW]) / (W * H);
console.log('   tipos:', Object.keys(T).map((k) => `${k}=${(cont[T[k]] / (W * H) * 100).toFixed(1)}%`).join(' '));
ok(terra > 0.30 && terra < 0.65, `terra ocupa ${(terra * 100).toFixed(1)}% do mapa (esperado 30-65%)`);
ok(cont[T.MOUNTAIN] / (W * H) < 0.08, 'montanhas intransponíveis são poucas');

// 3. Toda região alcançável a pé a partir da Marca
const marca = REGIOES[0];
const visto = new Uint8Array(W * H);
const fila = [[marca.x, marca.y]]; visto[marca.y * W + marca.x] = 1;
while (fila.length) {
  const [x, y] = fila.pop();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= W || ny >= H || visto[ny * W + nx]) continue;
    if (!walkable(a, nx, ny)) continue;
    visto[ny * W + nx] = 1; fila.push([nx, ny]);
  }
}
for (const r of REGIOES.filter((r) => r.x >= 0)) ok(visto[r.y * W + r.x] === 1, `${r.nome} é alcançável a pé a partir da Marca`);
let terraTotal = 0, alcancavel = 0;
for (let i = 0; i < W * H; i++) if (a.tiles[i] !== T.DEEP && a.tiles[i] !== T.MOUNTAIN && a.tiles[i] !== T.SHALLOW) { terraTotal++; if (visto[i]) alcancavel++; }
ok(alcancavel / terraTotal > 0.95, `${(alcancavel / terraTotal * 100).toFixed(1)}% da terra é alcançável (mínimo 95%)`);

// 4. A Marca começa em chão aberto
let gramaPerto = 0;
for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (a.tiles[(marca.y + dy) * W + marca.x + dx] === T.GRASS) gramaPerto++;
ok(gramaPerto > 50, `a Marca começa em campo aberto (${gramaPerto}/81 de grama ao redor)`);

if (process.argv.includes('--mapa')) {
  const ch = ['~', '-', '.', ',', 'f', 'n', 'M', 's', '='];
  for (let y = 0; y < H; y += 3) { let l = ''; for (let x = 0; x < W; x += 2) l += ch[a.tiles[y * W + x]]; console.log(l); }
}
console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTodos os testes passaram');
process.exit(falhas ? 1 : 0);
