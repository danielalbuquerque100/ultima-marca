// Ilha de Aldermar: gerada por semente. Mesma semente = mesmo mapa.
import { fbm, hash2 } from './rng.js';

export const W = 200, H = 200;
export const T = { DEEP: 0, SHALLOW: 1, SAND: 2, GRASS: 3, FOREST: 4, HILL: 5, MOUNTAIN: 6, SWAMP: 7, ROAD: 8 };
export const TILE_SPEED = [0, 0.5, 0.95, 1, 0.7, 0.85, 0, 0.6, 1.12];

// Regiões da ilha (ids iguais aos do conteúdo do ChatGPT).
export const REGIOES = [
  { id: 'marca', nome: 'A Marca', x: 42, y: 148, cor: '#c9a24a' },
  { id: 'vale_dourado', nome: 'Vale Dourado', x: 100, y: 140, cor: '#d8c25a' },
  { id: 'floresta_corvina', nome: 'Floresta Corvina', x: 50, y: 95, cor: '#3f7a46' },
  { id: 'colinas_ferro', nome: 'Colinas de Ferro', x: 62, y: 50, cor: '#8f8f98' },
  { id: 'pantano_cinza', nome: 'Pântano de Cinza', x: 150, y: 135, cor: '#6d7a55' },
  { id: 'monte_mosteiro', nome: 'Monte do Mosteiro', x: 105, y: 60, cor: '#b7a7d6' },
  { id: 'feudo_valmont', nome: 'Feudo de Valmont', x: 140, y: 62, cor: '#b0413e' },
  { id: 'porto_grilhao', nome: 'Porto Grilhão', x: 163, y: 38, cor: '#4f8fc0' },
  { id: 'costa_naufragos', nome: 'Costa dos Náufragos', x: -1, y: -1, cor: '#d8cfa0' },
];
const IDX = Object.fromEntries(REGIOES.map((r, i) => [r.id, i]));
export const regiaoIndex = (id) => IDX[id];

const ESTRADAS = [
  ['marca', 'vale_dourado'], ['marca', 'floresta_corvina'], ['floresta_corvina', 'colinas_ferro'],
  ['colinas_ferro', 'monte_mosteiro'], ['monte_mosteiro', 'feudo_valmont'], ['feudo_valmont', 'porto_grilhao'],
  ['vale_dourado', 'pantano_cinza'], ['vale_dourado', 'feudo_valmont'], ['vale_dourado', 'monte_mosteiro'],
];

