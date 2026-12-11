// Pixel art feita por código. Tudo é desenhado UMA vez na abertura (atlas) e depois só copiado
// para a tela com drawImage, então o jogo fica leve mesmo com muito detalhe.
import { mulberry32 } from '../sim/rng.js';

export const PX = 16;          // tamanho nativo do tile em pixels de arte
export const ESCALA = 2;       // cada pixel de arte vira 2x2 na tela (tile = 32px)

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const dot = (x, px, py, cor) => { x.fillStyle = cor; x.fillRect(px, py, 1, 1); };
const rect = (x, px, py, w, h, cor) => { x.fillStyle = cor; x.fillRect(px, py, w, h); };

function ruido(x, rnd, base, tons) {
  rect(x, 0, 0, PX, PX, base);
  for (let j = 0; j < PX; j++) for (let i = 0; i < PX; i++) {
    const r = rnd(); let acc = 0;
    for (const [p, cor] of tons) { acc += p; if (r < acc) { dot(x, i, j, cor); break; } }
  }
}

// ---------- terrenos ----------
function grama(x, rnd, v) {
  ruido(x, rnd, '#5f8c3b', [[0.13, '#55802f'], [0.09, '#6b9a44'], [0.03, '#4d7329']]);
  for (let n = 0; n < 3; n++) {
    const px = 1 + Math.floor(rnd() * 13), py = 2 + Math.floor(rnd() * 12);
    dot(x, px, py, '#3f6a28'); dot(x, px, py + 1, '#3f6a28'); dot(x, px + 1, py + 1, '#4b7a2e'); dot(x, px, py - 1, '#8cc060');
  }
  if (v >= 4) { // flores
    const cores = [['#f5f2e6', '#f0cf3a'], ['#e8c43c', '#fff'], ['#d9535a', '#f0cf3a']][v - 4];
    for (let n = 0; n < 3; n++) { const px = 2 + Math.floor(rnd() * 11), py = 3 + Math.floor(rnd() * 10); dot(x, px, py, cores[0]); dot(x, px, py + 1, '#3f6a28'); if (n === 0) dot(x, px, py - 1, cores[1]); }
  }
}

function arvore(x, cx, cy, r, tipo) {
  // sombra
  x.fillStyle = 'rgba(10,30,10,.35)'; x.fillRect(cx - r + 1, cy + r - 1, r * 2, 2);
  // tronco
  rect(x, cx - 1, cy + r - 2, 2, 4, '#5a3b22'); dot(x, cx - 1, cy + r - 2, '#7a5430'); dot(x, cx, cy + r + 1, '#3b2514');
  if (tipo === 'pinheiro') {
    for (let k = 0; k < 3; k++) {
      const topo = cy - r + k * 3, larg = 2 + k * 2;
      for (let j = 0; j < 4; j++) {
        const w = Math.min(larg, 1 + j + k);
        for (let i = -w; i <= w; i++) {
          const luz = i < -w * 0.3 ? '#3f8040' : (i > w * 0.4 ? '#1f4a2c' : '#2d6535');
          dot(x, cx + i, topo + j, (Math.abs(i) === w) ? '#143523' : luz);
        }
      }
    }
    dot(x, cx, cy - r - 1, '#143523');
    return;
  }
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const d = Math.hypot(i, j * 1.05); if (d > r) continue;
    const luz = (-i * 0.6 - j * 0.8) / r;
    let cor = luz > 0.5 ? '#6db356' : luz > 0.1 ? '#4a9040' : luz > -0.4 ? '#347534' : '#265a2a';
    if (d > r - 1) cor = '#163d1f';
    dot(x, cx + i, cy + j - 1, cor);
  }
  // folhas claras
  dot(x, cx - Math.floor(r / 2), cy - Math.floor(r / 2) - 1, '#9bd47a'); dot(x, cx - Math.floor(r / 2) + 1, cy - Math.floor(r / 2) - 1, '#8cc86c');
  dot(x, cx + 1, cy, '#2b6a30'); dot(x, cx - 1, cy + 2, '#265a2a');
}

