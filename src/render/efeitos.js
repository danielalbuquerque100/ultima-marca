// Efeitos visuais cosméticos (não afetam a simulação): partículas, clima por estação, vinheta e tremida de tela.
import { hash2 } from '../sim/rng.js';
import { seasonOf } from '../sim/game.js';

const mundo = [];                 // partículas em coordenadas do mundo (pixels)
const clima = [];                 // partículas em coordenadas da tela
let ultT = 0, tremor = 0, ultHpRei = null, fumaT = 0, poeiraT = 0, vinheta = null, vinhetaTam = '';
const hpInimigos = new Map();

const rnd = Math.random;
export const tremer = (v) => { tremor = Math.max(tremor, v); };
export const deslocamento = () => (tremor > 0.01 ? [(rnd() - 0.5) * tremor * 14, (rnd() - 0.5) * tremor * 14] : [0, 0]);

function jorra(x, y, n, cor, vel, vida, tam = 3, grav = 0) {
  for (let i = 0; i < n; i++) { const a = rnd() * 6.283, v = vel * (0.4 + rnd() * 0.8); mundo.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - vel * 0.25, t: 0, vida: vida * (0.6 + rnd() * 0.6), cor, tam, grav }); }
  if (mundo.length > 260) mundo.splice(0, mundo.length - 260);
}

export function atualiza(g, tempo, cam, vw, vh, TS) {
  const dt = Math.max(0, Math.min(0.1, tempo - ultT)); ultT = tempo; if (!dt) return;
  const k = g.king, kx = k.x * TS, ky = k.y * TS;
  tremor = Math.max(0, tremor - dt * 1.8);
  if (g.tremor) { tremer(g.tremor); g.tremor = 0; }
  // rei ferido: sangue-faísca vermelha + tremida
  if (ultHpRei !== null && k.hp < ultHpRei - 0.5 && k.hp > 0) { jorra(kx, ky - 10, 10, '#d8352c', 150, 0.45, 3, 380); tremer(Math.min(1, 0.35 + (ultHpRei - k.hp) / 40)); }
  ultHpRei = k.hp;
  // inimigos feridos: faíscas
  for (const e of g.ents) {
    const antes = hpInimigos.get(e.id);
    if (antes !== undefined && e.hp < antes) { const ex = e.x * TS, ey = e.y * TS; jorra(ex, ey - 12, 8, e.partida || e.posto || e.porto ? '#ffd9a0' : '#ffffff', 140, 0.35, 3, 300); if (e.hp <= 0) jorra(ex, ey - 8, 14, '#c9bfa8', 110, 0.6, 4, 120); }
    hpInimigos.set(e.id, e.hp);
  }
  if (hpInimigos.size > 120) for (const id of hpInimigos.keys()) if (!g.ents.some((e) => e.id === id)) hpInimigos.delete(id);
  // poeira dos passos
  poeiraT -= dt; const andando = Math.hypot(k.vx || 0, k.vy || 0) > 0.5 || g._moveu;
  if (poeiraT <= 0 && k.dodgeT > 0) { poeiraT = 0.04; jorra(kx, ky + 8, 2, '#b9a67a', 50, 0.4, 4, -20); }
  // fumaça da chaminé do forte
  fumaT -= dt;
  if (fumaT <= 0) { fumaT = 0.45; const f = g.constr.find((b) => b.tipo === 'forte'); if (f) mundo.push({ x: (f.x + 2.2) * TS, y: (f.y - 0.1) * TS, vx: 6 + rnd() * 8, vy: -22 - rnd() * 8, t: 0, vida: 2.2, cor: '#cfc8bd', tam: 5, grav: 0, fumaca: true }); }
  for (const p of mundo) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav || 0) * dt; p.vx *= 1 - Math.min(1, dt * 2.2); }
  for (let i = mundo.length - 1; i >= 0; i--) if (mundo[i].t >= mundo[i].vida) mundo.splice(i, 1);
  // clima por estação
  const est = seasonOf(g);
  const alvo = est === 'Inverno' ? 70 : est === 'Outono' ? 22 : 0;
  while (clima.length < alvo) clima.push({ x: rnd() * vw, y: -10 - rnd() * 40, vx: (est === 'Inverno' ? -10 : -30) - rnd() * 14, vy: est === 'Inverno' ? 40 + rnd() * 40 : 28 + rnd() * 25, ph: rnd() * 6, tam: est === 'Inverno' ? 2 + (rnd() < 0.3 ? 1 : 0) : 4, cor: est === 'Inverno' ? '#f4f8ff' : ['#c8641e', '#d9962a', '#a04a18'][Math.floor(rnd() * 3)] });
  for (let i = clima.length - 1; i >= 0; i--) {
    const p = clima[i]; p.ph += dt * 2; p.x += (p.vx + Math.sin(p.ph) * 14) * dt; p.y += p.vy * dt;
    if (p.y > vh + 10 || p.x < -20) { if (clima.length > alvo) clima.splice(i, 1); else { p.y = -10; p.x = rnd() * (vw + 60); } }
  }
  if (!alvo && clima.length) clima.length = Math.max(0, clima.length - 4);
}

