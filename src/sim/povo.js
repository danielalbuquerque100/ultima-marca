// Povo visível: cada camponês do reino aparece andando, trabalha nos prédios, foge de inimigos e pode morrer.
import * as R from './refugio.js';
import { walkable } from './world.js';

export const MAX_VISIVEL = 40;
let H = { fx() {}, msg() {} };
export function configurar(h) { H = h; }

function mover(world, o, dx, dy, raio) {
  const ok = (x, y) => walkable(world, x - raio, y - raio) && walkable(world, x + raio, y - raio) && walkable(world, x - raio, y + raio) && walkable(world, x + raio, y + raio);
  const x0 = o.x, y0 = o.y;
  if (ok(o.x + dx, o.y)) o.x += dx;
  if (ok(o.x, o.y + dy)) o.y += dy;
  return Math.hypot(o.x - x0, o.y - y0);
}

export function iniciarPovo(g) { g.aldeoes = []; g.povoT = 0; }

function novo(g) {
  const f = R.forte(g); if (!f) return null;
  const id = g.nextId++;
  for (let i = 0; i < 12; i++) {
    const x = f.x + 1.5 + (g.rnd() - 0.5) * 5, y = f.y + 3.6 + g.rnd() * 2;
    if (!walkable(g.world, x, y)) continue;
    const a = { id, tipo: id % 3 === 0 ? 'aldeoa' : 'aldeao', civil: true, x, y, hp: 18, hpMax: 18, nivel: 1, face: 1, flash: 0, anda: 0, wind: 0, kb: 0, kx: 0, ky: 0, slot: null, dest: null, idleT: 0 };
    g.aldeoes.push(a); return a;
  }
  return null;
}

// quem trabalha onde: os primeiros camponeses ocupam as vagas dos prédios produtores
function atribui(g) {
  const slots = [];
  for (const b of g.constr) {
    const c = R.CATALOGO[b.tipo]; if (!c || !c.trabalho || !(b.trab > 0)) continue;
    for (let i = 0; i < b.trab; i++) { const ang = i * 2.2 + 0.5; slots.push({ x: b.x + c.w / 2 + Math.cos(ang) * (c.w / 2 + 0.7), y: b.y + c.h / 2 + Math.sin(ang) * (c.h / 2 + 0.7), b }); }
  }
  [...g.aldeoes].sort((a, b) => a.id - b.id).forEach((a, i) => { a.slot = slots[i] || null; });
}

export function ferirAldeao(g, a, dano, de) {
  if (a.hp <= 0) return;
  a.hp -= dano; a.flash = 0.12;
  H.fx(g, a.x, a.y - 0.8, '-' + Math.round(dano), '#ff8a6a');
  if (de) { const ang = Math.atan2(a.y - de.y, a.x - de.x); a.kb = 0.1; a.kx = Math.cos(ang) * 4; a.ky = Math.sin(ang) * 4; }
  if (a.hp <= 0) { g.pop = Math.max(0, g.pop - 1); g.mortosPovo = (g.mortosPovo || 0) + 1; H.msg(g, 'Um aldeão foi morto! Proteja o povo: muros, torres e soldados.'); }
}

export function passoPovo(g, dt, noite) {
  g.povoT -= dt;
  if (g.povoT <= 0) {
    g.povoT = 1;
    const alvoN = Math.min(Math.floor(g.pop), MAX_VISIVEL);
    g.aldeoes = g.aldeoes.filter((a) => a.hp > 0);
    while (g.aldeoes.length < alvoN) if (!novo(g)) break;
    while (g.aldeoes.length > alvoN) g.aldeoes.pop();
    atribui(g);
  }
  const f = R.forte(g); if (!f || !g.aldeoes.length) return;
  const fx = f.x + 1.5, fy = f.y + 3.6, w = g.world;
  for (const a of g.aldeoes) {
    a.flash = Math.max(0, a.flash - dt);
    if (a.kb > 0) { a.kb -= dt; mover(w, a, a.kx * dt, a.ky * dt, 0.28); continue; }
    if (a.segue) {   // camponês acompanhando o rei: anda atrás dele e ajuda a carregar
      const k = g.king, ang = k.face + Math.PI, off = 2.2 + (a.id % 3) * 0.6, tx = k.x + Math.cos(ang) * off + (a.id % 2 ? 0.9 : -0.9), ty = k.y + Math.sin(ang) * off, dd = Math.hypot(tx - a.x, ty - a.y);
      a.trabalhando = false;
      if (dd > 40) { a.x = k.x; a.y = k.y + 1; } else if (dd > 0.7) { const base = Math.atan2(ty - a.y, tx - a.x), vl = Math.min(4.6, 1.6 + dd); let andou = 0; for (const off2 of [0, 0.8, -0.8, 1.5, -1.5]) { andou = mover(w, a, Math.cos(base + off2) * vl * dt, Math.sin(base + off2) * vl * dt, 0.28); if (andou > vl * dt * 0.35) break; } a.face = base; a.anda = andou > 0 ? (a.anda || 0) + dt : 0; } else a.anda = 0;
      continue;
    }
    let perigo = false;
    for (const e of g.ents) { if (e.hp > 0 && Math.abs(e.x - a.x) < 7 && Math.abs(e.y - a.y) < 7 && Math.hypot(e.x - a.x, e.y - a.y) < 7) { perigo = true; break; } }
    let dx, dy, vel = 1.9, parar = 0.2, trabalhando = false;
    if (perigo) { dx = fx - a.x; dy = fy - a.y; vel = 3.4; parar = 1.2; }
    else if (noite > 0.6) { dx = fx + ((a.id % 5) - 2) * 0.9 - a.x; dy = fy + 0.5 + (a.id % 3) * 0.6 - a.y; parar = 0.3; }
    else if (a.slot) { dx = a.slot.x - a.x; dy = a.slot.y - a.y; parar = 0.35; if (Math.hypot(dx, dy) <= parar + 0.2) { trabalhando = true; a.face = Math.atan2(a.slot.b.y + 1 - a.y, a.slot.b.x + 1 - a.x); } }
    else {
      a.idleT -= dt;
      if (!a.dest || a.idleT <= 0) { const casas = g.constr.filter((b) => b.tipo === 'casa'); const ref = casas.length && g.rnd() < 0.6 ? casas[Math.floor(g.rnd() * casas.length)] : { x: fx - 1.5, y: fy - 3 }; a.dest = { x: ref.x + 1 + (g.rnd() - 0.5) * 7, y: ref.y + 2.5 + (g.rnd() - 0.5) * 5 }; a.idleT = 4 + g.rnd() * 6; }
      dx = a.dest.x - a.x; dy = a.dest.y - a.y; vel = 1.3; parar = 0.4;
    }
    const d = Math.hypot(dx, dy);
    a.trabalhando = trabalhando;
    if (trabalhando) { a.anda = 0; a.trabalha = (a.trabalha || 0) + dt; continue; }
    if (d > parar) {
      const base = Math.atan2(dy, dx); let andou = 0;
      for (const off of [0, 0.8, -0.8, 1.5, -1.5, 2.3, -2.3]) { const ang = base + off; andou = mover(w, a, Math.cos(ang) * vel * dt, Math.sin(ang) * vel * dt, 0.28); if (andou > vel * dt * 0.35) break; }
      a.face = base; a.anda = andou > 0 ? (a.anda || 0) + dt : 0;
      if (andou < vel * dt * 0.2) a.idleT = 0;
    } else a.anda = 0;
  }
}
