// Estado e regras do jogo (sem nada de tela: dá para rodar no Node).
import { generateWorld, REGIOES, walkable, speedAt } from './world.js';
import { mulberry32 } from './rng.js';

export const DIA_SEG = 240;              // 1 dia de jogo = 240 s reais (a 1x)
export const DIAS_ESTACAO = 15;
export const ESTACOES = ['Primavera', 'Verão', 'Outono', 'Inverno'];
export const SAVE_KEY = 'ultima-marca-save-v2';

// Inimigos. Números "de verdade" serão balanceados na etapa 9.
export const TIPOS = {
  bandido: { nome: 'Bandido', hp: 30, dano: 8, vel: 2.4, alcance: 1.05, aggro: 7, wind: 0.5, cd: 1.2, xp: 10, r: 0.34 },
  lobo: { nome: 'Lobo', hp: 16, dano: 6, vel: 4.0, alcance: 0.95, aggro: 9, wind: 0.3, cd: 0.9, xp: 6, r: 0.3 },
};

export const xpParaNivel = (n) => 20 + n * 20;     // xp necessária do nível n para o n+1

function achaChao(world, x, y) {
  for (let r = 0; r < 12; r++) for (let a = 0; a < 16; a++) {
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (walkable(world, px, py)) return [px, py];
  }
  return [x, y];
}

function spawnInicial(world, seed) {
  const rnd = mulberry32(seed + 5);
  const R = (id) => REGIOES.find((r) => r.id === id);
  const m = R('marca'), f = R('floresta_corvina'), v = R('vale_dourado');
  const ents = []; let id = 1;
  const grupo = (cx, cy, tipo, n) => {
    for (let i = 0; i < n; i++) {
      const [x, y] = achaChao(world, cx + (rnd() - 0.5) * 4, cy + (rnd() - 0.5) * 4);
      ents.push({ id: id++, tipo, x, y, hp: TIPOS[tipo].hp, kb: 0, kx: 0, ky: 0, wind: 0, cd: 0, flash: 0, face: 0 });
    }
  };
  grupo(m.x + (f.x - m.x) * 0.5, m.y + (f.y - m.y) * 0.5, 'bandido', 3);
  grupo(m.x + (v.x - m.x) * 0.4, m.y + (v.y - m.y) * 0.4 - 6, 'lobo', 2);
  return { ents, nextId: id };
}

export function newGame(seed = 1337) {
  const world = generateWorld(seed);
  const m = REGIOES[0];
  const sp = spawnInicial(world, seed);
  return {
    seed, world, t: DIA_SEG * 0.25,       // começa às 06:00 do dia 1
    king: { x: m.x + 2.5, y: m.y + 2.5, vx: 0, vy: 0, face: 1, hp: 100, hpMax: 100, stam: 100, stamMax: 100, atkT: 0, atkHit: true, dodgeT: 0, dodgeCd: 0, hurtT: 0, regenT: 0, nivel: 1, xp: 0, dano: 12 },
    ents: sp.ents, nextId: sp.nextId, fx: [], msgs: [], mortes: 0,
  };
}