// Chão de floresta: só o solo (as árvores são desenhadas à parte, soltas do grid).
function floresta(x, rnd, v) {
  ruido(x, rnd, '#55833a', [[0.12, '#4b7833'], [0.07, '#5f8c3f'], [0.03, '#6b5a34']]);
  for (let n = 0; n < 2; n++) { const px = 1 + Math.floor(rnd() * 13), py = 2 + Math.floor(rnd() * 12); dot(x, px, py, '#7a5a2e'); dot(x, px + 1, py, '#8a6a38'); }
  if (v === 3) { dot(x, 6, 10, '#d9535a'); dot(x, 6, 11, '#f4eee0'); dot(x, 7, 11, '#f4eee0'); } // cogumelo
}

// Árvores avulsas (16x18). Índice usado em draw.js.
export function buildTrees() {
  const defs = [[8, 8, 6], [8, 8, 5], [8, 8, 4], [8, 8, 7], [8, 8, 6, 'pinheiro'], [8, 8, 5, 'pinheiro']];
  return defs.map(([cx, cy, r, tipo]) => { const c = cv(PX, 18); const x = c.getContext('2d'); x.translate(0, 1); arvore(x, cx, cy, r, tipo); return c; });
}

function montanha(x, rnd, v) {
  ruido(x, rnd, '#66666f', [[0.14, '#5b5b64'], [0.08, '#72727c']]);
  const ax = [5, 10, 7, 11][v % 4], ay = [2, 1, 5, 3][v % 4];
  for (let j = ay; j < PX; j++) {
    const w = Math.round((j - ay) * 0.62 + 0.6);
    for (let i = -w; i <= w; i++) {
      const px = ax + i; if (px < 0 || px >= PX) continue;
      const nev = j < ay + 4 + (v % 2);
      let cor;
      if (Math.abs(i) >= w) cor = '#262630';
      else if (i < 0) cor = nev ? '#f2f5fb' : (rnd() < 0.2 ? '#a8a8b4' : '#9696a2');
      else cor = nev ? '#c4cada' : (rnd() < 0.2 ? '#4a4a56' : '#565662');
      dot(x, px, j, cor);
    }
  }
  dot(x, ax, ay, '#262630');
  // pedras ao pé
  dot(x, 2, 14, '#8a8a94'); dot(x, 3, 14, '#6a6a74'); dot(x, 13, 13, '#8a8a94');
}

function colina(x, rnd, v) {
  grama(x, rnd, 0);
  const cx = [8, 6, 10, 7][v % 4], cy = [4, 6, 3, 5][v % 4], rx = [7, 5, 6, 4][v % 4];
  for (let j = 0; j < 9; j++) for (let i = -rx; i <= rx; i++) {
    const e = (i * i) / (rx * rx) + ((j - 8) * (j - 8)) / 81; if (e > 1) continue;
    let cor = j < 3 ? '#a9b865' : j < 6 ? (i < 1 ? '#97a853' : '#869647') : '#6f7e3b';
    if (e > 0.86) cor = '#4a5a2a';
    dot(x, cx + i, cy + j, cor);
  }
  dot(x, cx - 2, cy + 2, '#bfc87c'); dot(x, cx - 1, cy + 2, '#bfc87c');
  if (v % 2) { dot(x, 11, 12, '#a8a8a0'); dot(x, 12, 12, '#80807a'); } else { dot(x, 3, 13, '#a8a8a0'); dot(x, 4, 13, '#80807a'); }
}

function pantano(x, rnd, v) {
  ruido(x, rnd, '#4a5a38', [[0.15, '#415031'], [0.1, '#576a43']]);
  const poca = (cx, cy, rx, ry) => {
    for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) {
      const e = (i * i) / (rx * rx) + (j * j) / (ry * ry); if (e > 1) continue;
      dot(x, cx + i, cy + j, e > 0.75 ? '#26403f' : '#2f5558');
    }
    dot(x, cx - 1, cy - 1, '#6aa0a0'); dot(x, cx, cy - 1, '#5b9090');
  };
  poca(5 + (v % 2) * 4, 6, 4, 2); poca(11 - (v % 2) * 3, 12, 3, 2);
  for (let n = 0; n < 3; n++) { // juncos
    const px = 2 + Math.floor(rnd() * 12), py = 2 + Math.floor(rnd() * 5);
    dot(x, px, py + 1, '#7d8d3d'); dot(x, px, py + 2, '#7d8d3d'); dot(x, px, py + 3, '#5b6a2c'); dot(x, px, py, '#6b4a2a'); dot(x, px, py - 1, '#6b4a2a');
  }
  if (v === 3) { dot(x, 9, 3, '#8fb04a'); dot(x, 10, 3, '#8fb04a'); dot(x, 10, 4, '#6f9035'); } // vitória-régia
}