export function generateWorld(seed = 1337) {
  const tiles = new Uint8Array(W * H);
  const region = new Uint8Array(W * H);
  const land = new Float32Array(W * H);
  const anchors = REGIOES.filter((r) => r.x >= 0);

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const d = Math.hypot(x - 100, y - 100) / 96;
    const n = fbm(x / 38, y / 38, seed);
    let l = 0.95 - d * 1.15 + (n - 0.5) * 0.9;
    for (const a of anchors) {
      const dd = Math.hypot(x - a.x, y - a.y);
      if (dd < 14) l += (1 - dd / 14) * 1.2;
    }
    land[i] = l;
    // região: âncora mais próxima
    let best = 0, bd = 1e9;
    for (let k = 0; k < anchors.length; k++) {
      const dd = Math.hypot(x - anchors[k].x, y - anchors[k].y);
      if (dd < bd) { bd = dd; best = IDX[anchors[k].id]; }
    }
    const e = fbm(x / 22, y / 22, seed + 77);
    const m = fbm(x / 18, y / 18, seed + 999);
    const id = REGIOES[best].id;
    let t;
    if (l <= -0.12) t = T.DEEP;
    else if (l <= 0) t = T.SHALLOW;
    else if (l < 0.06) t = T.SAND;
    else {
      t = T.GRASS;
      switch (id) {
        case 'floresta_corvina': t = m > 0.47 ? T.FOREST : (e > 0.6 ? T.HILL : T.GRASS); break;
        case 'colinas_ferro': t = e > 0.58 ? T.MOUNTAIN : (e > 0.5 ? T.HILL : (m > 0.58 ? T.FOREST : T.GRASS)); break;
        case 'pantano_cinza': t = m > 0.5 ? T.SWAMP : (m > 0.4 ? T.FOREST : T.GRASS); break;
        case 'monte_mosteiro': t = e > 0.6 ? T.MOUNTAIN : (e > 0.52 ? T.HILL : T.GRASS); break;
        case 'vale_dourado': t = m > 0.62 ? T.FOREST : T.GRASS; break;
        case 'marca': t = m > 0.56 ? T.FOREST : T.GRASS; break;
        case 'feudo_valmont': t = e > 0.58 ? T.HILL : (m > 0.6 ? T.FOREST : T.GRASS); break;
        case 'porto_grilhao': t = e > 0.6 ? T.HILL : T.GRASS; break;
      }
    }
    let rid = best;
    if (t !== T.DEEP && t !== T.SHALLOW && l < 0.16 && !['marca', 'feudo_valmont', 'porto_grilhao'].includes(id)) rid = IDX.costa_naufragos;
    tiles[i] = t; region[i] = rid;
  }

  // Clareiras ao redor das âncoras (vilas e fortes têm chão limpo).
  for (const a of anchors) {
    const rad = a.id === 'marca' ? 10 : 6;
    for (let y = Math.floor(a.y - rad); y <= a.y + rad; y++) for (let x = Math.floor(a.x - rad); x <= a.x + rad; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      if (Math.hypot(x - a.x, y - a.y) <= rad) tiles[y * W + x] = T.GRASS;
    }
  }

  // Estradas ligam tudo (garantem que a ilha é toda alcançável).
  const rnd = (i) => hash2(i, 7, seed);
  for (const [ai, bi] of ESTRADAS) {
    const a = REGIOES[IDX[ai]], b = REGIOES[IDX[bi]];
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 2);
    const fase = rnd(ai.length * 31 + bi.length) * 6;
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      const wob = Math.sin(f * Math.PI * 2 + fase) * 4 * Math.sin(f * Math.PI);
      const nx = -(b.y - a.y), ny = b.x - a.x, nl = Math.hypot(nx, ny) || 1;
      const x = Math.round(a.x + (b.x - a.x) * f + (nx / nl) * wob);
      const y = Math.round(a.y + (b.y - a.y) * f + (ny / nl) * wob);
      const vertical = Math.abs(b.y - a.y) > Math.abs(b.x - a.x);
      for (const [ox, oy] of (vertical ? [[0, 0], [1, 0]] : [[0, 0], [0, 1]])) {
        const xx = x + ox, yy = y + oy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        tiles[yy * W + xx] = T.ROAD;
      }
    }
  }

  return { seed, w: W, h: H, tiles, region, land, regioes: REGIOES };
}

export const tileAt = (w, x, y) => (x < 0 || y < 0 || x >= w.w || y >= w.h) ? T.DEEP : w.tiles[y * w.w + x];
// inimigo=true: portões (valor 2 em w.solidos) também bloqueiam.
export const walkable = (w, x, y, inimigo = false) => {
  const tx = Math.floor(x), ty = Math.floor(y);
  const t = tileAt(w, tx, ty);
  if (t === T.DEEP || t === T.MOUNTAIN) return false;
  if (w.solidos) { const s = w.solidos[ty * w.w + tx]; if (s === 1 || (s === 2 && inimigo)) return false; }
  return true;
};
export const speedAt = (w, x, y) => TILE_SPEED[tileAt(w, Math.floor(x), Math.floor(y))];
export const regionAt = (w, x, y) => REGIOES[w.region[Math.max(0, Math.min(H - 1, Math.floor(y))) * w.w + Math.max(0, Math.min(W - 1, Math.floor(x)))]];