export function desenhaMundo(ctx, cam) {
  for (const p of mundo) {
    const a = 1 - p.t / p.vida; const x = Math.round(p.x - cam.x), y = Math.round(p.y - cam.y);
    if (x < -20 || y < -20 || x > cam.vw + 20 || y > cam.vh + 20) continue;
    if (p.fumaca) { ctx.globalAlpha = a * 0.45; const s = p.tam + p.t * 7; ctx.fillStyle = p.cor; ctx.fillRect(x - s / 2, y - s / 2, s, s); }
    else { ctx.globalAlpha = Math.min(1, a * 1.4); ctx.fillStyle = p.cor; ctx.fillRect(x, y, p.tam, p.tam); }
  }
  ctx.globalAlpha = 1;
}

export function desenhaClima(ctx, g, vw, vh) {
  const est = seasonOf(g);
  const tom = { Verão: 'rgba(255,214,110,.05)', Outono: 'rgba(220,120,40,.10)', Inverno: 'rgba(170,200,245,.2)' }[est];
  if (tom) { ctx.fillStyle = tom; ctx.fillRect(0, 0, vw, vh); }
  for (const p of clima) { ctx.fillStyle = p.cor; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.tam, p.tam); }
  // vinheta suave nas bordas
  const chave = vw + 'x' + vh;
  if (!vinheta || vinhetaTam !== chave) {
    vinhetaTam = chave; vinheta = document.createElement('canvas'); vinheta.width = vw; vinheta.height = vh;
    const c = vinheta.getContext('2d'); const gr = c.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.42, vw / 2, vh / 2, Math.hypot(vw, vh) * 0.62);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.5)'); c.fillStyle = gr; c.fillRect(0, 0, vw, vh);
  }
  ctx.drawImage(vinheta, 0, 0);
}