function areia(x, rnd, v) {
  ruido(x, rnd, '#d6c48c', [[0.12, '#cdb97d'], [0.1, '#e0d09c'], [0.02, '#b8a56c']]);
  if (v === 1) { dot(x, 5, 9, '#f4eee0'); dot(x, 6, 9, '#e3d5b8'); dot(x, 6, 10, '#c9b690'); }
  if (v === 2) { rect(x, 10, 6, 2, 1, '#a89a70'); dot(x, 10, 7, '#7d7152'); dot(x, 11, 7, '#7d7152'); }
  if (v === 3) { dot(x, 3, 4, '#8b7b54'); dot(x, 4, 4, '#8b7b54'); dot(x, 3, 5, '#6b5d3e'); }
}

function estrada(x, rnd, v) {
  ruido(x, rnd, '#9c7d52', [[0.14, '#8d6f46'], [0.1, '#aa8a5c'], [0.03, '#7f6340']]);
  for (let n = 0; n < 3; n++) {
    const px = 1 + Math.floor(rnd() * 13), py = 1 + Math.floor(rnd() * 13);
    dot(x, px, py, '#c4bba6'); dot(x, px + 1, py, '#a89f8c'); dot(x, px, py + 1, '#6d5535');
  }
  if (v % 2) { dot(x, 3, 8, '#6d5535'); dot(x, 4, 8, '#6d5535'); dot(x, 11, 5, '#6d5535'); }
}

function agua(x, rnd, v, fr, rasa) {
  const base = rasa ? '#2f7090' : '#1c3f5c';
  const claro = rasa ? '#4a93b0' : '#2d5c80';
  rect(x, 0, 0, PX, PX, base);
  for (let n = 0; n < 5; n++) {
    const px = Math.floor(rnd() * 12), py = 1 + Math.floor(rnd() * 14);
    const dx = (fr ? 2 : 0);
    rect(x, (px + dx) % 13, py, 3, 1, claro);
  }
  if (rasa) { for (let n = 0; n < 2; n++) dot(x, Math.floor(rnd() * 16), Math.floor(rnd() * 16), '#b6e2ee'); }
  else { for (let n = 0; n < 4; n++) dot(x, Math.floor(rnd() * 16), Math.floor(rnd() * 16), '#163450'); }
}

// ordem = valor de T em world.js
const VARIANTES = [4, 4, 4, 7, 4, 4, 4, 4, 4];
export function buildAtlas() {
  const cols = 8;
  const c = cv(PX * cols, PX * VARIANTES.length); const x = c.getContext('2d');
  const gens = [
    (xx, r, v, f) => agua(xx, r, v, f, false), (xx, r, v, f) => agua(xx, r, v, f, true),
    areia, grama, floresta, colina, montanha, pantano, estrada,
  ];
  for (let t = 0; t < gens.length; t++) {
    const n = t <= 1 ? 4 : VARIANTES[t];
    for (let v = 0; v < n; v++) {
      for (let f = 0; f < (t <= 1 ? 2 : 1); f++) {
        const col = t <= 1 ? v * 2 + f : v;
        x.save(); x.translate(col * PX, t * PX);
        gens[t](x, mulberry32(t * 1000 + v * 17 + 3), v, f);
        x.restore();
      }
    }
  }
  return { canvas: c, variantes: VARIANTES };
}

