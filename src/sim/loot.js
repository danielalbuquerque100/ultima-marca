// Equipamentos que caem de baús, chefes e inimigos. Três espaços: arma, armadura e amuleto.
export const SLOTS = {
  arma: { nome: 'Arma', icone: '🗡️', bases: ['Espada', 'Machado de guerra', 'Maça', 'Lança curta'], pool: ['dano', 'crit', 'roubo', 'dano'] },
  armadura: { nome: 'Armadura', icone: '🛡️', bases: ['Cota de malha', 'Gibão reforçado', 'Peitoral', 'Capa de couro'], pool: ['vida', 'vida', 'vel', 'dano'] },
  amuleto: { nome: 'Amuleto', icone: '📿', bases: ['Amuleto', 'Anel', 'Talismã', 'Medalha'], pool: ['sorte', 'vel', 'crit', 'vida', 'roubo'] },
};
export const RARIDADES = {
  comum: { nome: 'Comum', n: 1, cor: '#cfcfcf', mult: 1, valor: 15 },
  raro: { nome: 'Raro', n: 2, cor: '#5aa8ff', mult: 1.5, valor: 50 },
  epico: { nome: 'Épico', n: 3, cor: '#c06aff', mult: 2.2, valor: 140 },
  lendario: { nome: 'Lendário', n: 4, cor: '#ffb030', mult: 3.2, valor: 400 },
};
export const AFIXOS = {
  dano: { base: 3, txt: (v) => `+${v} de dano`, suf: 'da Fúria' },
  vida: { base: 18, txt: (v) => `+${v} de vida`, suf: 'do Urso' },
  vel: { base: 4, txt: (v) => `+${v}% de velocidade`, suf: 'do Vento' },
  sorte: { base: 9, txt: (v) => `+${v}% de ouro`, suf: 'da Fortuna' },
  roubo: { base: 3, txt: (v) => `${v}% do dano vira vida`, suf: 'do Vampiro' },
  crit: { base: 4, txt: (v) => `+${v}% de chance de crítico`, suf: 'da Precisão' },
};
export const CONJUNTOS = {
  guardiao: { nome: 'Guardião', cor: '#6ad0a0', b2: { vida: 30 }, b3: { dano: 6, vida: 40 } },
  sombra: { nome: 'Sombra', cor: '#b080ff', b2: { crit: 8 }, b3: { crit: 8, roubo: 4 } },
  tempestade: { nome: 'Tempestade', cor: '#5ab8ff', b2: { vel: 8 }, b3: { vel: 8, dano: 8 } },
};
const INV_MAX = 24;
export function iniciar(g) { g.loot = { inv: [], eq: { arma: null, armadura: null, amuleto: null }, prox: 1 }; }
export function gerar(g, raridade) {
  const slot = ['arma', 'armadura', 'amuleto'][Math.floor(g.rnd() * 3)], S = SLOTS[slot], R = RARIDADES[raridade];
  const afs = []; const pool = [...S.pool]; let guard = 0;
  while (afs.length < R.n && guard++ < 30) { const a = pool[Math.floor(g.rnd() * pool.length)]; if (afs.some((x) => x.id === a)) continue; afs.push({ id: a, v: Math.max(1, Math.round(AFIXOS[a].base * R.mult * (0.8 + g.rnd() * 0.4) * (1 + 0.04 * (g.king.nivel - 1)))) }); }
  const nome = `${S.bases[Math.floor(g.rnd() * S.bases.length)]} ${AFIXOS[afs[0].id].suf}`;
  const conj = (raridade === 'epico' || raridade === 'lendario') && g.rnd() < 0.5 ? Object.keys(CONJUNTOS)[Math.floor(g.rnd() * 3)] : null;
  return { id: g.loot.prox++, slot, raridade, nome: conj ? nome + ' [' + CONJUNTOS[conj].nome + ']' : nome, afs, conj };
}
function sorteiaRar(g, tabela) { const r = g.rnd(); let acc = 0; for (const [rar, p] of tabela) { acc += p; if (r < acc) return rar; } return tabela[tabela.length - 1][0]; }
const TAB = { comum: [['comum', 0.8], ['raro', 0.2]], raro: [['raro', 0.7], ['epico', 0.3]], epico: [['epico', 0.72], ['lendario', 0.28]], chefe: [['epico', 0.6], ['lendario', 0.4]], mob: [['comum', 0.85], ['raro', 0.15]] };
export function dropa(g, fonte, h, chance = 1) {
  if (g.rnd() >= chance) return null;
  const it = gerar(g, sorteiaRar(g, TAB[fonte] || TAB.mob));
  if (g.loot.inv.length >= INV_MAX) { const pior = g.loot.inv.reduce((a, b) => (RARIDADES[a.raridade].n <= RARIDADES[b.raridade].n ? a : b)); vender(g, pior.id); }
  g.loot.inv.push(it); const R = RARIDADES[it.raridade];
  h.msg(g, `Item ${R.nome.toLowerCase()} encontrado: ${it.nome}! (☰ → Equipamento)`); h.fx(g, g.king.x, g.king.y - 2.2, `✦ ${it.nome}`, R.cor); if (it.raridade === 'epico' || it.raridade === 'lendario') h.som(g, 'nivel');
  return it;
}
export function bonus(g) {
  const b = { dano: 0, vida: 0, vel: 0, sorte: 0, roubo: 0, crit: 0 }; if (!g.loot) return b;
  const cont = {};
  for (const it of Object.values(g.loot.eq)) if (it) { for (const a of it.afs) b[a.id] += a.v; if (it.conj) cont[it.conj] = (cont[it.conj] || 0) + 1; }
  for (const [c, n] of Object.entries(cont)) { const C = CONJUNTOS[c]; if (n >= 2) for (const [k, v] of Object.entries(C.b2)) b[k] += v; if (n >= 3) for (const [k, v] of Object.entries(C.b3)) if (!(k in C.b2) || true) b[k] += v - (C.b2[k] || 0) * 0; }
  return b;
}
export function equipar(g, id) {
  const i = g.loot.inv.findIndex((x) => x.id === id); if (i < 0) return 'Item não encontrado.';
  const it = g.loot.inv[i], antes = bonus(g).vida; g.loot.inv.splice(i, 1);
  const velho = g.loot.eq[it.slot]; if (velho) g.loot.inv.push(velho); g.loot.eq[it.slot] = it; ajustaVida(g, antes); return null;
}
export function desequipar(g, slot) {
  const it = g.loot.eq[slot]; if (!it) return null; if (g.loot.inv.length >= INV_MAX) return 'Mochila de itens cheia. Venda algo.';
  const antes = bonus(g).vida; g.loot.eq[slot] = null; g.loot.inv.push(it); ajustaVida(g, antes); return null;
}
function ajustaVida(g, antes) { const k = g.king, d = bonus(g).vida - antes; k.hpMax += d; k.hp = Math.max(1, Math.min(k.hpMax, k.hp + Math.max(0, d))); }
export function vender(g, id) {
  const i = g.loot.inv.findIndex((x) => x.id === id); if (i < 0) return 0;
  const it = g.loot.inv[i], v = RARIDADES[it.raridade].valor + it.afs.length * 5; g.loot.inv.splice(i, 1); g.estoque.ouro = Math.min(1e9, g.estoque.ouro + v); return v;
}
export const textoItem = (it) => it.afs.map((a) => AFIXOS[a.id].txt(a.v)).join(' · ');
export const serialize = (g) => g.loot || null;
export function restaurar(g, s) { if (s && s.inv) { g.loot = s; } else iniciar(g); }