// decoração de terreno: flores, tufos, pedrinhas, neve e espuma de costa. Calculada UMA vez por mundo (sem alocar nada por quadro).
const FLORES = ['#e0453a', '#f2d044', '#f4f1e8', '#6aa8ff', '#e07ac8'];
let DECO = null;
function prepara(g, seed) {
  const { tiles: T, w: W, h: H } = g.world; const n = W * H;
  DECO = { seed, k: new Uint8Array(n), ox: new Uint8Array(n), oy: new Uint8Array(n), c: new Uint8Array(n), b: new Uint8Array(n), w: new Uint8Array(n) };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, t = T[i], h = hash2(x, y, seed + 55);
    if (t === 3) {
      DECO.w[i] = h < 0.5 ? 40 + Math.floor(h * 60) % 24 : 0;                   // neve (inverno): largura
      if (h < 0.07) { DECO.k[i] = 1; DECO.c[i] = Math.floor(hash2(x, y, seed + 66) * FLORES.length); DECO.ox[i] = 6 + Math.floor(hash2(x, y, seed + 67) * 16); DECO.oy[i] = 8 + Math.floor(hash2(x, y, seed + 68) * 14); }
      else if (h < 0.17) { DECO.k[i] = 2; DECO.ox[i] = 6 + Math.floor(hash2(x, y, seed + 69) * 18); DECO.oy[i] = 12 + Math.floor(hash2(x, y, seed + 70) * 12); }
      else if (h < 0.19) { DECO.k[i] = 3; DECO.ox[i] = 8 + Math.floor(hash2(x, y, seed + 71) * 14); DECO.oy[i] = 14 + Math.floor(hash2(x, y, seed + 72) * 10); }
    } else if (t === 2) {
      if (h < 0.05) { DECO.k[i] = 4; DECO.ox[i] = 8 + Math.floor(h * 300 % 16); DECO.oy[i] = 10 + Math.floor(h * 700 % 14); }
      else if (h < 0.09) { DECO.k[i] = 5; DECO.ox[i] = 6 + Math.floor(h * 400 % 16); }
    } else if (t === 1) {
      const land = (dx, dy) => { const xx = x + dx, yy = y + dy; return xx >= 0 && yy >= 0 && xx < W && yy < H && T[yy * W + xx] >= 2; };
      DECO.b[i] = (land(0, -1) ? 1 : 0) | (land(0, 1) ? 2 : 0) | (land(-1, 0) ? 4 : 0) | (land(1, 0) ? 8 : 0);
    }
  }
}
export function decoraTile(ctx, t, x, y, px, py, seed, tempo, g, inverno) {
  if (!DECO || DECO.seed !== seed) prepara(g, seed);
  const i = y * g.world.w + x, k = DECO.k[i];
  if (t === 3) {
    if (inverno) { const w = DECO.w[i]; if (w) { const oy = py + 10 + (w % 10); ctx.globalAlpha = 0.62; ctx.fillStyle = '#f4f8ff'; ctx.fillRect(px + 4, oy, w - 30, 5); ctx.globalAlpha = 0.85; ctx.fillStyle = '#ffffff'; ctx.fillRect(px + 6, oy, w - 34, 2); ctx.globalAlpha = 1; } return; }
    if (!k) return; const ox = px + DECO.ox[i], oy = py + DECO.oy[i];
    if (k === 1) { ctx.fillStyle = '#2c6a2a'; ctx.fillRect(ox + 1, oy + 3, 2, 5); ctx.fillStyle = FLORES[DECO.c[i]]; ctx.fillRect(ox - 1, oy, 6, 4); ctx.fillStyle = '#ffe9a0'; ctx.fillRect(ox + 1, oy + 1, 2, 2); }
    else if (k === 2) { const sway = Math.sin(tempo * 2 + x * 1.7 + y) > 0.6 ? 2 : 0; ctx.fillStyle = '#244f23'; ctx.fillRect(ox + sway, oy, 2, 6); ctx.fillRect(ox - 3, oy + 2, 2, 4); ctx.fillRect(ox + 4 + sway, oy + 1, 2, 5); ctx.fillStyle = '#4f8f3a'; ctx.fillRect(ox + sway, oy, 2, 2); ctx.fillRect(ox + 4 + sway, oy + 1, 2, 2); }
    else if (k === 3) { ctx.fillStyle = '#3a3a40'; ctx.fillRect(ox, oy, 8, 5); ctx.fillStyle = '#8a8a96'; ctx.fillRect(ox + 1, oy, 6, 3); ctx.fillStyle = '#b8b8c6'; ctx.fillRect(ox + 1, oy, 3, 1); }
  } else if (t === 2) {
    if (k === 4) { const ox = px + DECO.ox[i], oy = py + DECO.oy[i]; ctx.fillStyle = '#f0e6d2'; ctx.fillRect(ox, oy, 4, 3); ctx.fillStyle = '#c9b68a'; ctx.fillRect(ox, oy + 2, 4, 1); }
    else if (k === 5) { ctx.globalAlpha = 0.45; ctx.fillStyle = '#a08250'; ctx.fillRect(px + DECO.ox[i], py + 18, 6, 2); ctx.globalAlpha = 1; }
  } else if (t === 1) {
    const b = DECO.b[i]; if (!b) return;
    ctx.globalAlpha = 0.45 + 0.35 * Math.sin(tempo * 2.4 + x * 0.9 + y * 0.7); ctx.fillStyle = '#f0faff';
    const o = Math.round(Math.sin(tempo * 1.6 + x + y) * 2) + 2;
    if (b & 1) ctx.fillRect(px + 2, py + o, 28, 2); if (b & 2) ctx.fillRect(px + 2, py + 30 - o, 28, 2);
    if (b & 4) ctx.fillRect(px + o, py + 2, 2, 28); if (b & 8) ctx.fillRect(px + 30 - o, py + 2, 2, 28);
    ctx.globalAlpha = 1;
  }
}