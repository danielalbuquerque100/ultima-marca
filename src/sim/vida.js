// Mundo vivo e recompensas: baús de tesouro espalhados, viajantes que andam entre as vilas
// (dá para conversar ou assaltar, mas isso custa fama) e combos de abate.
import { walkable, W, H } from './world.js';
import { enfileira } from './missoes.js';

const NOMES = ['Tobias', 'Garrido', 'Mirela', 'Zeca', 'Dalva', 'Nestor', 'Perpétua', 'Jonas', 'Cecília', 'Abel', 'Marcos', 'Lídia'];
export const N_BAUS = 48;

function chao(world, x, y) {
  for (let r = 0; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const px = Math.floor(x + dx) + 0.5, py = Math.floor(y + dy) + 0.5;
    if (walkable(world, px, py) && walkable(world, px + 1, py) && walkable(world, px - 1, py) && walkable(world, px, py + 1) && walkable(world, px, py - 1)) return [px, py];
  }
  return null;
}

export function iniciarVida(g) {
  g.fama = 0; g.combo = { n: 0, t: 0, melhor: 0 }; g.baus = []; g.viajantes = [];
  const f = g.constr.find((b) => b.tipo === 'forte');
  let tent = 0;
  while (g.baus.length < N_BAUS && tent++ < 4000) {
    const p = chao(g.world, 6 + g.rnd() * (W - 12), 6 + g.rnd() * (H - 12)); if (!p) continue;
    if (f && Math.hypot(p[0] - f.x, p[1] - f.y) < 16) continue;
    if (g.baus.some((b) => Math.hypot(b.x - p[0], b.y - p[1]) < 14)) continue;
    const r = g.rnd(); const raridade = r < 0.68 ? 'comum' : r < 0.94 ? 'raro' : 'epico';
    g.baus.push({ id: g.baus.length, x: p[0], y: p[1], raridade, aberto: false, guarda: g.rnd() < (raridade === 'comum' ? 0.25 : 0.7), guardaNasceu: false });
  }
  // viajantes: andam de vila em vila
  const vilas = g.vilas.filter((v) => v.estado !== 'hostil');
  for (let i = 0; i < 9 && vilas.length > 1; i++) {
    const a = vilas[i % vilas.length], b = vilas[(i * 3 + 1) % vilas.length]; const merc = i % 3 === 0;
    g.viajantes.push({ id: 200000 + i, tipo: i % 2 ? 'aldeoa' : 'aldeao', civil: true, viajante: true, nome: NOMES[i % NOMES.length], papel: merc ? 'Mercador' : 'Viajante',
      x: a.x + 3, y: a.y + 3, hp: 24, hpMax: 24, nivel: 1, face: 0, flash: 0, anda: 0, dest: { x: b.x, y: b.y + 3 }, espera: 0, ouro: merc ? 30 + Math.floor(g.rnd() * 40) : 8 + Math.floor(g.rnd() * 14) });
  }
}

const LOOT = {
  comum: { ouro: [14, 38], xp: 20, nome: 'Baú' },
  raro: { ouro: [45, 95], ferro: 3, xp: 70, nome: 'Baú reforçado' },
  epico: { ouro: [140, 220], ferro: 6, pedra: 12, xp: 200, nome: 'BAÚ LENDÁRIO' },
};

export function passoVida(g, dt, hooks) {
  const k = g.king;
  if (g.combo.t > 0) { g.combo.t -= dt; if (g.combo.t <= 0) g.combo.n = 0; }
  for (const b of g.baus) {
    if (b.aberto) continue;
    const d = Math.hypot(b.x - k.x, b.y - k.y);
    if (b.guarda && !b.guardaNasceu && d < 17) {
      b.guardaNasceu = true; const n = b.raridade === 'epico' ? 4 : 2;
      for (let i = 0; i < n; i++) hooks.spawn(g, 'bandido', b.x + Math.cos(i * 2.2) * 2.5, b.y + Math.sin(i * 2.2) * 2.5, { selv: true, ancora: { x: b.x, y: b.y }, escala: hooks.escala(g) });
      hooks.msg(g, 'Bandidos guardam um baú de tesouro por perto!');
    }
    if (d < 1.4 && !g.ents.some((e) => e.hp > 0 && e.selv && Math.hypot(e.x - b.x, e.y - b.y) < 6)) abre(g, b, hooks);
  }
  // viajantes
  const vilas = g.vilas.filter((v) => v.estado !== 'hostil');
  for (const a of g.viajantes) {
    if (a.hp <= 0) continue;
    if (a.espera > 0) { a.espera -= dt; a.anda = 0; continue; }
    const dx = a.dest.x - a.x, dy = a.dest.y - a.y, d = Math.hypot(dx, dy);
    if (d < 1) { a.espera = 4 + Math.random() * 6; const v = vilas[Math.floor(Math.random() * vilas.length)]; if (v) a.dest = { x: v.x + (Math.random() - 0.5) * 4, y: v.y + 3 }; continue; }
    const sp = 1.5 * dt; const nx = a.x + dx / d * sp, ny = a.y + dy / d * sp;
    if (walkable(g.world, nx, ny)) { a.x = nx; a.y = ny; a.anda += dt; a.face = Math.atan2(dy, dx); }
    else { a.espera = 2; const v = vilas[Math.floor(Math.random() * vilas.length)]; if (v) a.dest = { x: v.x, y: v.y + 3 }; a.x += (Math.random() - 0.5) * 0.4; }
    if (a.flash > 0) a.flash -= dt;
  }
}

