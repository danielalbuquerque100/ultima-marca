// Aldermar V2: um continente 3x maior, com vários biomas, reinos rivais e vilas. Mesma semente = mesmo mapa.
import { fbm, hash2 } from './rng.js';

export const ESC = 1.8;                              // v4: o mundo é 1,8x mais largo e alto (3,2x a área)
export const W = Math.round(350 * ESC), H = Math.round(350 * ESC);
export const esc = (v) => (v < 0 ? v : Math.round(v * ESC));
export const T = { DEEP: 0, SHALLOW: 1, SAND: 2, GRASS: 3, FOREST: 4, HILL: 5, MOUNTAIN: 6, SWAMP: 7, ROAD: 8, SNOW: 9, DESERT: 10 };
export const TILE_SPEED = [0, 0.5, 0.95, 1, 0.7, 0.85, 0, 0.6, 1.12, 0.8, 0.88];

// Regiões (ids das antigas continuam iguais, para o conteúdo da história).
export const REGIOES = [].concat([
  { id: 'marca', nome: 'A Marca', x: 73, y: 259, cor: '#c9a24a', nivel: 1, ato: 1 },
  { id: 'vale_dourado', nome: 'Vale Dourado', x: 175, y: 245, cor: '#d8c25a', nivel: 4, ato: 1 },
  { id: 'floresta_corvina', nome: 'Floresta Corvina', x: 88, y: 166, cor: '#3f7a46', nivel: 6, ato: 1 },
  { id: 'colinas_ferro', nome: 'Colinas de Ferro', x: 108, y: 88, cor: '#8f8f98', nivel: 10, ato: 2 },
  { id: 'pantano_cinza', nome: 'Pântano de Cinza', x: 262, y: 236, cor: '#6d7a55', nivel: 12, ato: 2 },
  { id: 'monte_mosteiro', nome: 'Monte do Mosteiro', x: 184, y: 105, cor: '#b7a7d6', nivel: 14, ato: 2 },
  { id: 'feudo_valmont', nome: 'Feudo de Valmont', x: 245, y: 108, cor: '#b0413e', nivel: 16, ato: 3 },
  { id: 'porto_grilhao', nome: 'Porto Grilhão', x: 285, y: 66, cor: '#4f8fc0', nivel: 20, ato: 3 },
  { id: 'costa_naufragos', nome: 'Costa dos Náufragos', x: -1, y: -1, cor: '#d8cfa0', nivel: 1, ato: 1 },
  // novos biomas
  { id: 'planicies_trigo', nome: 'Planícies de Trigo', x: 125, y: 207, cor: '#e0cf6a', nivel: 3, ato: 1 },
  { id: 'tundra_gelada', nome: 'Tundra Gelada', x: 150, y: 36, cor: '#cfe3f2', nivel: 23, ato: 4 },
  { id: 'montanhas_nevadas', nome: 'Montanhas Nevadas', x: 218, y: 46, cor: '#e6eef6', nivel: 26, ato: 4 },
  { id: 'salinas', nome: 'Salinas de Karzan', x: 312, y: 172, cor: '#e6c98a', nivel: 18, ato: 3 },
  { id: 'charneca_sombria', nome: 'Charneca Sombria', x: 150, y: 312, cor: '#6a5a78', nivel: 8, ato: 1 },
]).map((r) => ({ ...r, x: esc(r.x), y: esc(r.y) }));
const IDX = Object.fromEntries(REGIOES.map((r, i) => [r.id, i]));
export const regiaoIndex = (id) => IDX[id];

const ESTRADAS = [
  ['marca', 'vale_dourado'], ['marca', 'floresta_corvina'], ['floresta_corvina', 'colinas_ferro'],
  ['colinas_ferro', 'monte_mosteiro'], ['monte_mosteiro', 'feudo_valmont'], ['feudo_valmont', 'porto_grilhao'],
  ['vale_dourado', 'pantano_cinza'], ['vale_dourado', 'feudo_valmont'], ['vale_dourado', 'monte_mosteiro'],
  ['marca', 'planicies_trigo'], ['planicies_trigo', 'vale_dourado'], ['planicies_trigo', 'floresta_corvina'],
  ['colinas_ferro', 'tundra_gelada'], ['tundra_gelada', 'montanhas_nevadas'], ['montanhas_nevadas', 'monte_mosteiro'], ['montanhas_nevadas', 'porto_grilhao'],
  ['pantano_cinza', 'salinas'], ['feudo_valmont', 'salinas'], ['vale_dourado', 'charneca_sombria'], ['marca', 'charneca_sombria'],
];

