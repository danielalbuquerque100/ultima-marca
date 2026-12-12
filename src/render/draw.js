// Desenho do mundo no canvas (só leitura do estado). Usa o atlas de pixel art de art.js.
import { T, W, H } from '../sim/world.js';
import { def as defReino } from '../sim/reinos.js';
import { hash2 } from '../sim/rng.js';
import { noite, TIPOS, seasonOf } from '../sim/game.js';
import { atualiza, desenhaMundo, desenhaClima, decoraTile, deslocamento } from './efeitos.js';
import { buildAtlas, buildKing, buildTrees, buildMobs, buildBuildings, buildSoldados, buildPostos, PX, ESCALA } from './art.js';
import { CATALOGO } from '../sim/refugio.js';

export const TS = PX * ESCALA;     // 32 px na tela
const COR_MINI = ['#1c3f5c', '#2f7090', '#d6c48c', '#5f8c3b', '#2f6330', '#8f9a54', '#7a7a86', '#4a5a38', '#9c7d52', '#e8f0f6', '#dcc08a'];
let atlas = null, rei = null, treeSprites = null, mobs = null, preds = null, soldados = null, postosSpr = null;

export function camera(g, vw, vh) {
  const cx = g.king.x * TS - vw / 2, cy = g.king.y * TS - vh / 2;
  return { x: Math.max(-vw * 0.2, Math.min(W * TS - vw * 0.8, cx)), y: Math.max(-vh * 0.2, Math.min(H * TS - vh * 0.8, cy)) };
}

let passo = 0, ultX = null, ultY = null;

