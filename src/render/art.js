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

function neve(x, rnd, v) {
  ruido(x, rnd, '#e6eef6', [[0.14, '#d6e2ee'], [0.1, '#f4f8fc'], [0.03, '#bccbdc']]);
  if (v === 1) { dot(x, 4, 9, '#a9bdd2'); dot(x, 5, 9, '#a9bdd2'); dot(x, 5, 10, '#8da4bd'); }
  if (v === 2) { rect(x, 9, 5, 3, 1, '#c3d3e4'); dot(x, 10, 6, '#a9bdd2'); }
  if (v === 3) { dot(x, 3, 4, '#7d8f6a'); dot(x, 3, 5, '#5f7050'); dot(x, 12, 11, '#9fb2c8'); }
}
function deserto(x, rnd, v) {
  ruido(x, rnd, '#dcc08a', [[0.14, '#d0b378'], [0.1, '#e8d09c'], [0.03, '#bc9f66']]);
  for (let n = 0; n < 2; n++) { const px = 1 + Math.floor(rnd() * 8), py = 3 + Math.floor(rnd() * 10); rect(x, px, py, 5, 1, '#c8aa6e'); rect(x, px + 1, py - 1, 3, 1, '#ecd8a8'); }
  if (v === 1) { dot(x, 10, 4, '#f4eee0'); dot(x, 11, 4, '#e0d4b8'); }
  if (v === 2) { rect(x, 6, 6, 1, 3, '#6a8a3a'); dot(x, 5, 7, '#6a8a3a'); dot(x, 7, 6, '#6a8a3a'); }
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
const VARIANTES = [4, 4, 4, 7, 4, 4, 4, 4, 4, 4, 4];
export function buildAtlas() {
  const cols = 8;
  const c = cv(PX * cols, PX * VARIANTES.length); const x = c.getContext('2d');
  const gens = [
    (xx, r, v, f) => agua(xx, r, v, f, false), (xx, r, v, f) => agua(xx, r, v, f, true),
    areia, grama, floresta, colina, montanha, pantano, estrada, neve, deserto,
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
// ---------- construções ----------
const MARGEM = 12; // pixels de arte acima da área do prédio (telhados altos)
const toras = (x, x0, y0, w, h, c1 = '#7d5733', c2 = '#6a4727', luz = '#9a6f43') => { // paredes de toras horizontais
  for (let j = 0; j < h; j++) { const cor = (Math.floor(j / 3) % 2) ? c1 : c2; rect(x, x0, y0 + j, w, 1, j % 3 === 0 ? luz : cor); }
  for (let i = 0; i < w; i += 7) dot(x, x0 + i, y0 + 1, '#3d2916');
};
const palha = (x, x0, y0, w, h, base = '#c4a04a', escuro = '#9c7d33', luz = '#dfc069') => { // telhado de palha (trapézio)
  for (let j = 0; j < h; j++) {
    const inset = Math.floor((h - 1 - j) * 0.7); const ini = x0 + inset, larg = w - inset * 2;
    for (let i = 0; i < larg; i++) {
      const r = (i * 7 + j * 13) % 5;
      dot(x, ini + i, y0 + j, j === h - 1 ? '#6b5320' : r === 0 ? escuro : r === 1 ? luz : base);
    }
    dot(x, ini, y0 + j, '#6b5320'); dot(x, ini + larg - 1, y0 + j, '#6b5320');
  }
};
const sombra = (x, w, h) => { x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(2, h - 3, w - 2, 3); };

function sprForte() {
  const c = cv(48, 48 + MARGEM), x = c.getContext('2d'); const H0 = MARGEM;
  sombra(x, 48, 48 + MARGEM);
  rect(x, 4, H0 + 34, 40, 10, '#8d8d96'); for (let i = 0; i < 40; i += 5) rect(x, 4 + i, H0 + 38, 1, 6, '#6c6c76'); rect(x, 4, H0 + 34, 40, 1, '#b3b3bc'); // alicerce de pedra
  toras(x, 6, H0 + 16, 36, 18);
  palha(x, 2, H0 + 2, 44, 15);                                               // telhado
  rect(x, 20, H0 - 6, 2, 10, '#4a3320'); rect(x, 22, H0 - 6, 9, 5, '#b02a34'); dot(x, 30, H0 - 4, '#7a1a22'); // bandeira
  for (const px of [5, 41]) { rect(x, px, H0 + 12, 3, 24, '#5a3b22'); rect(x, px, H0 + 12, 1, 24, '#7a5430'); } // postes de canto
  rect(x, 19, H0 + 24, 10, 16, '#2b1c10'); rect(x, 20, H0 + 25, 8, 14, '#4d3320'); for (let i = 0; i < 8; i += 2) rect(x, 20 + i, H0 + 25, 1, 14, '#3b2514'); dot(x, 26, H0 + 33, '#e0b84a'); // porta
  for (const px of [10, 34]) { rect(x, px, H0 + 22, 5, 5, '#2b1c10'); rect(x, px + 1, H0 + 23, 3, 3, '#f2c76a'); rect(x, px + 2, H0 + 22, 1, 5, '#2b1c10'); } // janelas
  return c;
}
function sprCasa() {
  const c = cv(32, 32 + MARGEM), x = c.getContext('2d'); const H0 = MARGEM;
  sombra(x, 32, 32 + MARGEM);
  rect(x, 3, H0 + 15, 26, 14, '#d9c9a0'); rect(x, 3, H0 + 15, 26, 1, '#efe3c0'); rect(x, 3, H0 + 28, 26, 1, '#a8976c'); // reboco
  for (const px of [3, 14, 28]) rect(x, px, H0 + 15, 2, 14, '#5a3b22'); rect(x, 3, H0 + 21, 26, 2, '#5a3b22');       // vigas aparentes
  palha(x, 0, H0 + 3, 32, 13, '#c9a64d');
  rect(x, 23, H0 - 2, 4, 9, '#8a8a92'); rect(x, 23, H0 - 2, 4, 1, '#b3b3bc'); dot(x, 24, H0 - 4, '#bbb'); dot(x, 25, H0 - 6, '#aaa'); // chaminé
  rect(x, 8, H0 + 21, 6, 8, '#3b2514'); rect(x, 9, H0 + 22, 4, 7, '#5a3b22'); dot(x, 12, H0 + 26, '#e0b84a'); // porta
  rect(x, 18, H0 + 19, 6, 5, '#2b1c10'); rect(x, 19, H0 + 20, 4, 3, '#f2c76a'); rect(x, 20, H0 + 19, 1, 5, '#2b1c10');   // janela
  return c;
}
function sprArmazem() {
  const c = cv(32, 32 + MARGEM), x = c.getContext('2d'); const H0 = MARGEM;
  sombra(x, 32, 32 + MARGEM);
  for (let i = 0; i < 28; i++) rect(x, 2 + i, H0 + 14, 1, 15, i % 4 === 0 ? '#5a3f26' : (i % 2 ? '#8a6540' : '#7a5733')); rect(x, 2, H0 + 14, 28, 1, '#a87c4e'); rect(x, 2, H0 + 28, 28, 1, '#4a3320'); // tábuas
  for (let i = 0; i < 32; i++) { const h = 12 - Math.floor(Math.abs(i - 16) * 0.55); rect(x, i, H0 + 14 - h, 1, h, i === 16 ? '#5a4220' : (i % 3 ? '#8a6a3a' : '#9b7a46')); } // telhado de duas águas
  rect(x, 9, H0 + 18, 14, 11, '#2b1c10'); rect(x, 10, H0 + 19, 12, 10, '#5a3f26'); rect(x, 16, H0 + 19, 1, 10, '#3b2514'); rect(x, 10, H0 + 23, 12, 1, '#3b2514'); // portão de celeiro
  rect(x, 3, H0 + 24, 5, 5, '#c9b17a'); dot(x, 5, H0 + 24, '#8a7a4a'); rect(x, 24, H0 + 25, 4, 4, '#c9b17a'); // sacos
  return c;
}
function sprPalicada() {
  const c = cv(16, 16 + 6), x = c.getContext('2d'); const H0 = 6;
  sombra(x, 16, 22);
  for (let i = 0; i < 4; i++) {
    const px = 1 + i * 4;
    rect(x, px, H0 + 4, 3, 11, '#7a5430'); rect(x, px, H0 + 4, 1, 11, '#9a6f43'); rect(x, px + 2, H0 + 4, 1, 11, '#4d3320');
    dot(x, px + 1, H0 + 3, '#7a5430'); dot(x, px + 1, H0 + 2, '#5a3b22'); dot(x, px + 1, H0 + 1, '#3b2514'); // ponta
  }
  rect(x, 0, H0 + 8, 16, 1, '#3b2514'); rect(x, 0, H0 + 12, 16, 1, '#3b2514');
  return c;
}
function sprMuralha() {
  const c = cv(16, 16 + 6), x = c.getContext('2d'); const H0 = 6;
  sombra(x, 16, 22);
  rect(x, 0, H0 + 2, 16, 14, '#8d8d96');
  for (let j = 0; j < 14; j += 4) { rect(x, 0, H0 + 2 + j, 16, 1, '#5e5e68'); for (let i = (j / 4 % 2) * 4; i < 16; i += 8) rect(x, i, H0 + 2 + j, 1, 4, '#5e5e68'); }
  rect(x, 0, H0 + 2, 16, 2, '#b8b8c2'); for (let i = 0; i < 16; i += 6) rect(x, i, H0, 4, 3, '#a4a4ae'); // ameias
  rect(x, 0, H0 + 15, 16, 1, '#3e3e48');
  return c;
}
function sprPortao() {
  const c = cv(16, 16 + 6), x = c.getContext('2d'); const H0 = 6;
  sombra(x, 16, 22);
  rect(x, 0, H0 + 1, 3, 15, '#6a4727'); rect(x, 13, H0 + 1, 3, 15, '#6a4727'); rect(x, 0, H0, 16, 3, '#5a3b22'); // batentes e viga
  for (let i = 3; i < 13; i++) rect(x, i, H0 + 3, 1, 13, i % 2 ? '#8a6540' : '#7a5733');
  rect(x, 3, H0 + 6, 10, 2, '#40454f'); rect(x, 3, H0 + 12, 10, 2, '#40454f'); dot(x, 8, H0 + 9, '#e0b84a');
  return c;
}
function sprTorre() {
  const c = cv(32, 32 + MARGEM + 10), x = c.getContext('2d'); const H0 = MARGEM + 10;
  sombra(x, 32, 32 + MARGEM + 10);
  for (const px of [6, 22]) { rect(x, px, H0 - 6, 4, 35, '#6a4727'); rect(x, px, H0 - 6, 1, 35, '#8a6238'); rect(x, px + 3, H0 - 6, 1, 35, '#3d2916'); } // pernas
  for (let k = 0; k < 3; k++) { dot(x, 10 + k * 3, H0 + 10 + k, '#5a3b22'); } rect(x, 8, H0 + 12, 16, 1, '#5a3b22'); rect(x, 8, H0 + 22, 16, 1, '#5a3b22'); // travessas
  rect(x, 3, H0 - 12, 26, 8, '#7d5733'); rect(x, 3, H0 - 12, 26, 1, '#a87c4e'); for (let i = 3; i < 29; i += 4) rect(x, i, H0 - 12, 1, 8, '#4d3320'); // plataforma/muro
  for (let i = 3; i < 29; i += 6) rect(x, i, H0 - 15, 3, 3, '#7d5733');                                                   // ameias
  for (let j = 0; j < 9; j++) { const w = 6 + j * 2; const ini = 16 - Math.floor(w / 2); rect(x, ini, H0 - 24 + j, w, 1, j % 2 ? '#a02a2a' : '#b53a3a'); } // telhado cônico vermelho
  rect(x, 15, H0 - 28, 2, 5, '#4a3320');
  rect(x, 12, H0 - 9, 8, 4, '#1c140c'); rect(x, 14, H0 - 9, 4, 3, '#2d2014'); // seteira
  return c;
}
function sprFogueira(fr) {
  const c = cv(16, 16 + 4), x = c.getContext('2d'); const H0 = 4;
  rect(x, 3, H0 + 12, 10, 2, 'rgba(0,0,0,.3)');
  for (let i = 0; i < 6; i++) dot(x, 3 + i * 2, H0 + 13, '#8a8a92');                                  // pedras
  rect(x, 4, H0 + 10, 8, 2, '#5a3b22'); rect(x, 5, H0 + 9, 6, 1, '#7a5430');                         // lenha
  const ch = [[7, 3, '#ffd24a'], [6, 5, '#ff9a2e'], [5, 7, '#e0561e']];
  ch.forEach(([px, py, cor], i) => { const w = 1 + i * 2; rect(x, px - (fr ? 0 : 1) + (i === 0 ? 1 : 0), H0 + py + (fr && i === 0 ? -1 : 0), w + (i === 0 ? 1 : 2), 3 + (i === 2 ? 1 : 0), cor); });
  dot(x, 8, H0 + 1 + fr, '#fff1a8');
  return c;
}
function sprFazenda() {
  const c = cv(48, 32 + 6), x = c.getContext('2d'); const H0 = 6;
  rect(x, 0, H0 + 2, 48, 30, '#6b4a2b');                                       // terra arada
  for (let j = 0; j < 5; j++) { rect(x, 1, H0 + 4 + j * 6, 46, 2, '#4f351d'); for (let i = 0; i < 44; i += 4) { dot(x, 3 + i, H0 + 3 + j * 6, '#6fb04a'); dot(x, 3 + i, H0 + 2 + j * 6, '#8fd05a'); dot(x, 4 + i, H0 + 3 + j * 6, '#4f8a35'); } }
  rect(x, 0, H0 + 2, 48, 1, '#8a6238'); rect(x, 0, H0 + 31, 48, 1, '#3d2916');
  for (let i = 0; i < 48; i += 8) { rect(x, i, H0, 2, 6, '#7a5430'); } rect(x, 0, H0 + 2, 48, 1, '#9a6f43'); // cerquinha
  rect(x, 40, H0 + 6, 2, 12, '#5a3b22'); rect(x, 38, H0 + 9, 6, 1, '#5a3b22'); rect(x, 39, H0 + 5, 4, 3, '#d9b866'); dot(x, 40, H0 + 6, '#222'); // espantalho
  return c;
}
function sprSerraria() {
  const c = cv(32, 32 + MARGEM), x = c.getContext('2d'); const H0 = MARGEM;
  sombra(x, 32, 32 + MARGEM);
  toras(x, 3, H0 + 14, 26, 15); palha(x, 0, H0 + 4, 32, 11, '#a98a3e', '#867028', '#c9a95a');
  for (let i = 0; i < 4; i++) rect(x, 5 + i * 6, H0 + 24, 5, 4, i % 2 ? '#c9a066' : '#b98d52');         // pilha de tábuas
  rect(x, 21, H0 + 17, 7, 11, '#2b1c10'); rect(x, 22, H0 + 18, 5, 10, '#4d3320');
  rect(x, 25, H0 + 7, 4, 4, '#aaa'); dot(x, 26, H0 + 5, '#bbb');
  return c;
}
function sprPedreira() {
  const c = cv(32, 32 + MARGEM), x = c.getContext('2d'); const H0 = MARGEM;
  sombra(x, 32, 32 + MARGEM);
  for (const [px, py, w, h] of [[2, 16, 14, 14], [12, 10, 16, 18], [18, 18, 12, 11]]) { rect(x, px, H0 + py, w, h, '#8d8d96'); rect(x, px, H0 + py, w, 2, '#b8b8c2'); rect(x, px + w - 2, H0 + py + 2, 2, h - 2, '#5e5e68'); }
  rect(x, 4, H0 + 24, 6, 5, '#6a4727'); rect(x, 4, H0 + 24, 6, 1, '#9a6f43'); rect(x, 6, H0 + 29, 2, 2, '#333'); rect(x, 8, H0 + 29, 2, 2, '#333'); // carrinho
  rect(x, 24, H0 + 8, 1, 10, '#6a4727'); rect(x, 21, H0 + 8, 7, 2, '#8a8a92');                    // picareta
  return c;
}
function sprMina() {
  const c = cv(32, 32 + MARGEM), x = c.getContext('2d'); const H0 = MARGEM;
  sombra(x, 32, 32 + MARGEM);
  rect(x, 1, H0 + 8, 30, 22, '#6e6e78'); rect(x, 1, H0 + 8, 30, 3, '#9a9aa4'); for (let i = 3; i < 28; i += 5) dot(x, i, H0 + 14 + (i % 3) * 3, '#c8a050');
  rect(x, 8, H0 + 14, 16, 16, '#1c140c'); rect(x, 8, H0 + 14, 3, 16, '#6a4727'); rect(x, 21, H0 + 14, 3, 16, '#6a4727'); rect(x, 8, H0 + 12, 16, 3, '#7a5430'); // entrada com vigas
  rect(x, 11, H0 + 20, 10, 10, '#0a0705'); rect(x, 12, H0 + 28, 8, 1, '#8a8a92'); rect(x, 12, H0 + 30, 8, 1, '#8a8a92');
  dot(x, 4, H0 + 9, '#d7e4ff'); dot(x, 27, H0 + 12, '#d7e4ff');
  return c;
}
function sprMercado() {
  const c = cv(48, 32 + 8), x = c.getContext('2d'); const H0 = 8;
  sombra(x, 48, 40);
  for (const px of [4, 40]) rect(x, px, H0 + 6, 3, 24, '#5a3b22');
  for (let i = 0; i < 44; i++) rect(x, 2 + i, H0 + 1, 1, 8, (Math.floor(i / 5) % 2) ? '#b02a34' : '#e8dcc0'); rect(x, 2, H0 + 9, 44, 1, '#6b1a22'); // toldo listrado
  rect(x, 6, H0 + 20, 36, 8, '#7d5733'); rect(x, 6, H0 + 20, 36, 1, '#a87c4e'); rect(x, 6, H0 + 27, 36, 1, '#4a3320');
  for (const [px, cor] of [[8, '#d33'], [14, '#e8a42e'], [20, '#6fb04a'], [28, '#c9a066'], [34, '#9a6fc0']]) { rect(x, px, H0 + 16, 4, 4, cor); dot(x, px + 1, H0 + 15, '#fff6'); }
  rect(x, 18, H0 + 28, 12, 4, '#c9b17a'); rect(x, 19, H0 + 28, 10, 1, '#e8dcb0');
  return c;
}
function sprTaverna() {
  const c = cv(48, 32 + 8), x = c.getContext('2d'); const H0 = 8;
  sombra(x, 48, 40);
  rect(x, 2, H0 + 14, 44, 16, '#b89a6a'); rect(x, 2, H0 + 14, 44, 1, '#d8bc8a'); for (let j = 0; j < 16; j += 4) rect(x, 2, H0 + 17 + j, 44, 1, '#8a6f48');
  for (let j = 0; j < 14; j++) { const inset = Math.floor((13 - j) * 0.45); rect(x, inset, H0 + 2 + j, 48 - inset * 2, 1, j === 13 ? '#3a1a14' : (j % 3 === 0 ? '#7a2e2a' : '#8e3a34')); }
  rect(x, 20, H0 + 19, 9, 11, '#2b1c10'); rect(x, 21, H0 + 20, 7, 10, '#5a3f26'); dot(x, 26, H0 + 25, '#e0b84a');
  rect(x, 6, H0 + 18, 7, 6, '#2a3a52'); rect(x, 7, H0 + 19, 5, 4, '#f0c85a'); rect(x, 35, H0 + 18, 7, 6, '#2a3a52'); rect(x, 36, H0 + 19, 5, 4, '#f0c85a');
  rect(x, 38, H0 + 8, 1, 7, '#5a3b22'); rect(x, 39, H0 + 9, 7, 6, '#c9a066'); rect(x, 41, H0 + 10, 3, 4, '#f4e9c8'); rect(x, 44, H0 + 11, 1, 2, '#f4e9c8');  // placa com caneca
  return c;
}
function sprQuartel() {
  const c = cv(48, 32 + MARGEM), x = c.getContext('2d'); const H0 = MARGEM;
  sombra(x, 48, 32 + MARGEM);
  rect(x, 2, H0 + 16, 44, 14, '#8d8d96'); for (let j = 0; j < 14; j += 4) { rect(x, 2, H0 + 16 + j, 44, 1, '#5e5e68'); for (let i = (j / 4 % 2) * 4; i < 44; i += 8) rect(x, 2 + i, H0 + 16 + j, 1, 4, '#5e5e68'); }
  rect(x, 2, H0 + 16, 44, 1, '#b8b8c2');
  for (let j = 0; j < 14; j++) { const inset = Math.floor((13 - j) * 0.55); rect(x, 0 + inset, H0 + 3 + j, 48 - inset * 2, 1, j === 13 ? '#5a2a22' : (j % 3 === 0 ? '#9a3a30' : '#b04a3a')); } // telhado de telhas
  rect(x, 19, H0 + 19, 10, 11, '#2b1c10'); rect(x, 20, H0 + 20, 8, 10, '#5a3f26'); rect(x, 23, H0 + 20, 2, 10, '#3b2514'); dot(x, 26, H0 + 25, '#e0b84a');
  for (const px of [6, 38]) { rect(x, px, H0 + 21, 4, 5, '#1c140c'); rect(x, px + 1, H0 + 22, 2, 3, '#7a8aa0'); }
  rect(x, 40, H0 - 4, 1, 12, '#5a3b22'); rect(x, 41, H0 - 4, 7, 5, '#2a4a9a'); rect(x, 41, H0 - 4, 7, 1, '#4a6ac0'); dot(x, 44, H0 - 2, '#e8dcc0'); dot(x, 45, H0 - 2, '#e8dcc0'); // bandeira azul
  return c;
}
function sprForja() {
  const c = cv(32, 32 + MARGEM), x = c.getContext('2d'); const H0 = MARGEM;
  sombra(x, 32, 32 + MARGEM);
  rect(x, 2, H0 + 14, 28, 15, '#7a7a84'); for (let j = 0; j < 15; j += 4) rect(x, 2, H0 + 14 + j, 28, 1, '#55555f'); rect(x, 2, H0 + 14, 28, 1, '#a4a4ae');
  for (let j = 0; j < 11; j++) { const inset = Math.floor((10 - j) * 0.6); rect(x, inset, H0 + 4 + j, 32 - inset * 2, 1, j % 3 === 0 ? '#4a4a54' : '#5c5c68'); }
  rect(x, 22, H0 - 6, 5, 12, '#6e6e78'); rect(x, 22, H0 - 6, 5, 1, '#9a9aa4'); dot(x, 24, H0 - 8, '#999'); dot(x, 25, H0 - 10, '#888'); dot(x, 23, H0 - 12, '#777');   // chaminé fumegando
  rect(x, 6, H0 + 19, 11, 10, '#1c140c'); rect(x, 7, H0 + 23, 9, 6, '#e0561e'); rect(x, 8, H0 + 25, 7, 4, '#ffb02e'); rect(x, 10, H0 + 27, 3, 2, '#fff1a8'); // fornalha acesa
  rect(x, 20, H0 + 22, 8, 3, '#40454f'); rect(x, 21, H0 + 25, 6, 4, '#40454f'); rect(x, 20, H0 + 22, 8, 1, '#7c8290');                                       // bigorna
  return c;
}
function sprPosto(tomado) {
  const c = cv(64, 60), x = c.getContext('2d');
  x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(4, 52, 56, 6);
  // paliçada em volta
  for (let i = 0; i < 14; i++) { const px = 4 + i * 4; rect(x, px, 26, 3, 24, '#7a5430'); rect(x, px, 26, 1, 24, '#9a6f43'); dot(x, px + 1, 25, '#7a5430'); dot(x, px + 1, 24, '#3b2514'); }
  rect(x, 3, 36, 58, 1, '#3b2514'); rect(x, 3, 44, 58, 1, '#3b2514');
  // portão
  rect(x, 26, 34, 12, 16, '#2b1c10'); rect(x, 27, 35, 10, 15, '#5a3f26'); rect(x, 31, 35, 2, 15, '#3b2514');
  // torre de vigia central
  rect(x, 24, 8, 16, 18, '#6a4727'); for (let j = 0; j < 18; j += 3) rect(x, 24, 8 + j, 16, 1, '#4d3320');
  rect(x, 22, 4, 20, 5, tomado ? '#2a4a9a' : '#8a2a2a'); rect(x, 22, 4, 20, 1, tomado ? '#4a6ac0' : '#b04a4a');
  rect(x, 31, -6 + 6, 2, 0, '#000');
  // mastro e bandeira
  rect(x, 32, 0, 1, 6, '#5a3b22'); rect(x, 33, 0, 9, 5, tomado ? '#2a4a9a' : '#b02a34'); rect(x, 33, 0, 9, 1, tomado ? '#4a6ac0' : '#d04a54'); dot(x, 37, 2, '#e8dcc0');
  return c;
}
export function buildPostos() { return { inimigo: sprPosto(false), meu: sprPosto(true) }; }
export function buildBuildings() {
  return {
    quartel: { s: sprQuartel(), margem: MARGEM }, forja: { s: sprForja(), margem: MARGEM },
    fazenda: { s: sprFazenda(), margem: 6 }, serraria: { s: sprSerraria(), margem: MARGEM }, pedreira: { s: sprPedreira(), margem: MARGEM },
    mina: { s: sprMina(), margem: MARGEM }, mercado: { s: sprMercado(), margem: 8 }, taverna: { s: sprTaverna(), margem: 8 },
    forte: { s: sprForte(), margem: MARGEM }, casa: { s: sprCasa(), margem: MARGEM }, armazem: { s: sprArmazem(), margem: MARGEM },
    palicada: { s: sprPalicada(), margem: 6 }, muralha: { s: sprMuralha(), margem: 6 }, portao: { s: sprPortao(), margem: 6 },
    torre: { s: sprTorre(), margem: MARGEM + 10 }, fogueira: { s: [sprFogueira(0), sprFogueira(1)], margem: 4 },
  };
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
  const inim = (tipo) => { const c = sprSoldado(tipo, 'lado', 0); return { n: c, f: silhueta(c), w: 12, h: 17 }; };
  return { bandido: faz(BANDIDO, 13, 16), lobo: faz(LOBO, 16, 10), saqueador: inim('saqueador'), soldado: inim('soldado'), barao: inim('barao'), brutamontes: inim('brutamontes'), espiao: inim('espiao'), arauto: inim('arauto'), capitao: inim('capitao'), cultista: inim('cultista'), nomade: inim('nomade'), cacador: inim('cacador'), minerador: inim('minerador'), karzano: inim('karzano'), nordico: inim('nordico'), morvano: inim('morvano'), emir: inim('emir'), jarl: inim('jarl'), condessa: inim('condessa'), ulfgar: inim('ulfgar'), ironar: inim('ironar'), velkan: inim('velkan'), alvar: inim('alvar'), aldric: inim('aldric'), g_raizes: inim('g_raizes'), g_tumulo: inim('g_tumulo'), g_lodo: inim('g_lodo'), g_abade: inim('g_abade'), g_jarl: inim('g_jarl'), g_wyrm: inim('g_wyrm') };
}

// ---------- soldados (12x17, 3 vistas x 3 quadros por tipo) ----------
const ROUPA = {
  aldeao: { corpo: '#7a8a4a', sombra: '#586636', topo: '#d8c070', luz: '#9aaa62' },
  aldeoa: { corpo: '#a8503e', sombra: '#7a3a2c', topo: '#e8e0d0', luz: '#c46a54' },
  milicia: { corpo: '#8a6a3a', sombra: '#6b4f2a', topo: '#6a4a28', luz: '#a8844c' },
  lanceiro: { corpo: '#5f7aa8', sombra: '#445a82', topo: '#9a9aa4', luz: '#86a0cc' },
  arqueiro: { corpo: '#4f7a3a', sombra: '#385a28', topo: '#3f6a2e', luz: '#6fa050' },
  cavaleiro: { corpo: '#a8aab8', sombra: '#7c7e90', topo: '#c4c6d4', luz: '#d6d8e6' },
  // tropas do Barão
  saqueador: { corpo: '#5a4a3a', sombra: '#3e3228', topo: '#2a2a2a', luz: '#7a6650' },
  soldado: { corpo: '#9a2a2a', sombra: '#6e1d1d', topo: '#4a4a56', luz: '#c04a4a' },
  brutamontes: { corpo: '#3e3e4a', sombra: '#2a2a34', topo: '#1c1c24', luz: '#5a5a6a' },
    ulfgar: { corpo: '#6b4a2a', sombra: '#4a321c', topo: '#3a2616', luz: '#8a6238' },
  ironar: { corpo: '#7a7a86', sombra: '#54545e', topo: '#c9a23a', luz: '#a8a8b8' },
  velkan: { corpo: '#5a2f7a', sombra: '#3b1f52', topo: '#9be86a', luz: '#8a52b8' },
  alvar: { corpo: '#2f6a78', sombra: '#1f4752', topo: '#d6e8ea', luz: '#4f9aaa' },
  arauto: { corpo: '#2a2f55', sombra: '#171a33', topo: '#e8d58a', luz: '#6a7ad8' },
  aldric: { corpo: '#d8d4cc', sombra: '#8a8680', topo: '#3a3f6a', luz: '#f4f2ee' },
  g_raizes: { corpo: '#4a6a2a', sombra: '#2e4418', topo: '#7a5a2a', luz: '#6e9a3e' },
  g_tumulo: { corpo: '#c8c0a8', sombra: '#8a826c', topo: '#d9b23a', luz: '#e8e2cc' },
  g_lodo: { corpo: '#3a4a3a', sombra: '#1e2a1e', topo: '#6a8a3a', luz: '#5a6e4a' },
  g_abade: { corpo: '#2a2228', sombra: '#141014', topo: '#c8c0d0', luz: '#4a3a48' },
  g_jarl: { corpo: '#a8c8e8', sombra: '#6a8aa8', topo: '#f0f6ff', luz: '#d0e4f8' },
  g_wyrm: { corpo: '#7a2a1a', sombra: '#4a160c', topo: '#e8a03a', luz: '#a84a2a' },
  capitao: { corpo: '#7a1e1e', sombra: '#4e1212', topo: '#c8c8d0', luz: '#a63a3a' },
  cultista: { corpo: '#3b4a2a', sombra: '#252f1a', topo: '#9ad05a', luz: '#5a6e3a' },
  nomade: { corpo: '#c9a46a', sombra: '#977a48', topo: '#e8dcc0', luz: '#e0c08a' },
  cacador: { corpo: '#6a7f94', sombra: '#455566', topo: '#cfdde8', luz: '#8fa6bb' },
  minerador: { corpo: '#7a5a3a', sombra: '#523a22', topo: '#c0c0c8', luz: '#9a7a52' },
  karzano: { corpo: '#d8b04a', sombra: '#a8842c', topo: '#2f8a8a', luz: '#f0cc6a' },
  nordico: { corpo: '#7a9ac0', sombra: '#53708f', topo: '#e8eef4', luz: '#a6c0dc' },
  morvano: { corpo: '#5a3a78', sombra: '#3b2552', topo: '#1c1424', luz: '#7e58a0' },
  emir: { corpo: '#2f8a8a', sombra: '#1f5f5f', topo: '#e8c24a', luz: '#4fb0b0' },
  jarl: { corpo: '#cfdde8', sombra: '#8fa4b8', topo: '#5a6a7a', luz: '#f0f6fa' },
  condessa: { corpo: '#3a1f4f', sombra: '#24112f', topo: '#b078e0', luz: '#5a3a78' },
  espiao: { corpo: '#4a4a55', sombra: '#34343d', topo: '#26262e', luz: '#666674' },
  barao: { corpo: '#5a1a1a', sombra: '#3a0f0f', topo: '#d4a830', luz: '#8a2a2a' },
};
function sprSoldado(tipo, vista, frame) {
  const c = cv(12, 17), x = c.getContext('2d'), P = ROUPA[tipo];
  const frente = vista === 'baixo', costas = vista === 'cima', lado = vista === 'lado';
  const pele = '#e8b890', cabelo = '#5a3a1e';
  // pernas
  const p = frame === 1 ? [0, 1] : frame === 2 ? [1, 0] : [0, 0];
  rect(x, 3, 13 + p[0], 2, 3 - p[0], '#3d2e20'); rect(x, 7, 13 + p[1], 2, 3 - p[1], '#3d2e20');
  rect(x, 3, 16 - (p[0] ? 0 : 0), 2, 1, '#241a10'); rect(x, 7, 16, 2, 1, '#241a10');
  // tronco
  rect(x, 2, 6, 8, 7, P.corpo); rect(x, 2, 6, 8, 1, P.luz); rect(x, 2, 12, 8, 1, P.sombra); rect(x, 2, 10, 8, 1, '#3d2e20'); // cinto
  rect(x, 1, 7, 1, 4, P.sombra); rect(x, 10, 7, 1, 4, P.sombra);                                                           // braços
  dot(x, 1, 11, pele); dot(x, 10, 11, pele);
  // cabeça
  rect(x, 3, 1, 6, 5, costas ? P.topo : pele);
  if (frente) { dot(x, 4, 3, '#222'); dot(x, 7, 3, '#222'); rect(x, 5, 4, 2, 1, '#c98d6a'); }
  if (lado) { dot(x, 7, 3, '#222'); }
  // capacete / capuz
  rect(x, 3, 0, 6, 2, P.topo); rect(x, 2, 1, 1, 3, P.topo); rect(x, 9, 1, 1, 3, P.topo);
  if (costas) rect(x, 3, 1, 6, 4, P.topo);
  if (tipo === 'cavaleiro') { rect(x, 5, -1 < 0 ? 0 : 0, 2, 1, '#b02a34'); dot(x, 5, 0, '#e04a4a'); dot(x, 6, 0, '#e04a4a'); rect(x, 5, 1, 2, 1, '#8a1f28'); }
  if (tipo === 'arqueiro') { rect(x, 2, 2, 1, 4, P.topo); rect(x, 9, 2, 1, 4, P.topo); }
  // arma
  if (tipo === 'lanceiro') { rect(x, 11, 0, 1, 16, '#c9a066'); dot(x, 11, 0, '#d8dbe4'); dot(x, 11, 1, '#aeb2c0'); rect(x, 0, 7, 3, 5, '#7a5430'); rect(x, 0, 7, 3, 1, '#a87c4e'); }
  else if (tipo === 'arqueiro') { for (let j = 3; j < 14; j++) dot(x, 10 + (j < 6 || j > 10 ? 1 : (j % 2 ? 0 : 1)) - (j > 5 && j < 11 ? 0 : 0), j, '#7a5430'); rect(x, 11, 3, 1, 11, '#e8dcc0'); dot(x, 11, 3, '#7a5430'); dot(x, 11, 13, '#7a5430'); }
  else if (tipo === 'cavaleiro') { rect(x, 0, 6, 3, 7, '#b02a34'); rect(x, 0, 6, 3, 1, '#d8dbe4'); rect(x, 0, 12, 3, 1, '#d8dbe4'); dot(x, 1, 9, '#e8c24a'); rect(x, 11, 3, 1, 10, '#d8dbe4'); dot(x, 11, 13, '#6a4727'); dot(x, 10, 12, '#6a4727'); }
  else if (tipo === 'aldeao' || tipo === 'aldeoa') { rect(x, 11, 3, 1, 9, '#9a7a4a'); rect(x, 10, 2, 3, 1, '#b8b8c0'); }
  else { rect(x, 11, 7, 1, 5, '#9a9aa4'); dot(x, 11, 12, '#6a4727'); dot(x, 10, 12, '#6a4727'); rect(x, 0, 8, 2, 4, '#7a5430'); } // milícia: espada curta e escudo de madeira
  return c;
}
export function buildSoldados() {
  const out = {};
  for (const tipo of ['milicia', 'lanceiro', 'arqueiro', 'cavaleiro', 'aldeao', 'aldeoa']) {
    out[tipo] = { baixo: [], cima: [], lado: [], flash: {} };
    for (const v of ['baixo', 'cima', 'lado']) for (let f = 0; f < 3; f++) out[tipo][v].push(sprSoldado(tipo, v, f));
    for (const v of ['baixo', 'cima', 'lado']) out[tipo].flash[v] = out[tipo][v].map((c) => silhueta(c));
  }
  return out;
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
