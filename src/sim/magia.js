// Magia rara e cara: essência só existe em ruínas antigas (uma vez cada). Cada feitiço custa essência
// e suja o rei com corrupção, que pesa no corpo e só baixa com o tempo, descanso ou ritual.
import { REGIOES, walkable } from './world.js';

export const FEITICOS = {
  cura:       { nome: 'Cura', custo: 1, corr: 8,  desc: 'Recupera metade da vida do rei e cura os soldados por perto.' },
  lamina:     { nome: 'Lâmina em brasa', custo: 1, corr: 6, desc: 'Por 20 segundos, os golpes do rei causam o dobro de dano.' },
  barreira:   { nome: 'Barreira', custo: 2, corr: 12, desc: 'Por 7 segundos ninguém fere o rei, e inimigos próximos são arremessados.' },
  tempestade: { nome: 'Tempestade', custo: 3, corr: 18, desc: 'Raios caem sobre os inimigos num raio de 8 tiles (3 descargas).' },
};
export const ORDEM = ['cura', 'lamina', 'barreira', 'tempestade'];
export const CORR_MAX = 100;

// 5 ruínas: onde, quanta essência dão e o que ensinam.
const RUINAS_DEF = [
  { id: 'r_floresta', reg: 'floresta_corvina', dx: -7, dy: 5, essencia: 2, ensina: 'cura', nome: 'Círculo de Pedras Druídico' },
  { id: 'r_vale', reg: 'vale_dourado', dx: 9, dy: -9, essencia: 2, ensina: 'lamina', nome: 'Altar Quebrado do Vale' },
  { id: 'r_pantano', reg: 'pantano_cinza', dx: -6, dy: -6, essencia: 2, ensina: 'barreira', nome: 'Torre Afundada' },
  { id: 'r_colinas', reg: 'colinas_ferro', dx: 6, dy: 6, essencia: 2, ensina: null, nome: 'Cripta dos Mineiros' },
  { id: 'r_mosteiro', reg: 'monte_mosteiro', dx: -6, dy: 5, essencia: 3, ensina: 'tempestade', nome: 'Santuário Esquecido' },
];

function chaoProximo(world, x, y) {
  for (let r = 0; r < 14; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const px = Math.floor(x + dx) + 0.5, py = Math.floor(y + dy) + 0.5;
    if (walkable(world, px, py) && walkable(world, px + 1, py) && walkable(world, px - 1, py) && walkable(world, px, py + 1) && walkable(world, px, py - 1)) return [px, py];
  }
  return [x, y];
}

export function iniciarMagia(g) {
  const ruinas = RUINAS_DEF.map((d) => {
    const reg = REGIOES.find((r) => r.id === d.reg); const [x, y] = chaoProximo(g.world, reg.x + d.dx, reg.y + d.dy);
    return { id: d.id, nome: d.nome, x, y, essencia: d.essencia, ensina: d.ensina, usada: false, prog: 0 };
  });
  g.magia = { essencia: 0, corrupcao: 0, aprendidos: [], ruinas, lamina: 0, barreira: 0, tempestade: 0, raios: [], usos: 0 };
}

export const ruinaPerto = (g, raio = 1.9) => g.magia.ruinas.find((r) => !r.usada && Math.hypot(r.x - g.king.x, r.y - g.king.y) < raio) || null;

// Segurar "Coletar" perto de uma ruína: 3 segundos para absorver a essência.
export function colher(g, dt, hooks) {
  const r = ruinaPerto(g); const m = g.magia;
  if (!r) { for (const q of m.ruinas) q.prog = 0; return false; }
  r.prog += dt;
  if (r.prog >= 3) {
    r.usada = true; r.prog = 0; m.essencia += r.essencia;
    hooks.fx(g, r.x, r.y - 1, `+${r.essencia} essência`, '#c9a8ff');
    let txt = `${r.nome}: você absorveu ${r.essencia} de essência.`;
    if (r.ensina && !m.aprendidos.includes(r.ensina)) { m.aprendidos.push(r.ensina); txt += ` Aprendeu o feitiço ${FEITICOS[r.ensina].nome}!`; }
    hooks.msg(g, txt);
  }
  return true;
}