// ---------- rei ----------
const PAL = { o: '#1a1210', s: '#ebbd8e', S: '#c48f66', c: '#f5c935', C: '#b8861a', r: '#b02a34', R: '#6e1a22', t: '#46689f', T: '#2f4a7c', b: '#4d3522', h: '#6c4527', w: '#e6eaf0', g: '#f5c935', G: '#9a6e12' };
const FRENTE = [
  '...c.cc.c...', '...cCccCc...', '..ohhhhhho..', '..osssssso..', '..osossoso..', '..oSssssSo..', '...oSSSSo...',
  '.orrttttrro.', 'orrRttttRrro', 'orRrttttrRro', 'orRrTttTrRro', 'orRrTggTrRro', '.orRttttRro.', '.orRttttRro.',
];
const COSTAS = [
  '...c.cc.c...', '...cCccCc...', '..ohhhhhho..', '..ohhhhhho..', '..ohhhhhho..', '..ohhhhhho..', '...ohhhho...',
  '.orrrrrrrro.', 'orrRrrrrRrro', 'orRrrrrrrrRo', 'orRrrCCrrRro', 'orRrrrrrrRro', '.orRrrrrRro.', '.orRrrrrRro.',
];
const LADO = [
  '....c.cc.c..', '....cCccCc..', '...ohhhhho..', '...ohsssso..', '...ohssoso..', '...oSsssso..', '....oSSSo...',
  '..orrttttro.', '.orRrttttRo.', '.orRrtttgRo.', '.orRrTtttRo.', '.orRrTggtRo.', '..orRttRro..', '..orRttRro..',
];
const PERNAS = [
  ['..oTTooTTo..', '..obboobbo..', '..ooo..ooo..'],
  ['..oTTooTTo..', '..obbo.obbo.', '..ooo...ooo.'],
  ['..oTTooTTo..', '.obbo.obbo..', '.ooo...ooo..'],
];
const PERNAS_LADO = [
  ['...oTTTTo...', '...obbbbo...', '...ooooooo..'],
  ['...oTTooTo..', '...obbo.bbo.', '...ooo..ooo.'],
  ['...oTooTTo..', '..obbo.bbo..', '..ooo..ooo..'],
];
function grade(x, linhas, ox, oy, pal = PAL) {
  linhas.forEach((l, j) => [...l].forEach((ch, i) => { if (ch !== '.' && pal[ch]) dot(x, ox + i, oy + j, pal[ch]); }));
}
// ---------- inimigos ----------
const PAL_MOB = { ...PAL, k: '#4a5238', K: '#343a27', d: '#6b4a2e', D: '#4d3320', G: '#7d7f88', g: '#565862', l: '#aeb1bb', e: '#e8d44a', W: '#ffffff', m: '#3a3a42' };
const BANDIDO = [
  '...oooooo...', '..okkkkkko..', '.okkkkkkkko.', '.okksssskko.', '.okssosossko'.slice(0, 12), '..oSssssSo..', '..oKKKKKKo..',
  '.oddddddddoo', 'oddDdddDddowo', 'odDdddddDdowW', 'odDddggddDo.w', '.oddddddddo.', '.odDdoodDdo.', '..obbooobbo.', '..obb..bbo..', '..ooo..ooo..',
].map((l) => l.slice(0, 13));
const LOBO = [
  '...........o.o..', '......oooooGGGo.', '..ooooGGGGGGGGGo', '.oGGGGGGGGGGGGeo', 'oGGlGGGGGGGGGGwo', 'ogGGGGGGGGGGGGo.',
  '.ogGGGGGGGGGGgo.', '..oGgoooooGgo...', '..ogo.....ogo...', '..ooo.....ooo...',
];
function silhueta(c) { // versão toda branca (para o flash de dano)
  const f = cv(c.width, c.height), x = f.getContext('2d');
  x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  return f;
}
export function buildMobs() {
  const faz = (g, w, h) => { const c = cv(w, h); grade(c.getContext('2d'), g, 0, 0, PAL_MOB); return { n: c, f: silhueta(c), w, h }; };
  return { bandido: faz(BANDIDO, 13, 16), lobo: faz(LOBO, 16, 10) };
}

export function buildKing() {
  const vistas = { baixo: FRENTE, cima: COSTAS, lado: LADO };
  const out = {};
  for (const [nome, corpo] of Object.entries(vistas)) {
    out[nome] = [];
    for (let f = 0; f < 3; f++) {
      const c = cv(12, 17); const x = c.getContext('2d');
      grade(x, corpo, 0, 0);
      grade(x, (nome === 'lado' ? PERNAS_LADO : PERNAS)[f], 0, 14);
      out[nome].push(c);
    }
  }
  return out;
}
