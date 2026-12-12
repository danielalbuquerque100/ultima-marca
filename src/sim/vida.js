// Mundo vivo e recompensas: baús de tesouro espalhados, viajantes que andam entre as vilas
// (dá para conversar ou assaltar, mas isso custa fama) e combos de abate.
import { walkable, W, H } from './world.js';
import { enfileira } from './missoes.js';
import * as Hb from './habilidades.js';

const NOMES = ['Tobias', 'Garrido', 'Mirela', 'Zeca', 'Dalva', 'Nestor', 'Perpétua', 'Jonas', 'Cecília', 'Abel', 'Marcos', 'Lídia'];
export const N_BAUS = 130;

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
  g.clima = g.clima || { chuva: false, t: 120 + g.rnd() * 200 }; g.clima.t -= dt;
  if (g.clima.t <= 0) { g.clima.chuva = !g.clima.chuva && g.rnd() < 0.5; g.clima.t = g.clima.chuva ? 60 + g.rnd() * 90 : 100 + g.rnd() * 200; if (g.clima.chuva) hooks.msg(g, 'Começou a chover.'); }
  if (g.combo.t > 0) { g.combo.t -= dt; if (g.combo.t <= 0) g.combo.n = 0; }
  for (const b of g.baus) {
    if (b.aberto) continue;
    const d = Math.hypot(b.x - k.x, b.y - k.y);
    if (b.guarda && !b.guardaNasceu && d < 17) {
      b.guardaNasceu = true; const n = b.raridade === 'epico' ? 4 : 2;
      for (let i = 0; i < n; i++) hooks.spawn(g, 'bandido', b.x + Math.cos(i * 2.2) * 2.5, b.y + Math.sin(i * 2.2) * 2.5, { selv: true, ancora: { x: b.x, y: b.y }, escala: hooks.escala(g) });
      if (b.raridade === 'epico' && b.id % 2 === 0) { hooks.spawn(g, 'capitao', b.x, b.y - 3, { selv: true, ancora: { x: b.x, y: b.y }, escala: Math.max(1, hooks.escala(g) * 0.9), covil: b.id }); hooks.msg(g, 'Um COVIL! Um capitão e seus homens guardam um tesouro épico. Perigoso, mas o prêmio é enorme.'); }
      else hooks.msg(g, 'Bandidos guardam um baú de tesouro por perto!');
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
  const ouro = Math.round((L.ouro[0] + Math.floor(g.rnd() * (L.ouro[1] - L.ouro[0]))) * Hb.bonusSorte(g));
  hooks.ganhaOuro(g, ouro); const extra = [];
  if (L.ferro) { g.estoque.ferro = Math.min(hooks.cap(g), g.estoque.ferro + L.ferro); extra.push(`+${L.ferro} ferro`); }
  if (L.pedra) { g.estoque.pedra = Math.min(hooks.cap(g), g.estoque.pedra + L.pedra); extra.push(`+${L.pedra} pedra`); }
  hooks.ganhaXp(g, L.xp);
  hooks.fx(g, b.x, b.y - 1.2, `+${ouro} ouro`, '#ffd24a'); hooks.fx(g, b.x, b.y - 0.4, `+${L.xp} xp`, '#9fd0ff');
  hooks.msg(g, `${L.nome} aberto! +${ouro} de ouro${extra.length ? ', ' + extra.join(', ') : ''} e +${L.xp} xp.`);
  hooks.contaBaus(g);
  if (hooks.aoBau) hooks.aoBau(g, hooks);
  if (hooks.drop) hooks.drop(g, b.raridade, hooks, b.raridade === 'comum' ? 0.4 : 1);
}

export const abertos = (g) => g.baus.filter((b) => b.aberto).length;

// combo de abates: mate rápido, ganhe bônus
export function abate(g, hooks) {
  g.abates = (g.abates || 0) + 1; const c = g.combo; c.n = c.t > 0 ? c.n + 1 : 1; c.t = 4.5; if (c.n > c.melhor) c.melhor = c.n;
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
export const serialize = (g) => ({ revelados: g.baus.filter((b) => b.revelado).map((b) => b.id), abertos: g.baus.filter((b) => b.aberto).map((b) => b.id), fama: g.fama, melhor: g.combo.melhor });
export function restaurar(g, s) {
  if (!s) return; for (const id of s.abertos || []) { const b = g.baus[id]; if (b) { b.aberto = true; b.guardaNasceu = true; } }
  for (const id of s.revelados || []) { const b = g.baus[id]; if (b) b.revelado = true; }
  g.fama = s.fama || 0; g.combo.melhor = s.melhor || 0;
}

// ---- cavalo: compre numa vila aliada, monte e corra pelo mundo ----
export const CAVALO_CUSTO = 80;
export function cavalo(g) { return g.cavalo || (g.cavalo = { tem: false, montado: false }); }
export function comprarCavalo(g, msg) {
  const c = cavalo(g); if (c.tem) return 'Você já tem um cavalo.';
  if (!g.vilas.some((v) => (v.estado === 'aliada' || v.estado === 'liberta') && Math.hypot(v.x - g.king.x, v.y - g.king.y) < 9)) return 'Só dá para comprar cavalo numa vila aliada.';
  if (g.estoque.ouro < CAVALO_CUSTO) return `Faltam ${CAVALO_CUSTO - g.estoque.ouro} de ouro para o cavalo.`;
  g.estoque.ouro -= CAVALO_CUSTO; c.tem = true; c.montado = true; msg(g, 'Cavalo comprado! Toque no botão do cavalo (ou tecla H) para montar e desmontar. Montado você corre muito mais.'); return null;
}
export function alternaCavalo(g, msg) { const c = cavalo(g); if (!c.tem) return 'Você não tem cavalo. Compre um numa vila aliada.'; c.montado = !c.montado; msg(g, c.montado ? 'Você montou.' : 'Você desmontou.'); return null; }
export const CAV_TIPOS = {
  carga: { nome: 'Cavalo de carga', custo: 120, desc: 'Montado, aumenta sua mochila em +40. Um pouco mais lento.' },
  guerra: { nome: 'Cavalo de guerra', custo: 150, desc: 'Montado, você é mais rápido e causa +30% de dano.' },
};
export function trocaCavalo(g, tipo, msg) {
  const c = cavalo(g), t = CAV_TIPOS[tipo]; if (!c.tem) return 'Compre um cavalo primeiro, numa vila aliada.';
  if (c.tipo === tipo) return 'Seu cavalo já é desse tipo.';
  if (g.estoque.ouro < t.custo) return `Faltam ${t.custo - g.estoque.ouro} de ouro.`;
  g.estoque.ouro -= t.custo; c.tipo = tipo; msg(g, `Seu cavalo agora é um ${t.nome.toLowerCase()}.`); return null;
}
export const velCavalo = (g) => (g.cavalo && g.cavalo.montado ? (g.cavalo.tipo === 'guerra' ? 2.0 : g.cavalo.tipo === 'carga' ? 1.55 : 1.75) : 1);
export const danoCavalo = (g) => (g.cavalo && g.cavalo.montado && g.cavalo.tipo === 'guerra' ? 1.3 : 1);

// ---- caravana em perigo: bandidos atacam um viajante; salve-o e ganhe fama e ouro ----
export function passoEventos(g, dt, hooks) {
  g.evT = (g.evT ?? 90) - dt; if (g.evT > 0) return;
  g.evT = 150 + g.rnd() * 150;
  const k = g.king; if (hooks.refugio(g, k.x, k.y)) return;
  const a = g.rnd() * 6.283, d = 22 + g.rnd() * 10; const p = chao(g.world, k.x + Math.cos(a) * d, k.y + Math.sin(a) * d); if (!p) return;
  const via = g.viajantes.find((v) => v.hp > 0); if (!via) return;
  via.x = p[0]; via.y = p[1]; via.espera = 60;
  const n = 2 + Math.min(3, Math.floor(g.rnd() * 3 + (g.t / 240) / 15));
  g.socorro = { id: via.id, bandidos: [], fim: g.t + 120 };
  for (let i = 0; i < n; i++) { const e = hooks.spawn(g, 'bandido', p[0] + Math.cos(i * 2.1) * 2, p[1] + Math.sin(i * 2.1) * 2, { selv: true, escala: hooks.escala(g) }); g.socorro.bandidos.push(e.id); }
  hooks.msg(g, `SOCORRO! ${via.nome}, ${via.papel.toLowerCase()}, está sendo atacado por bandidos, rumo ${hooks.dir(g.king, p)}. Corra e salve!`);
}
export function passoSocorro(g, hooks) {
  const s = g.socorro; if (!s) return;
  const vivos = g.ents.filter((e) => s.bandidos.includes(e.id) && e.hp > 0);
  const via = g.viajantes.find((v) => v.id === s.id);
  if (!vivos.length) { g.socorro = null; if (via && via.hp > 0) { via.espera = 0; g.salvos = (g.salvos || 0) + 1; g.fama += 6; hooks.ganhaOuro(g, 45); hooks.ganhaXp(g, 80); hooks.fx(g, via.x, via.y - 1.2, '+45 ouro', '#ffd24a'); hooks.msg(g, `Você salvou ${via.nome}! +45 de ouro, +80 xp e a fama sobe (${g.fama}).`); } return; }
  if (g.t > s.fim) { g.socorro = null; for (const e of vivos) { e.selv = true; } if (via) via.espera = 0; hooks.msg(g, 'Você demorou demais: a caravana fugiu.'); return; }
  if (via && via.hp > 0) { for (const e of vivos) { if (Math.hypot(e.x - via.x, e.y - via.y) < 1.4 && g.rnd() < 0.01) { via.hp -= 4; if (via.hp <= 0) { g.socorro = null; g.fama -= 2; hooks.msg(g, `${via.nome} não resistiu...`); } } } }
}