export const podeLancar = (g, id) => {
  const f = FEITICOS[id], m = g.magia;
  if (!f || !m.aprendidos.includes(id)) return 'Você ainda não conhece esse feitiço. Procure ruínas antigas.';
  if (m.essencia < f.custo) return `Falta essência (precisa de ${f.custo}).`;
  if (m.corrupcao + f.corr > CORR_MAX) return 'Corrupção demais: outro feitiço consumiria você. Descanse.';
  if (g.king.hp <= 0) return 'Você está caído.';
  return null;
};

// efeitos de corrupção sobre o rei
export const fatorDanoSofrido = (g) => 1 + (g.magia.corrupcao >= 50 ? (g.magia.corrupcao - 40) / 200 : 0);   // até +30%
export const fatorFolego = (g) => 1 - g.magia.corrupcao / 250;                                              // regen de fôlego até -40%
export const fatorDanoCausado = (g) => (g.magia.lamina > 0 ? 2 : 1);
export const barreiraAtiva = (g) => g.magia.barreira > 0;

export function lancar(g, id, hooks) {
  const erro = podeLancar(g, id); if (erro) return erro;
  const f = FEITICOS[id], m = g.magia, k = g.king;
  m.essencia -= f.custo; m.corrupcao = Math.min(CORR_MAX, m.corrupcao + f.corr); m.usos++;
  if (id === 'cura') {
    k.hp = Math.min(k.hpMax, k.hp + k.hpMax * 0.5); hooks.fx(g, k.x, k.y - 1, 'CURA', '#8fe08f');
    for (const s of g.soldados) if (Math.hypot(s.x - k.x, s.y - k.y) < 7) { s.hp = Math.min(s.hpMax, s.hp + s.hpMax * 0.4); hooks.fx(g, s.x, s.y - 1, '+', '#8fe08f'); }
  } else if (id === 'lamina') { m.lamina = 20; hooks.fx(g, k.x, k.y - 1, 'LÂMINA', '#ff9a4a'); }
  else if (id === 'barreira') {
    m.barreira = 7; hooks.fx(g, k.x, k.y - 1, 'BARREIRA', '#9fd0ff');
    for (const e of g.ents) { const d = Math.hypot(e.x - k.x, e.y - k.y); if (d < 4.5 && d > 0) { const a = Math.atan2(e.y - k.y, e.x - k.x); e.kb = 0.3; e.kx = Math.cos(a) * 9; e.ky = Math.sin(a) * 9; e.wind = 0; } }
  } else if (id === 'tempestade') { m.tempestade = 3; m.tempT = 0; hooks.fx(g, k.x, k.y - 1, 'TEMPESTADE', '#d8c8ff'); }
  return null;
}

export function passoMagia(g, dt, hooks) {
  const m = g.magia, k = g.king;
  for (const r of m.ruinas) if (!r.vista && Math.hypot(r.x - k.x, r.y - k.y) < 16) r.vista = true;
  m.lamina = Math.max(0, m.lamina - dt); m.barreira = Math.max(0, m.barreira - dt);
  if (m.barreira > 0) k.hurtT = Math.max(k.hurtT, 0.05);          // imune enquanto durar
  if (m.tempestade > 0) {
    m.tempT = (m.tempT || 0) - dt;
    if (m.tempT <= 0) {
      m.tempT = 0.7; m.tempestade--;
      for (const e of g.ents) if (e.hp > 0 && Math.hypot(e.x - k.x, e.y - k.y) < 8) { m.raios.push({ x: e.x, y: e.y, t: 0 }); hooks.dano(g, e, 38); }
    }
  }
  for (const r of m.raios) r.t += dt;
  if (m.raios.length) m.raios = m.raios.filter((r) => r.t < 0.35);
}

// a cada dia: a corrupção cede devagar (mais se dormiu no refúgio)
export function tickDia(g, dormiuEmCasa) {
  const m = g.magia; const antes = m.corrupcao;
  m.corrupcao = Math.max(0, m.corrupcao - 3 - (dormiuEmCasa ? 4 : 0));
  return antes - m.corrupcao;
}

export const serialize = (g) => ({ essencia: g.magia.essencia, corrupcao: g.magia.corrupcao, aprendidos: g.magia.aprendidos, usadas: g.magia.ruinas.filter((r) => r.usada).map((r) => r.id), usos: g.magia.usos });
export function restaurar(g, s) {
  if (!s) return;
  const m = g.magia; m.essencia = s.essencia || 0; m.corrupcao = s.corrupcao || 0; m.aprendidos = s.aprendidos || []; m.usos = s.usos || 0;
  for (const r of m.ruinas) r.usada = (s.usadas || []).includes(r.id);
}