function abre(g, b, hooks) {
  b.aberto = true; const L = LOOT[b.raridade];
  const ouro = L.ouro[0] + Math.floor(g.rnd() * (L.ouro[1] - L.ouro[0]));
  hooks.ganhaOuro(g, ouro); const extra = [];
  if (L.ferro) { g.estoque.ferro = Math.min(hooks.cap(g), g.estoque.ferro + L.ferro); extra.push(`+${L.ferro} ferro`); }
  if (L.pedra) { g.estoque.pedra = Math.min(hooks.cap(g), g.estoque.pedra + L.pedra); extra.push(`+${L.pedra} pedra`); }
  hooks.ganhaXp(g, L.xp);
  hooks.fx(g, b.x, b.y - 1.2, `+${ouro} ouro`, '#ffd24a'); hooks.fx(g, b.x, b.y - 0.4, `+${L.xp} xp`, '#9fd0ff');
  hooks.msg(g, `${L.nome} aberto! +${ouro} de ouro${extra.length ? ', ' + extra.join(', ') : ''} e +${L.xp} xp.`);
  hooks.contaBaus(g);
}

export const abertos = (g) => g.baus.filter((b) => b.aberto).length;

// combo de abates: mate rápido, ganhe bônus
export function abate(g, hooks) {
  const c = g.combo; c.n = c.t > 0 ? c.n + 1 : 1; c.t = 4.5; if (c.n > c.melhor) c.melhor = c.n;
  if (c.n >= 3) {
    const xp = c.n * 4; hooks.ganhaXp(g, xp); hooks.fx(g, g.king.x, g.king.y - 1.6, `COMBO x${c.n}  +${xp} xp`, '#ff9a3a');
    if (c.n % 5 === 0) { const o = c.n * 3; hooks.ganhaOuro(g, o); hooks.fx(g, g.king.x, g.king.y - 2.2, `+${o} ouro!`, '#ffd24a'); hooks.msg(g, `COMBO x${c.n}! Você ganhou ${o} de ouro de bônus.`); }
  }
}

// golpe do rei contra viajantes: dá para assaltar, mas a fama cai
export function golpeViajantes(g, dano, hooks) {
  const k = g.king;
  for (const a of g.viajantes) {
    if (a.hp <= 0) continue;
    const dx = a.x - k.x, dy = a.y - k.y, d = Math.hypot(dx, dy); if (d > 1.9) continue;
    let da = Math.abs(Math.atan2(dy, dx) - k.face); if (da > Math.PI) da = 2 * Math.PI - da; if (da > 1.15) continue;
    a.hp -= dano; a.flash = 0.12; hooks.fx(g, a.x, a.y - 0.8, String(dano), '#ffffff');
    if (a.hp <= 0) {
      g.fama -= 6; hooks.ganhaOuro(g, a.ouro); hooks.fx(g, a.x, a.y - 1.2, `+${a.ouro} ouro`, '#ffd24a');
      hooks.msg(g, `Você assaltou ${a.nome}, ${a.papel.toLowerCase()}, e levou ${a.ouro} de ouro. Sua fama piora (${g.fama}).`);
      setTimeout(() => {}, 0);
    }
  }
  g.viajantes = g.viajantes.filter((a) => a.hp > 0 || a.rip);
}

export const famaTexto = (g) => (g.fama <= -20 ? 'Fora da lei' : g.fama <= -8 ? 'Mal visto' : g.fama >= 20 ? 'Herói do povo' : g.fama >= 8 ? 'Querido' : 'Neutra');
export const serialize = (g) => ({ abertos: g.baus.filter((b) => b.aberto).map((b) => b.id), fama: g.fama, melhor: g.combo.melhor });
export function restaurar(g, s) {
  if (!s) return; for (const id of s.abertos || []) { const b = g.baus[id]; if (b) { b.aberto = true; b.guardaNasceu = true; } }
  g.fama = s.fama || 0; g.combo.melhor = s.melhor || 0;
}