let ARV = null, ARVseed = null;
function arvoresDoMundo(g, seed) { // todas as árvores do mundo, calculadas uma vez e ordenadas por y
  if (ARV && ARVseed === seed) return ARV;
  ARV = []; ARVseed = seed;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g.world.tiles[y * W + x] !== T.FOREST) continue;
    const n = hash2(x, y, seed + 9) > 0.45 ? 2 : 1;
    for (let q = 0; q < n; q++) { const hx = hash2(x, y, seed + 20 + q), hy = hash2(x, y, seed + 30 + q), hs = hash2(x, y, seed + 40 + q); ARV.push({ x: x * TS + 4 + hx * 24, y: y * TS + 6 + hy * 22, s: Math.floor(hs * 6) }); }
  }
  ARV.sort((a, b) => a.y - b.y); return ARV;
}
function primeiraArvore(AR, y) { let lo = 0, hi = AR.length; while (lo < hi) { const m = (lo + hi) >> 1; if (AR[m].y < y) lo = m + 1; else hi = m; } return lo; }
export function drawWorld(ctx, g, vw, vh, tempo) {
  if (!atlas) { atlas = buildAtlas(); rei = buildKing(); treeSprites = buildTrees(); mobs = buildMobs(); preds = buildBuildings(); soldados = buildSoldados(); postosSpr = buildPostos(); }
  ctx.imageSmoothingEnabled = false;
  const cam = camera(g, vw, vh); cam.vw = vw; cam.vh = vh;
  ctx.fillStyle = COR_MINI[0]; ctx.fillRect(0, 0, vw, vh);
  atualiza(g, tempo, cam, vw, vh, TS); const inverno = seasonOf(g) === 'Inverno'; const [shx, shy] = deslocamento();
  ctx.save(); ctx.translate(Math.round(shx), Math.round(shy));
  const x0 = Math.max(0, Math.floor(cam.x / TS)), y0 = Math.max(0, Math.floor(cam.y / TS));
  const x1 = Math.min(W - 1, Math.floor((cam.x + vw) / TS)), y1 = Math.min(H - 1, Math.floor((cam.y + vh) / TS));
  const seed = g.seed, frameAgua = Math.floor(tempo * 1.6) % 2, A = atlas.canvas, nv = atlas.variantes;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const t = g.world.tiles[y * W + x];
    const px = Math.floor(x * TS - cam.x), py = Math.floor(y * TS - cam.y);
    let col;
    if (t <= 1) col = (Math.floor(hash2(x, y, seed) * 4)) * 2 + frameAgua;
    else if (t === T.GRASS) { const r = hash2(x, y, seed); col = r > 0.93 ? 4 + Math.floor((r - 0.93) / 0.07 * 3) : Math.floor(r / 0.93 * 4); }
    else col = Math.floor(hash2(x, y, seed) * nv[t]);
    ctx.drawImage(A, col * PX, t * PX, PX, PX, px, py, TS, TS);
    decoraTile(ctx, t, x, y, px, py, seed, tempo, g, inverno);
  }
  // árvores atrás do rei, depois o rei, depois as árvores na frente dele
  const kyPx = g.king.y * TS;
  const desenhaArvore = (a) => {
    if (a.x < cam.x - 40 || a.x > cam.x + vw + 40 || a.y < cam.y - 40 || a.y > cam.y + vh + 60) return;
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(Math.round(a.x - cam.x - 10), Math.round(a.y - cam.y + 8), 20, 5);
    ctx.drawImage(treeSprites[a.s], Math.round(a.x - cam.x - TS / 2), Math.round(a.y - cam.y - TS + 4), TS, TS * 18 / 16);
  };
  // objetos que se ordenam por profundidade (y): árvores, inimigos e o rei
  const itens = [];
  for (const e of g.ents) itens.push({ y: e.y * TS, f: () => drawMob(ctx, e, cam, tempo) });
  for (const p of g.barao.postos) { const px = p.x * TS - cam.x, py = p.y * TS - cam.y; if (px < -80 || py < -80 || px > vw + 80 || py > vh + 80) continue; itens.push({ y: (p.y + 1.5) * TS, f: () => ctx.drawImage(p.tomado ? postosSpr.meu : postosSpr.inimigo, Math.round(px - 64), Math.round(py - 64 + 30), 128, 120) }); }
  itens.push({ y: g.porto.y * TS, f: () => drawFarol(ctx, g.porto, cam, tempo) });
  for (const r of g.reinos || []) { const px = r.x * TS - cam.x, py = r.y * TS - cam.y; if (px < -160 || py < -160 || px > vw + 160 || py > vh + 160) continue; itens.push({ y: (r.y + 2) * TS, f: () => drawCapital(ctx, r, cam, tempo) }); }
  for (const e of g.ents) if (e.tele) itens.push({ y: -1e9, f: () => drawTele(ctx, e, cam) });
  for (const p of g.perigos || []) itens.push({ y: -1e9, f: () => drawPerigo(ctx, p, cam) });
  for (const b of g.baus || []) {
    if (b.aberto) continue; const px = b.x * TS - cam.x, py = b.y * TS - cam.y; if (px < -40 || py < -40 || px > vw + 40 || py > vh + 40) continue;
    itens.push({ y: b.y * TS, f: () => drawBau(ctx, b, cam, tempo) });
  }
  for (const a of g.viajantes || []) { if (a.hp > 0) itens.push({ y: a.y * TS, f: () => drawSoldado(ctx, a, cam, tempo) }); }
  for (const v of g.vilas || []) {
    const px = v.x * TS - cam.x, py = v.y * TS - cam.y; if (px < -140 || py < -140 || px > vw + 140 || py > vh + 140) continue;
    itens.push({ y: (v.y - 1) * TS, f: () => drawVila(ctx, v, cam, tempo) });
    if (v.estado !== 'hostil') for (const a of v.gente) itens.push({ y: a.y * TS, f: () => drawSoldado(ctx, a, cam, tempo) });
  }
  for (const r of g.magia.ruinas) itens.push({ y: r.y * TS + 8, f: () => drawRuina(ctx, r, cam, tempo) });
  for (const l of (g.masm && g.masm.lista) || []) itens.push({ y: l.y * TS + 6, f: () => drawMasmorra(ctx, l, cam, tempo, g.masm.feitas.includes(l.id), g.masm.ativa && g.masm.ativa.id === l.id) });
  for (const s of g.soldados) itens.push({ y: s.y * TS, f: () => { drawSoldado(ctx, s, cam, tempo); if (s.heroi) drawEtiqueta(ctx, { x: s.x, y: s.y, nome: '★ ' + s.nomeHeroi }, cam); } });
  if (g.escudeiro && !(g.escudeiro.caido > 0)) itens.push({ y: g.escudeiro.y * TS, f: () => { drawSoldado(ctx, g.escudeiro, cam, tempo); drawEtiqueta(ctx, g.escudeiro, cam); } });
  for (const a of g.animais || []) itens.push({ y: a.y * TS, f: () => drawBoi(ctx, a, cam, tempo) });
  for (const s of g.aldeoes || []) itens.push({ y: s.y * TS, f: () => drawSoldado(ctx, s, cam, tempo) });
  for (const b of g.constr) {
    const c = CATALOGO[b.tipo];
    if (b.x * TS + c.w * TS < cam.x - 20 || b.x * TS > cam.x + vw + 20 || b.y * TS + c.h * TS < cam.y - 60 || b.y * TS > cam.y + vh + 20) continue;
    itens.push({ y: (b.y + c.h) * TS - (c.solido || c.portao ? 0 : TS * 0.4), f: () => { drawBuilding(ctx, b, c, cam, tempo); if (b.tipo === 'forte') drawCastelo(ctx, b, cam, tempo, g.castelo || 1); } });
  }
  itens.push({ y: kyPx, f: () => drawKing(ctx, g, cam) });
  if (g.pet && !(g.pet.fora > 0)) itens.push({ y: g.pet.y * TS, f: () => drawPet(ctx, g.pet, cam, tempo) });
  itens.sort((a, b) => a.y - b.y);
  const AR = arvoresDoMundo(g, seed); let ai = primeiraArvore(AR, cam.y - 60); const aFim = cam.y + vh + 60;
  for (const it of itens) { while (ai < AR.length && AR[ai].y <= it.y) { desenhaArvore(AR[ai]); ai++; } it.f(); }
  while (ai < AR.length && AR[ai].y <= aFim) { desenhaArvore(AR[ai]); ai++; }
  drawGhost(ctx, g, cam);
  for (const t of g.tiros) { // flechas das torres
    const f = Math.min(1, t.t / 0.2); const ax = (t.x0 + (t.x1 - t.x0) * f) * TS - cam.x, ay = (t.y0 + (t.y1 - t.y0) * f) * TS - cam.y;
    const ang = Math.atan2(t.y1 - t.y0, t.x1 - t.x0);
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ax - Math.cos(ang) * 8, ay - Math.sin(ang) * 8); ctx.lineTo(ax, ay); ctx.stroke();
  }
  drawMagia(ctx, g, cam, tempo);
  desenhaMundo(ctx, cam);
  drawFx(ctx, g, cam);
  ctx.restore();
  drawAlertas(ctx, g, cam, vw, vh);
  const n = noite(g);
  if (n > 0) {
    ctx.fillStyle = `rgba(8,12,38,${(n * 0.58).toFixed(3)})`; ctx.fillRect(0, 0, vw, vh);
    // luz de fogueiras, janelas do forte e torres (aditivo, barato)
    ctx.globalCompositeOperation = 'lighter';
    for (const b of g.constr) {
      const c = CATALOGO[b.tipo]; if (!(c.luz || b.tipo === 'forte' || b.tipo === 'torre')) continue;
      const cx = (b.x + c.w / 2) * TS - cam.x, cy = (b.y + c.h / 2) * TS - cam.y;
      if (cx < -200 || cy < -200 || cx > vw + 200 || cy > vh + 200) continue;
      const raio = (c.luz ? 130 : 90) * (0.93 + 0.07 * Math.sin(tempo * 9 + b.id));
      const gr = ctx.createRadialGradient(cx, cy, 4, cx, cy, raio);
      gr.addColorStop(0, `rgba(255,170,70,${(0.55 * n).toFixed(3)})`); gr.addColorStop(1, 'rgba(255,120,20,0)');
      ctx.fillStyle = gr; ctx.fillRect(cx - raio, cy - raio, raio * 2, raio * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  desenhaClima(ctx, g, vw, vh);
  if (g.clima && g.clima.chuva && seasonOf(g) !== 'Inverno') drawChuva(ctx, g, vw, vh, tempo);
  return cam;
}

function drawBau(ctx, b, cam, tempo) {
  const px = Math.round(b.x * TS - cam.x), py = Math.round(b.y * TS - cam.y);
  const cor = b.raridade === 'epico' ? ['#b03a8a', '#f0c8ff'] : b.raridade === 'raro' ? ['#3a6ab0', '#c8e0ff'] : ['#8a5a2a', '#ffd070'];
  const brilho = 0.5 + 0.5 * Math.sin(tempo * 4 + b.id);
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(px - 11, py + 6, 22, 5);
  ctx.fillStyle = cor[0]; ctx.fillRect(px - 10, py - 6, 20, 14); ctx.fillStyle = '#00000044'; ctx.fillRect(px - 10, py + 4, 20, 4);
  ctx.fillStyle = cor[1]; ctx.fillRect(px - 10, py - 6, 20, 3); ctx.fillRect(px - 2, py - 1, 4, 5);
  if (b.raridade !== 'comum' || brilho > 0.85) { ctx.fillStyle = `rgba(255,255,200,${0.3 + brilho * 0.6})`; ctx.fillRect(px + 6 + Math.sin(tempo * 3) * 3, py - 12 - brilho * 4, 3, 3); }
}
function drawCapital(ctx, r, cam, tempo) {
  const df = defReino(r.id); const px = Math.round(r.x * TS - cam.x), py = Math.round(r.y * TS - cam.y);
  const cor = r.derrotado ? '#6a6a70' : df.cor;
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(px - 70, py + 26, 140, 12);
  const torre = (x, h) => { ctx.fillStyle = '#7d7d88'; ctx.fillRect(x, py - h, 26, h + 30); ctx.fillStyle = '#9b9ba8'; ctx.fillRect(x, py - h, 26, 4); ctx.fillStyle = '#5c5c68'; for (let i = 0; i < 4; i++) ctx.fillRect(x + i * 7, py - h - 6, 5, 6); ctx.fillStyle = '#2a2a32'; ctx.fillRect(x + 10, py - h + 14, 6, 12); };
  ctx.fillStyle = '#8b8b96'; ctx.fillRect(px - 62, py - 18, 124, 48); ctx.fillStyle = '#a4a4b0'; ctx.fillRect(px - 62, py - 18, 124, 4);
  ctx.fillStyle = '#6a6a76'; for (let i = 0; i < 8; i++) ctx.fillRect(px - 62 + i * 17, py - 26, 10, 8);
  ctx.fillStyle = '#2a2020'; ctx.fillRect(px - 10, py + 2, 20, 28);
  torre(px - 84, 56); torre(px + 58, 56);
  if (!r.derrotado) { const o = Math.sin(tempo * 3) * 2; ctx.fillStyle = '#4a3a2a'; ctx.fillRect(px - 1, py - 70, 3, 44); ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(px + 2, py - 70); ctx.lineTo(px + 30 + o, py - 62); ctx.lineTo(px + 2, py - 52); ctx.fill(); }
  else { ctx.fillStyle = 'rgba(40,40,40,.5)'; ctx.fillRect(px - 62, py - 18, 124, 48); }
  ctx.font = 'bold 12px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText(r.nome, px + 1, py + 49); ctx.fillStyle = cor; ctx.fillText(r.nome, px, py + 48);
}
function drawVila(ctx, v, cam, tempo) {
  const px = Math.round(v.x * TS - cam.x), py = Math.round(v.y * TS - cam.y);
  const casa = (x, y, w, h, telhado) => { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x - 2, y + h - 2, w + 6, 5); ctx.fillStyle = '#8a6a44'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#6a4c2e'; ctx.fillRect(x, y + h - 4, w, 4); ctx.fillStyle = telhado; ctx.beginPath(); ctx.moveTo(x - 4, y + 2); ctx.lineTo(x + w / 2, y - 16); ctx.lineTo(x + w + 4, y + 2); ctx.fill(); ctx.fillStyle = '#2a1a10'; ctx.fillRect(x + w / 2 - 3, y + h - 12, 6, 12); };
  const tel = v.estado === 'hostil' ? '#7a2a2a' : v.estado === 'neutra' ? '#b89a4a' : '#4a7a3a';
  casa(px - 44, py - 14, 30, 24, tel); casa(px + 12, py - 20, 34, 26, tel); casa(px - 14, py + 10, 28, 22, tel);
  const cor = v.estado === 'hostil' ? '#d03030' : v.estado === 'neutra' ? '#f0f0f0' : '#5ad05a';
  ctx.fillStyle = '#4a3a2a'; ctx.fillRect(px - 1, py - 52, 3, 36); ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(px + 2, py - 52); ctx.lineTo(px + 22 + Math.sin(tempo * 3) * 2, py - 46); ctx.lineTo(px + 2, py - 38); ctx.fill();
  if (v.estado === 'hostil') { ctx.fillStyle = '#ff7030'; ctx.fillRect(px + 30, py + 14, 6, 6); ctx.fillStyle = '#ffd060'; ctx.fillRect(px + 31, py + 12 - Math.floor(tempo * 6) % 3, 4, 4); }
  ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText(v.nome, px + 1, py + 47); ctx.fillStyle = '#f3e6c4'; ctx.fillText(v.nome, px, py + 46);
}
function drawRuina(ctx, r, cam, tempo) {
  const px = Math.round(r.x * TS - cam.x), py = Math.round(r.y * TS - cam.y);
  if (px < -60 || py < -60 || px > cam.vw + 60 || py > cam.vh + 60) return;
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(px, py + 8, 26, 8, 0, 0, 7); ctx.fill();
  const pedra = (x, y, w, h, c) => { ctx.fillStyle = '#2a2a33'; ctx.fillRect(px + x - 1, py + y - 1, w + 2, h + 2); ctx.fillStyle = c; ctx.fillRect(px + x, py + y, w, h); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(px + x, py + y, w, 2); };
  pedra(-24, -6, 8, 20, '#7d7d8a'); pedra(-14, -22, 9, 36, '#8a8a98'); pedra(6, -16, 9, 30, '#777784'); pedra(17, -4, 8, 18, '#8a8a98'); pedra(-8, 8, 16, 7, '#6a6a76');
  if (r.usada) { ctx.fillStyle = '#3a3a46'; ctx.fillRect(px - 3, py - 2, 6, 6); return; }
  const pulso = 0.6 + 0.4 * Math.sin(tempo * 3 + r.x);
  const gr = ctx.createRadialGradient(px, py - 6, 2, px, py - 6, 34 + pulso * 8);
  gr.addColorStop(0, `rgba(190,140,255,${(0.75 * pulso).toFixed(2)})`); gr.addColorStop(1, 'rgba(120,70,220,0)');
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.fillRect(px - 50, py - 50, 100, 90); ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#e9d9ff'; ctx.fillRect(px - 3, py - 10 - Math.round(pulso * 3), 6, 6);
  if (r.prog > 0) { ctx.fillStyle = '#000'; ctx.fillRect(px - 22, py - 44, 44, 6); ctx.fillStyle = '#c9a8ff'; ctx.fillRect(px - 21, py - 43, 42 * Math.min(1, r.prog / 3), 4); }
}

function drawFarol(ctx, p, cam, tempo) {
  const px = Math.round(p.x * TS - cam.x), py = Math.round(p.y * TS - cam.y);
  if (px < -100 || py < -200 || px > cam.vw + 100 || py > cam.vh + 100) return;
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(px, py + 6, 34, 9, 0, 0, 7); ctx.fill();
  const tijolo = (x, y, w, h, c) => { ctx.fillStyle = '#23232b'; ctx.fillRect(px + x - 1, py + y - 1, w + 2, h + 2); ctx.fillStyle = c; ctx.fillRect(px + x, py + y, w, h); };
  tijolo(-18, -110, 36, 112, '#b8b4a6'); for (let i = 0; i < 6; i++) tijolo(-18, -104 + i * 20, 36, 8, i % 2 ? '#9a2a2a' : '#d8d4c4');
  tijolo(-24, -124, 48, 14, '#4a4a56'); tijolo(-14, -144, 28, 20, '#ffe9a0');
  const luz = 0.6 + 0.4 * Math.sin(tempo * 2.2); ctx.globalCompositeOperation = 'lighter';
  const gr = ctx.createRadialGradient(px, py - 134, 4, px, py - 134, 90); gr.addColorStop(0, `rgba(255,220,120,${(0.7 * luz).toFixed(2)})`); gr.addColorStop(1, 'rgba(255,200,80,0)'); ctx.fillStyle = gr; ctx.fillRect(px - 100, py - 230, 200, 200); ctx.globalCompositeOperation = 'source-over';
  tijolo(-34, -2, 68, 10, '#6a5a44');
}

function drawMagia(ctx, g, cam, tempo) {
  const m = g.magia, k = g.king; const px = k.x * TS - cam.x, py = k.y * TS - cam.y;
  if (m.barreira > 0) { ctx.strokeStyle = `rgba(150,210,255,${(0.5 + 0.3 * Math.sin(tempo * 12)).toFixed(2)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, py - 4, 24 + Math.sin(tempo * 8) * 2, 0, 7); ctx.stroke(); }
  if (m.lamina > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,120,30,.28)'; ctx.beginPath(); ctx.arc(px, py - 4, 20 + Math.sin(tempo * 10) * 2, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
  for (const r of m.raios) {
    const x = r.x * TS - cam.x, y = r.y * TS - cam.y; ctx.strokeStyle = '#f2eaff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 6, y - 240);
    for (let i = 1; i <= 6; i++) ctx.lineTo(x + ((i * 37 + r.x * 13) % 14) - 7, y - 240 + i * 40); ctx.stroke();
    ctx.fillStyle = `rgba(210,190,255,${(0.6 - r.t).toFixed(2)})`; ctx.beginPath(); ctx.arc(x, y, 22, 0, 7); ctx.fill();
  }
}

// v4: o forte de madeira vira castelo conforme a história anda (g.castelo de 1 a 5)
function torre(ctx, x, y, w, h, pedra, telhado) {
  ctx.fillStyle = pedra; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(0,0,0,.18)'; for (let j = 4; j < h; j += 7) ctx.fillRect(x, y + j, w, 1);
  ctx.fillStyle = pedra; for (let i = 0; i < w; i += 6) ctx.fillRect(x + i, y - 4, 4, 4);                 // ameias
  ctx.fillStyle = '#1a1410'; ctx.fillRect(x + w / 2 - 2, y + h * 0.35, 4, 6);                           // seteira
  if (telhado) { ctx.fillStyle = telhado; ctx.beginPath(); ctx.moveTo(x - 3, y - 4); ctx.lineTo(x + w / 2, y - 4 - w * 0.9); ctx.lineTo(x + w + 3, y - 4); ctx.fill(); }
}
function bandeira(ctx, x, y, cor, tempo) {
  ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 20); ctx.stroke();
  const o = Math.sin(tempo * 4 + x) * 2; ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.lineTo(x + 13, y - 17 + o); ctx.lineTo(x, y - 12); ctx.fill();
}
function drawCastelo(ctx, b, cam, tempo, n) {
  if (n < 2) return;
  const px = Math.round(b.x * TS - cam.x), py = Math.round(b.y * TS - cam.y), w = 3 * TS, h = 3 * TS, P = '#8d8a84', P2 = '#a8a49c';
  ctx.save();
  ctx.fillStyle = P; ctx.fillRect(px - 4, py + h - 12, w + 8, 14); ctx.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < w + 8; i += 9) ctx.fillRect(px - 4 + i, py + h - 12, 1, 14);   // base de pedra
  if (n >= 3) { torre(ctx, px - 14, py + h - 58, 18, 56, P2, null); torre(ctx, px + w - 4, py + h - 58, 18, 56, P2, null); }
  if (n >= 4) torre(ctx, px + w / 2 - 13, py - 44, 26, 64, P2, '#7a2a20');                                // torre de menagem
  if (n >= 5) { ctx.fillStyle = '#d9b866'; ctx.beginPath(); ctx.arc(px + w / 2, py - 66, 4, 0, 7); ctx.fill(); }
  bandeira(ctx, px - 6, py + h - 60, '#c33', tempo);
  if (n >= 3) bandeira(ctx, px + w + 6, py + h - 60, '#c33', tempo);
  if (n >= 4) bandeira(ctx, px + w / 2, py - 70, n >= 5 ? '#d9b866' : '#2a4aa8', tempo);
  ctx.restore();
}
function drawBuilding(ctx, b, c, cam, tempo) {
  const spr = preds[b.tipo]; const w = c.w * TS, h = c.h * TS;
  const px = Math.round(b.x * TS - cam.x), py = Math.round(b.y * TS - cam.y);
  let s = spr.s; if (Array.isArray(s)) s = s[Math.floor(tempo * 6) % 2];
  const dh = s.height * ESCALA, dw = s.width * ESCALA;
  ctx.drawImage(s, px, py + h - dh + (b.tipo === 'fogueira' ? 4 : 0) , dw, dh);
  if (b.hp < b.hpMax) { // barra de vida de construção ferida
    ctx.fillStyle = '#000'; ctx.fillRect(px + 2, py + h + 2, w - 4, 5);
    ctx.fillStyle = b.hp / b.hpMax > 0.5 ? '#6fc34f' : b.hp / b.hpMax > 0.25 ? '#d9b030' : '#c33';
    ctx.fillRect(px + 3, py + h + 3, (w - 6) * Math.max(0, b.hp / b.hpMax), 3);
  }
}

function drawGhost(ctx, g, cam) {
  const c = g.colocando; if (!c) return;
  const cat = CATALOGO[c.tipo]; const px = Math.round(c.x * TS - cam.x), py = Math.round(c.y * TS - cam.y);
  if (c.modo === 'demolir') { if (c.alvo) { const a = c.alvo, ac = CATALOGO[a.tipo]; ctx.strokeStyle = '#ff4a3a'; ctx.lineWidth = 3; ctx.strokeRect(a.x * TS - cam.x, a.y * TS - cam.y, ac.w * TS, ac.h * TS); } return; }
  ctx.globalAlpha = 0.6;
  const s = preds[c.tipo].s; const sp = Array.isArray(s) ? s[0] : s; const dh = sp.height * ESCALA, dw = sp.width * ESCALA;
  ctx.drawImage(sp, px, py + cat.h * TS - dh, dw, dh);
  ctx.globalAlpha = 1;
  ctx.fillStyle = c.ok ? 'rgba(80,220,100,.35)' : 'rgba(240,60,50,.4)'; ctx.fillRect(px, py, cat.w * TS, cat.h * TS);
  ctx.strokeStyle = c.ok ? '#7dff8f' : '#ff6a5a'; ctx.lineWidth = 2; ctx.strokeRect(px + 1, py + 1, cat.w * TS - 2, cat.h * TS - 2);
}

function drawChuva(ctx, g, vw, vh, tempo) {
  ctx.fillStyle = 'rgba(20,30,50,0.22)'; ctx.fillRect(0, 0, vw, vh);
  ctx.strokeStyle = 'rgba(190,210,235,0.55)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let i = 0; i < 110; i++) { const x = ((i * 97.3 + tempo * 140) % (vw + 40)) - 20, y = ((i * 61.7 + tempo * 520) % (vh + 40)) - 20; ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 11); }
  ctx.stroke();
}
function drawTele(ctx, e, cam) {
  const t = e.tele, px = t.x * TS - cam.x, py = t.y * TS - cam.y, p = 1 - t.t / t.total, r = t.r * TS;
  ctx.save(); ctx.fillStyle = `rgba(255,40,30,${0.10 + 0.18 * p})`; ctx.strokeStyle = 'rgba(255,90,60,.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(px, py + 4, r, r * 0.7, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,60,40,.38)'; ctx.beginPath(); ctx.ellipse(px, py + 4, r * p, r * 0.7 * p, 0, 0, 7); ctx.fill(); ctx.restore();
}
function drawMasmorra(ctx, l, cam, tempo, feita, ativa) {
  const px = l.x * TS - cam.x, py = l.y * TS - cam.y; if (px < -60 || py < -60 || px > cam.vw + 60 || py > cam.vh + 60) return;
  ctx.save();
  if (l.abismo) {                                                     // v4.1: fenda da Névoa, gira devagar
    ctx.fillStyle = '#16121c'; ctx.beginPath(); ctx.ellipse(px, py, 30, 16, 0, 0, 7); ctx.fill();
    for (let i = 0; i < 3; i++) { const a = tempo * (0.6 + i * 0.3); ctx.strokeStyle = `rgba(190,170,230,${0.5 - i * 0.13})`; ctx.lineWidth = 3 - i * 0.8; ctx.beginPath(); ctx.ellipse(px, py, 26 - i * 7, 13 - i * 3.5, 0, a, a + 4.2); ctx.stroke(); }
    const p = 0.5 + 0.5 * Math.sin(tempo * 2); ctx.fillStyle = `rgba(200,190,240,${0.15 + 0.2 * p})`; ctx.beginPath(); ctx.ellipse(px, py - 10, 34, 20, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#e0d8ff'; ctx.font = 'bold 12px serif'; ctx.textAlign = 'center'; ctx.fillText('ABISMO', px, py - 22);
    if (ativa) { ctx.strokeStyle = 'rgba(190,170,255,.6)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.ellipse(px, py, 22 * TS, 22 * TS * 0.7, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    ctx.restore(); return;
  }
  ctx.fillStyle = '#4a4540'; ctx.fillRect(px - 26, py - 30, 52, 34);                     // bloco de pedra
  ctx.fillStyle = '#5d5750'; for (let i = 0; i < 4; i++) ctx.fillRect(px - 26 + i * 13, py - 30, 12, 8);
  ctx.fillStyle = '#0b0807'; ctx.beginPath(); ctx.moveTo(px - 14, py + 4); ctx.lineTo(px - 14, py - 14); ctx.arc(px, py - 14, 14, Math.PI, 0); ctx.lineTo(px + 14, py + 4); ctx.fill();   // boca escura
  if (!feita) { const p = 0.5 + 0.5 * Math.sin(tempo * 3); ctx.fillStyle = `rgba(255,70,40,${0.35 + 0.4 * p})`; ctx.beginPath(); ctx.arc(px - 5, py - 12, 2.2, 0, 7); ctx.arc(px + 5, py - 12, 2.2, 0, 7); ctx.fill(); }   // olhos no escuro
  ctx.fillStyle = '#d8d0c0'; ctx.font = '13px serif'; ctx.textAlign = 'center'; ctx.fillText(feita ? '✓' : '☠', px, py - 34);
  if (ativa) { ctx.strokeStyle = 'rgba(255,80,50,.7)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.ellipse(px, py, 22 * TS / 1, 22 * TS * 0.7, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
  ctx.restore();
}
// v4.1: o companheiro (cão marrom ou loba branca), desenhado de lado, virado para onde anda
function drawPet(ctx, p, cam, tempo) {
  const px = Math.round(p.x * TS - cam.x), py = Math.round(p.y * TS - cam.y); if (px < -40 || py < -40 || px > cam.vw + 40 || py > cam.vh + 40) return;
  const branco = p.id === 'neve', c1 = branco ? '#e9eef2' : '#8a5a32', c2 = branco ? '#b8c4cc' : '#5e3c20', dir = Math.cos(p.face || 0) < 0 ? -1 : 1;
  const pata = p.anda ? Math.sin(tempo * 14) * 2.5 : 0;
  ctx.save(); ctx.translate(px, py); ctx.scale(dir, 1);
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, 7, 11, 3.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = c2; ctx.fillRect(-8, 0, 3, 7 + pata); ctx.fillRect(5, 0, 3, 7 - pata); ctx.fillRect(-4, 0, 3, 7 - pata); ctx.fillRect(2, 0, 3, 7 + pata);   // patas
  ctx.fillStyle = c1; ctx.beginPath(); ctx.ellipse(0, -2, 10, 5.5, 0, 0, 7); ctx.fill();                 // corpo
  ctx.beginPath(); ctx.ellipse(10, -7, 5, 4.5, 0, 0, 7); ctx.fill();                                    // cabeça
  ctx.fillRect(13, -7, 5, 3.5);                                                                          // focinho
  ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(7, -10); ctx.lineTo(9, -15); ctx.lineTo(11, -10); ctx.fill();   // orelha
  ctx.strokeStyle = c1; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-9, -4); ctx.lineTo(-14, -9 + Math.sin(tempo * 9) * 2); ctx.stroke();   // rabo abanando
  ctx.fillStyle = '#111'; ctx.fillRect(11, -9, 1.6, 1.6); ctx.fillRect(17, -7, 1.8, 1.6);              // olho e nariz
  if (!branco) { ctx.fillStyle = '#c0392b'; ctx.fillRect(5, -6, 3, 2.5); }                               // coleira vermelha do Brasa
  ctx.restore();
  if (p.hp < p.hpMax) { const w = 22; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(px - w / 2, py - 20, w, 3); ctx.fillStyle = '#7cd16a'; ctx.fillRect(px - w / 2, py - 20, w * Math.max(0, p.hp / p.hpMax), 3); }
}
const COR_PERIGO = { vermelho: ['255,40,30', '255,90,60'], cinza: ['150,150,175', '205,205,225'], agua: ['40,140,255', '120,200,255'] };
function drawPerigo(ctx, p, cam) {
  const px = p.x * TS - cam.x, py = p.y * TS - cam.y, q = 1 - p.t / p.total, r = p.r * TS, [c1, c2] = COR_PERIGO[p.cor] || COR_PERIGO.vermelho;
  ctx.save(); ctx.fillStyle = `rgba(${c1},${0.10 + 0.2 * q})`; ctx.strokeStyle = `rgba(${c2},.9)`; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(px, py + 4, r, r * 0.7, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = `rgba(${c1},.4)`; ctx.beginPath(); ctx.ellipse(px, py + 4, r * q, r * 0.7 * q, 0, 0, 7); ctx.fill(); ctx.restore();
}
function drawArco(ctx, k, px, py) {
  const q = 1 - k.atkT / 0.32; if (q < 0.1 || q > 0.95) return;
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) { ctx.strokeStyle = `rgba(255,255,255,${0.75 - i * 0.22})`; ctx.lineWidth = 5 - i * 1.6; ctx.beginPath(); ctx.arc(px, py - 4, 24 + i * 3, k.face - 1.2 + q * 1.6, k.face - 0.2 + q * 1.6 + 0.4); ctx.stroke(); }
  ctx.restore();
}
function drawKing(ctx, g, cam) {
  const k = g.king;
  const px = Math.round(k.x * TS - cam.x), py = Math.round(k.y * TS - cam.y);
  if (ultX !== null) passo += Math.hypot(k.x - ultX, k.y - ultY) * 1.6;
  ultX = k.x; ultY = k.y;
  const fr = (passo % 1) < 0.25 ? 0 : (passo % 1) < 0.5 ? 1 : (passo % 1) < 0.75 ? 0 : 2;
  const c = Math.cos(k.face), s = Math.sin(k.face);
  const vista = s > 0.72 ? 'baixo' : s < -0.72 ? 'cima' : 'lado';
  const espelha = vista === 'lado' && c < 0;
  const spr = rei[vista][k.dodgeT > 0 ? 1 : fr];
  // sombra
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(px, py + 12, 10, 4, 0, 0, 7); ctx.fill();
  const montado = g.cavalo && g.cavalo.montado;
  if (montado) {
    const dir = c < 0 ? -1 : 1; const gal = Math.sin(passo * 9) * 2;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(px, py + 14, 17, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#6b4a2a'; ctx.fillRect(px - 15, py + 1 + gal * 0.3, 30, 11);          // corpo
    ctx.fillStyle = '#7d5a34'; ctx.fillRect(px - 15, py + 1 + gal * 0.3, 30, 3);
    ctx.fillStyle = '#4a321c'; ctx.fillRect(px + dir * 11 - 2, py - 7 + gal * 0.3, 7, 10);  // pescoço
    ctx.fillRect(px + dir * 15 - (dir < 0 ? 4 : 0), py - 8 + gal * 0.3, 8, 5);              // cabeça
    ctx.fillStyle = '#2a1a0e'; ctx.fillRect(px - dir * 15 - (dir < 0 ? 2 : 0), py + 2, 3, 8); // cauda
    ctx.fillStyle = '#4a321c'; ctx.fillRect(px - 12, py + 12, 3, 6 - gal * 0.5); ctx.fillRect(px - 5, py + 12, 3, 6 + gal * 0.5); ctx.fillRect(px + 4, py + 12, 3, 6 - gal * 0.5); ctx.fillRect(px + 11, py + 12, 3, 6 + gal * 0.5);
  }
  // espada atrás do rei quando olha para cima
  if (vista === 'cima') espada(ctx, g, px, py);
  if (k.dodgeT > 0) { for (let i = 3; i >= 1; i--) { ctx.save(); ctx.globalAlpha = 0.2; ctx.translate(px - c * i * 11, py - s * i * 11 - (montado ? 13 : 6)); if (espelha) ctx.scale(-1, 1); ctx.drawImage(spr, -12, -14, 12 * ESCALA, 17 * ESCALA); ctx.restore(); } }
  ctx.save(); ctx.translate(px, py - (montado ? 13 : 6));
  if (k.dodgeT > 0) ctx.globalAlpha = 0.65;
  const bob = fr === 0 ? 0 : -1;
  if (espelha) { ctx.scale(-1, 1); }
  ctx.drawImage(spr, -12, -14 + bob * ESCALA, 12 * ESCALA, 17 * ESCALA);
  ctx.restore();
  if (vista !== 'cima') espada(ctx, g, px, py);
  if (k.atkT > 0) drawArco(ctx, k, px, py);
}

const ICONE_ORDEM = { seguir: '', madeira: '🪓', pedra: '⛏️', palicada: '🧱', consertar: '🔧', guardar: '🛡️' };
function drawEtiqueta(ctx, e, cam) {
  const px = Math.round(e.x * TS - cam.x), py = Math.round(e.y * TS - cam.y); if (px < -40 || py < -40 || px > cam.vw + 40 || py > cam.vh + 40) return;
  ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.fillStyle = '#ffe9a0';
  const t = (ICONE_ORDEM[e.ordem] ? ICONE_ORDEM[e.ordem] + ' ' : '') + e.nome; ctx.strokeText(t, px, py - 30); ctx.fillText(t, px, py - 30);
}
function drawBoi(ctx, a, cam, tempo) {
  const px = Math.round(a.x * TS - cam.x), py = Math.round(a.y * TS - cam.y); if (px < -40 || py < -40 || px > cam.vw + 40 || py > cam.vh + 40) return;
  const dir = Math.cos(a.face) < 0 ? -1 : 1, an = a.anda > 0 ? Math.sin(tempo * 9 + a.id) : 0;
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(px, py + 9, 14, 4, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(px, py - 3 + Math.abs(an) * -1); ctx.scale(dir, 1);
  ctx.fillStyle = '#4a2a14'; ctx.fillRect(-9, 3, 3, 6 + an); ctx.fillRect(-3, 3, 3, 6 - an); ctx.fillRect(4, 3, 3, 6 + an); ctx.fillRect(9, 3, 3, 6 - an);
  ctx.fillStyle = '#7a4a2a'; ctx.fillRect(-11, -8, 22, 12); ctx.fillStyle = '#5a3419'; ctx.fillRect(-11, 0, 22, 4);
  ctx.fillStyle = '#8a5530'; ctx.fillRect(9, -10, 9, 9); ctx.fillStyle = '#e8dcc0'; ctx.fillRect(16, -13, 3, 3); ctx.fillRect(10, -13, 3, 3);
  ctx.fillStyle = '#c9a07a'; ctx.fillRect(15, -4, 4, 3); ctx.fillStyle = '#000'; ctx.fillRect(14, -8, 2, 2);
  ctx.fillStyle = '#4a2a14'; ctx.fillRect(-13, -6, 2, 7);
  ctx.fillStyle = '#b08a4a'; ctx.fillRect(-7, -12, 13, 5); ctx.fillStyle = '#6a4a22'; ctx.fillRect(-1, -12, 2, 12);
  ctx.restore();
}
function drawSoldado(ctx, s, cam, tempo) {
  const px = Math.round(s.x * TS - cam.x), py = Math.round(s.y * TS - cam.y);
  if (px < -40 || py < -40 || px > cam.vw + 40 || py > cam.vh + 40) return;
  const c = Math.cos(s.face), sn = Math.sin(s.face);
  const vista = sn > 0.72 ? 'baixo' : sn < -0.72 ? 'cima' : 'lado';
  const espelha = vista === 'lado' && c < 0;
  const fr = s.trabalhando ? (Math.floor(tempo * 3 + s.id) % 2 ? 1 : 0) : s.anda > 0 ? ((Math.floor(tempo * 7 + s.id) % 4) === 1 ? 1 : (Math.floor(tempo * 7 + s.id) % 4) === 3 ? 2 : 0) : 0;
  const set = soldados[s.tipo]; const spr = (s.flash > 0 ? set.flash[vista] : set[vista])[fr];
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(px, py + 12, 9, 3.5, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(px, py - 6 + (s.wind > 0 ? -2 : 0));
  if (espelha) ctx.scale(-1, 1);
  ctx.drawImage(spr, -12, -14 + (fr === 0 ? 0 : -2), 12 * ESCALA, 17 * ESCALA);
  ctx.restore();
  // pontinhos de nível e barra de vida quando ferido
  for (let i = 0; i < s.nivel - 1; i++) { ctx.fillStyle = '#ffd24a'; ctx.fillRect(px - 8 + i * 4, py - 26, 3, 3); }
  if (s.hp < s.hpMax) { ctx.fillStyle = '#000'; ctx.fillRect(px - 12, py - 22, 24, 4); ctx.fillStyle = '#4ac36a'; ctx.fillRect(px - 11, py - 21, 22 * Math.max(0, s.hp / s.hpMax), 2); }
}

function drawMob(ctx, e, cam, tempo) {
  const px = Math.round(e.x * TS - cam.x), py = Math.round(e.y * TS - cam.y);
  if (px < -40 || py < -40 || px > cam.vw + 40 || py > cam.vh + 40) return;
  const s = mobs[e.tipo] || mobs.soldado, tp = TIPOS[e.tipo];
  const esc = tp.escala || 1; const w = s.w * ESCALA * esc, h = s.h * ESCALA * esc;
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(px, py + 6, w * 0.4, 4, 0, 0, 7); ctx.fill();
  const espelha = Math.cos(e.face) < 0;
  const bob = e.wind > 0 ? 0 : Math.abs(Math.sin(tempo * 9 + e.id)) * -2;
  ctx.save(); ctx.translate(px, py + 4 + bob);
  if (espelha) ctx.scale(-1, 1);
  if (e.wind > 0) ctx.translate(Math.sin(tempo * 60) * 1.2, 0); // treme antes de golpear
  if (e.branco && !(e.flash > 0)) ctx.filter = 'grayscale(1) brightness(2.2)';   // o Lobo Branco
  ctx.drawImage(e.flash > 0 ? s.f : s.n, -w / 2, -h, w, h); ctx.filter = 'none';
  ctx.restore();
  if (e.wind > 0) { ctx.fillStyle = '#ff3b2f'; ctx.fillRect(px - 2, py - h - 14, 4, 9); ctx.fillRect(px - 2, py - h - 3, 4, 3); } // "!"
  const hpm = e.hpMax || tp.hp;
  if (e.hp < hpm) { // barra de vida só depois de ferido
    ctx.fillStyle = '#000'; ctx.fillRect(px - 14, py - h - 6 + 14, 28, 5);
    ctx.fillStyle = '#c33'; ctx.fillRect(px - 13, py - h - 5 + 14, 26 * Math.max(0, e.hp / hpm), 3);
  }
}

function drawFx(ctx, g, cam) {
  ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
  for (const f of g.fx) {
    const px = f.x * TS - cam.x, py = f.y * TS - cam.y - f.t * 38;
    ctx.globalAlpha = Math.max(0, 1 - f.t / 0.9);
    ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText(f.txt, px, py);
    ctx.fillStyle = f.cor; ctx.fillText(f.txt, px, py);
  }
  ctx.globalAlpha = 1;
}

function espada(ctx, g, px, py) {
  const k = g.king;
  const a = k.face + (k.atkT > 0 ? (0.3 - k.atkT) / 0.3 * 2.6 - 1.3 : 0.6);
  const ox = px + Math.cos(a) * 9, oy = py - 4 + Math.sin(a) * 9;
  for (let i = 0; i < 13; i += 2) {
    const sx = Math.round(ox + Math.cos(a) * i), sy = Math.round(oy + Math.sin(a) * i);
    ctx.fillStyle = i === 0 ? '#9a6e12' : i === 2 ? '#f5c935' : (i % 4 ? '#e6eaf0' : '#b8c0cc');
    ctx.fillRect(sx - 1, sy - 1, i === 2 ? 4 : 3, i === 2 ? 4 : 3);
  }
  if (k.atkT > 0) { // rastro do golpe
    const prog = (0.3 - k.atkT) / 0.3;
    for (let q = 0; q < 8; q++) {
      const b = k.face - 1.3 + prog * 2.6 * (q / 8);
      ctx.fillStyle = `rgba(255,255,255,${0.1 + q * 0.07})`;
      ctx.fillRect(Math.round(px + Math.cos(b) * 24) - 1, Math.round(py - 4 + Math.sin(b) * 24) - 1, 3, 3);
    }
  }
}

// Mapa completo (uma imagem 1 pixel por tile) para a aba Mapa.
export function renderMinimap(g) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const cx = c.getContext('2d'); const img = cx.createImageData(W, H);
  const rgb = COR_MINI.map((h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; });
  for (let i = 0; i < W * H; i++) { const [r, gg, b] = rgb[g.world.tiles[i]]; img.data[i * 4] = r; img.data[i * 4 + 1] = gg; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255; }
  cx.putImageData(img, 0, 0);
  return c;
}

function seta(ctx, g, cam, vw, vh, ao, cor, corTxt) {
  const cx = vw / 2, cy = vh / 2, sx = ao.x * TS - cam.x, sy = ao.y * TS - cam.y, t = performance.now() / 1000;
  if (sx > 20 && sx < vw - 20 && sy > 20 && sy < vh - 20) {
    const by = sy - 38 + Math.sin(t * 4) * 5; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.fillStyle = cor; ctx.strokeText('▼', sx, by); ctx.fillText('▼', sx, by);
    return;
  }
  const a = Math.atan2(sy - cy, sx - cx); const r = Math.min((vw / 2 - 34) / Math.abs(Math.cos(a) || 1e-6), (vh / 2 - 34) / Math.abs(Math.sin(a) || 1e-6));
  const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r, pulso = 1 + Math.sin(t * 5) * 0.12;
  ctx.save(); ctx.translate(px, py); ctx.rotate(a); ctx.scale(pulso, pulso); ctx.fillStyle = cor; ctx.strokeStyle = '#2a2000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-9, -11); ctx.lineTo(-4, 0); ctx.lineTo(-9, 11); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  const dist = Math.round(Math.hypot(ao.x - g.king.x, ao.y - g.king.y)); ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.fillStyle = corTxt;
  const tx = px - Math.cos(a) * 26, ty = py - Math.sin(a) * 26 + 3; ctx.strokeText(dist + ' passos', tx, ty); ctx.fillText(dist + ' passos', tx, ty);
}
function drawAlertas(ctx, g, cam, vw, vh) { // setas vermelhas nas bordas apontando tropas do Barão fora da tela
  const cx = vw / 2, cy = vh / 2; let n = 0;
  if (g.alvoCamp) seta(ctx, g, cam, vw, vh, g.alvoCamp, '#ffd24a', '#ffe9a0');       // v4: seta dourada para o objetivo da história
  if (g.sur && g.sur.alvo) seta(ctx, g, cam, vw, vh, g.sur.alvo, '#f4f4ff', '#ffffff'); // seta branca: estrela caída
  for (const e of g.ents) {
    if (!e.partida || e.hp <= 0 || e.fuga || n > 5) continue;
    const sx = e.x * TS - cam.x, sy = e.y * TS - cam.y;
    if (sx > 10 && sx < vw - 10 && sy > 10 && sy < vh - 10) continue;
    const a = Math.atan2(sy - cy, sx - cx); const r = Math.min((vw / 2 - 26) / Math.abs(Math.cos(a) || 1e-6), (vh / 2 - 26) / Math.abs(Math.sin(a) || 1e-6));
    const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
    ctx.save(); ctx.translate(px, py); ctx.rotate(a); ctx.fillStyle = 'rgba(220,40,40,.85)'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill(); ctx.restore(); n++;
  }
}