function terreno(id, e, m, l) {
  switch (id) {
    case 'floresta_corvina': return m > 0.47 ? T.FOREST : (e > 0.6 ? T.HILL : T.GRASS);
    case 'colinas_ferro': return e > 0.58 ? T.MOUNTAIN : (e > 0.5 ? T.HILL : (m > 0.58 ? T.FOREST : T.GRASS));
    case 'pantano_cinza': return m > 0.5 ? T.SWAMP : (m > 0.4 ? T.FOREST : T.GRASS);
    case 'monte_mosteiro': return e > 0.6 ? T.MOUNTAIN : (e > 0.52 ? T.HILL : T.GRASS);
    case 'vale_dourado': return m > 0.62 ? T.FOREST : T.GRASS;
    case 'marca': return m > 0.56 ? T.FOREST : T.GRASS;
    case 'feudo_valmont': return e > 0.58 ? T.HILL : (m > 0.6 ? T.FOREST : T.GRASS);
    case 'porto_grilhao': return e > 0.6 ? T.HILL : T.GRASS;
    case 'planicies_trigo': return m > 0.7 ? T.FOREST : (e > 0.68 ? T.HILL : T.GRASS);
    case 'tundra_gelada': return e > 0.6 ? T.HILL : (m > 0.6 ? T.FOREST : T.SNOW);
    case 'montanhas_nevadas': return e > 0.5 ? T.MOUNTAIN : (e > 0.42 ? T.HILL : (m > 0.62 ? T.FOREST : T.SNOW));
    case 'salinas': return e > 0.64 ? T.HILL : (m > 0.74 ? T.GRASS : T.DESERT);
    case 'charneca_sombria': return m > 0.55 ? T.SWAMP : (e > 0.6 ? T.HILL : (m > 0.42 ? T.FOREST : T.GRASS));
    default: return T.GRASS;
  }
}

export function generateWorld(seed = 1337) {
  const tiles = new Uint8Array(W * H);
  const region = new Uint8Array(W * H);
  const land = new Float32Array(W * H);
  const anchors = REGIOES.filter((r) => r.x >= 0);
  const CX = W / 2, CY = H / 2, RAIO = 168 * ESC;
  const zona = new Uint8Array(W * H);

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const d = Math.hypot(x - CX, y - CY) / RAIO;
    const n = fbm(x / (62 * ESC), y / (62 * ESC), seed);
    let l = 0.95 - d * 1.15 + (n - 0.5) * 0.9;
    for (const a of anchors) {
      const dd = Math.hypot(x - a.x, y - a.y);
      if (dd < 22 * ESC) l += (1 - dd / (22 * ESC)) * 1.2;
    }
    land[i] = l;
    let best = 0, bd = 1e9;
    for (let k = 0; k < anchors.length; k++) {
      const dd = Math.hypot(x - anchors[k].x, y - anchors[k].y);
      if (dd < bd) { bd = dd; best = IDX[anchors[k].id]; }
    }
    const e = fbm(x / 38, y / 38, seed + 77);
    const m = fbm(x / 30, y / 30, seed + 999);
    const id = REGIOES[best].id;
    let t;
    if (l <= -0.12) t = T.DEEP;
    else if (l <= 0) t = T.SHALLOW;
    else if (l < 0.06) t = T.SAND;
    else t = terreno(id, e, m, l);
    let rid = best;
    const LIVRES = ['marca', 'feudo_valmont', 'porto_grilhao', 'tundra_gelada', 'salinas', 'charneca_sombria', 'montanhas_nevadas'];
    if (t !== T.DEEP && t !== T.SHALLOW && l < 0.16 && !LIVRES.includes(id)) rid = IDX.costa_naufragos;
    tiles[i] = t; region[i] = rid; zona[i] = best;
  }

  // Clareiras ao redor das âncoras (vilas e fortes têm chão limpo).
  for (const a of anchors) {
    const rad = a.id === 'marca' ? 10 : 7;
    const chao = a.id === 'tundra_gelada' || a.id === 'montanhas_nevadas' ? T.SNOW : a.id === 'salinas' ? T.DESERT : T.GRASS;
    for (let y = Math.floor(a.y - rad); y <= a.y + rad; y++) for (let x = Math.floor(a.x - rad); x <= a.x + rad; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      if (Math.hypot(x - a.x, y - a.y) <= rad) tiles[y * W + x] = chao;
    }
  }

  // Estradas ligam tudo (garantem que o continente é todo alcançável).
  const rnd = (i) => hash2(i, 7, seed);
  for (const [ai, bi] of ESTRADAS) {
    const a = REGIOES[IDX[ai]], b = REGIOES[IDX[bi]];
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 2);
    const fase = rnd(ai.length * 31 + bi.length) * 6;
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      const wob = Math.sin(f * Math.PI * 2 + fase) * 6 * ESC * Math.sin(f * Math.PI);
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

  const atoTile = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) atoTile[i] = REGIOES[zona[i]].ato;
  return { seed, w: W, h: H, tiles, region, land, zona, atoTile, atoMax: 99, regioes: REGIOES };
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
// v4: a Névoa tranca as regiões dos atos que você ainda não abriu (só o rei e os aliados são barrados; inimigos saem dela)
export const liberado = (w, x, y) => { if (!w.atoTile) return true; const tx = Math.floor(x), ty = Math.floor(y); if (tx < 0 || ty < 0 || tx >= w.w || ty >= w.h) return false; return w.atoTile[ty * w.w + tx] <= (w.atoMax || 1); };
export const zonaAt = (w, x, y) => REGIOES[(w.zona || w.region)[Math.max(0, Math.min(H - 1, Math.floor(y))) * w.w + Math.max(0, Math.min(W - 1, Math.floor(x)))]];
export const speedAt = (w, x, y) => TILE_SPEED[tileAt(w, Math.floor(x), Math.floor(y))];
export const regionAt = (w, x, y) => REGIOES[w.region[Math.max(0, Math.min(H - 1, Math.floor(y))) * w.w + Math.max(0, Math.min(W - 1, Math.floor(x)))]];