export const dayOf = (g) => Math.floor(g.t / DIA_SEG) + 1;
export const hourOf = (g) => ((g.t % DIA_SEG) / DIA_SEG) * 24;
export const seasonOf = (g) => ESTACOES[Math.floor((dayOf(g) - 1) / DIAS_ESTACAO) % 4];
export const fmtHora = (g) => { const h = hourOf(g); return String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0'); };
// 0 = dia pleno, 1 = noite profunda
export function noite(g) {
  const h = hourOf(g);
  if (h >= 8 && h <= 17) return 0;
  if (h > 17 && h < 21) return (h - 17) / 4;
  if (h >= 21 || h <= 4) return 1;
  return 1 - (h - 4) / 4;
}

function mover(world, o, dx, dy, raio) {
  const ok = (x, y) => walkable(world, x - raio, y - raio) && walkable(world, x + raio, y - raio) && walkable(world, x - raio, y + raio) && walkable(world, x + raio, y + raio);
  if (ok(o.x + dx, o.y)) o.x += dx;
  if (ok(o.x, o.y + dy)) o.y += dy;
}

const fx = (g, x, y, txt, cor) => { g.fx.push({ x, y, txt, cor, t: 0 }); if (g.fx.length > 40) g.fx.shift(); };
const msg = (g, texto) => { g.msgs.push(texto); if (g.msgs.length > 10) g.msgs.shift(); };

function ganhaXp(g, xp) {
  const k = g.king; k.xp += xp;
  while (k.xp >= xpParaNivel(k.nivel)) {
    k.xp -= xpParaNivel(k.nivel); k.nivel++;
    k.hpMax += 10; k.hp = Math.min(k.hpMax, k.hp + 20); k.dano += 2; k.stamMax += 5;
    msg(g, `Você subiu para o nível ${k.nivel}! Mais vida, força e fôlego.`);
    fx(g, k.x, k.y - 1, 'NÍVEL ' + k.nivel, '#ffe27a');
  }
}

export function ferirRei(g, dano, de) {
  const k = g.king;
  if (k.dodgeT > 0 || k.hurtT > 0 || k.hp <= 0) return false;
  k.hp -= dano; k.hurtT = 0.45;
  fx(g, k.x, k.y - 0.8, '-' + Math.round(dano), '#ff5a4a');
  if (de) { const a = Math.atan2(k.y - de.y, k.x - de.x); k.vx = Math.cos(a) * 5; k.vy = Math.sin(a) * 5; k.kbT = 0.12; }
  if (k.hp <= 0) morrer(g);
  return true;
}

// Morte do rei: castigo pesado, mas não é o fim (o fim é cair o castelo, nas próximas etapas).
export function morrer(g) {
  const k = g.king, m = REGIOES[0];
  g.mortes++;
  const dia = dayOf(g);
  g.t = dia * DIA_SEG + DIA_SEG * 0.25;          // acorda às 06:00 do dia seguinte
  k.x = m.x + 2.5; k.y = m.y + 2.5; k.hp = Math.ceil(k.hpMax * 0.4); k.stam = k.stamMax; k.hurtT = 0; k.dodgeT = 0; k.atkT = 0;
  k.xp = Math.floor(k.xp * 0.5);                  // perde metade da experiência do nível atual
  msg(g, 'Você caiu em combate. Acordou no refúgio no dia seguinte, ferido, e perdeu metade da experiência.');
  g.morreu = true;
}

function golpeDoRei(g) {
  const k = g.king;
  for (const e of g.ents) {
    if (e.hp <= 0) continue;
    const tp = TIPOS[e.tipo];
    const dx = e.x - k.x, dy = e.y - k.y, d = Math.hypot(dx, dy);
    if (d > 1.7 + tp.r) continue;
    const a = Math.atan2(dy, dx);
    let da = Math.abs(a - k.face); if (da > Math.PI) da = 2 * Math.PI - da;
    if (da > 1.15) continue;                     // fora do arco (~66° para cada lado)
    e.hp -= k.dano; e.flash = 0.12; e.kb = 0.14; e.kx = Math.cos(a) * 7; e.ky = Math.sin(a) * 7; e.wind = 0;
    fx(g, e.x, e.y - 0.8, String(k.dano), '#ffffff');
    if (e.hp <= 0) { fx(g, e.x, e.y - 1.1, `+${tp.xp} xp`, '#ffe27a'); ganhaXp(g, tp.xp); }
  }
  g.ents = g.ents.filter((e) => e.hp > 0);
}

function passoInimigo(g, e, dt) {
  const k = g.king, tp = TIPOS[e.tipo], w = g.world;
  e.flash = Math.max(0, e.flash - dt);
  if (e.kb > 0) { e.kb -= dt; mover(w, e, e.kx * dt, e.ky * dt, tp.r); return; }
  const dx = k.x - e.x, dy = k.y - e.y, d = Math.hypot(dx, dy) || 0.001;
  if (e.cd > 0) e.cd -= dt;
  if (e.wind > 0) {
    e.wind -= dt;
    if (e.wind <= 0) { // golpe
      if (d <= tp.alcance + 0.45) ferirRei(g, tp.dano, e);
      e.cd = tp.cd;
    }
    return;
  }
  if (k.hp <= 0 || d > tp.aggro * 1.6) return;
  if (d <= tp.aggro) {
    e.face = Math.atan2(dy, dx);
    if (d > tp.alcance) {
      let sx = dx / d * tp.vel * speedAt(w, e.x, e.y), sy = dy / d * tp.vel * speedAt(w, e.x, e.y);
      for (const o of g.ents) { // separação para não empilhar
        if (o === e) continue;
        const ox = e.x - o.x, oy = e.y - o.y, od = Math.hypot(ox, oy);
        if (od < 0.7 && od > 0.001) { sx += ox / od * 1.5; sy += oy / od * 1.5; }
      }
      mover(w, e, sx * dt, sy * dt, tp.r);
    } else if (e.cd <= 0) e.wind = tp.wind;
  }
}

// input: { mx, my (-1..1), atacar, esquivar }
export function step(g, input, dt) {
  g.t += dt;
  const k = g.king;
  g.morreu = false;
  k.atkT = Math.max(0, k.atkT - dt);
  k.dodgeT = Math.max(0, k.dodgeT - dt);
  k.dodgeCd = Math.max(0, k.dodgeCd - dt);
  k.hurtT = Math.max(0, k.hurtT - dt);
  k.regenT = Math.max(0, k.regenT - dt);
  if (k.kbT > 0) k.kbT -= dt;

  let mx = input.mx || 0, my = input.my || 0;
  const len = Math.hypot(mx, my);
  if (len > 1) { mx /= len; my /= len; }
  if (len > 0.05 && k.atkT <= 0.12) k.face = Math.atan2(my, mx);

  if (input.esquivar && k.dodgeCd <= 0 && k.stam >= 25 && !(k.kbT > 0)) {
    k.dodgeT = 0.25; k.dodgeCd = 0.6; k.stam -= 25; k.regenT = 0.8;
    const fa = len > 0.05 ? k.face : k.face;
    k.vx = Math.cos(fa) * 10; k.vy = Math.sin(fa) * 10;
  }
  if (input.atacar && k.atkT <= 0 && k.dodgeT <= 0 && k.stam >= 10) {
    k.atkT = 0.32; k.atkHit = false; k.stam -= 10; k.regenT = 0.7;
    // mira no inimigo mais próximo dentro do alcance (ajuda no celular)
    let alvo = null, md = 2.6;
    for (const e of g.ents) { const d = Math.hypot(e.x - k.x, e.y - k.y); if (d < md) { md = d; alvo = e; } }
    if (alvo) k.face = Math.atan2(alvo.y - k.y, alvo.x - k.x);
  }
  if (k.atkT > 0 && !k.atkHit && k.atkT <= 0.16) { k.atkHit = true; golpeDoRei(g); }

  if (k.hp > 0) {
    if (k.kbT > 0) mover(g.world, k, k.vx * dt, k.vy * dt, 0.32);
    else if (k.dodgeT > 0) mover(g.world, k, k.vx * dt, k.vy * dt, 0.32);
    else { const sp = 4.2 * speedAt(g.world, k.x, k.y) * (k.atkT > 0 ? 0.45 : 1); mover(g.world, k, mx * sp * dt, my * sp * dt, 0.32); }
  }
  if (k.regenT <= 0) k.stam = Math.min(k.stamMax, k.stam + 22 * dt);

  for (const e of g.ents) passoInimigo(g, e, dt);
  for (const f of g.fx) f.t += dt;
  if (g.fx.length) g.fx = g.fx.filter((f) => f.t < 0.9);
}

export function toSave(g) {
  return { v: 2, seed: g.seed, t: g.t, king: g.king, ents: g.ents, nextId: g.nextId, mortes: g.mortes };
}
export function fromSave(s) {
  const g = newGame(s.seed);
  g.t = s.t; Object.assign(g.king, s.king);
  if (Array.isArray(s.ents)) g.ents = s.ents;
  g.nextId = s.nextId || g.nextId; g.mortes = s.mortes || 0;
  return g;
}
