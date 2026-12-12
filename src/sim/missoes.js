// Missões, mochila/equipamento e marcos de história (conteúdo do ChatGPT em conteudo/*.json).
// Cada missão vira uma exigência que o jogo sabe conferir sozinho: pagar recursos, ficar numa região, abater inimigos.
import { regionAt, REGIOES } from './world.js';
import * as R from './refugio.js';

let MISSOES = [], ITENS = [], HISTORIA = { prologo: [], marcos: [], epilogo_parte1: [] }, PERSONAGENS = [], UNID = { construcoes: [], feiticos: [], unidades: [] };
export const definirConteudo = (c = {}) => {
  MISSOES = Array.isArray(c.missoes) ? c.missoes : []; ITENS = Array.isArray(c.itens) ? c.itens : [];
  HISTORIA = { prologo: [], marcos: [], epilogo_parte1: [], ...(c.historia || {}) };
  PERSONAGENS = Array.isArray(c.personagens) ? c.personagens : []; UNID = { construcoes: [], feiticos: [], unidades: [], ...(c.unid || {}) };
};
export const todasMissoes = () => MISSOES;
export const todosItens = () => ITENS;
export const item = (id) => ITENS.find((i) => i.id === id);
export const missao = (id) => MISSOES.find((m) => m.id === id);
export const personagem = (id) => PERSONAGENS.find((p) => p.id === id);
export const infoConstrucao = (id) => UNID.construcoes.find((c) => c.id === id);
export const infoUnidade = (id) => UNID.unidades.find((c) => c.id === id);
export const infoFeitico = (id) => UNID.feiticos.find((c) => c.id === id);
export const nomeRegiao = (id) => (REGIOES.find((r) => r.id === id) || { nome: id }).nome;
export const marcosDaHistoria = () => HISTORIA.marcos;

export const SLOTS = ['arma', 'armadura', 'escudo', 'amuleto'];
export const novo = () => ({ ativas: [], feitas: [], rep: {}, visitas: {}, abates: {}, inv: {}, eq: {}, marcos: {}, prologo: false, epilogo: false, acc: 0, hpBonus: 0, falhas: 0 });
const mi = (g) => g.mi || (g.mi = novo());

// ---------- cartas em fila (história, Barão) ----------
export function enfileira(g, c) { if (!g.carta) g.carta = c; else (g.cartaFila = g.cartaFila || []).push(c); }
export function proximaCarta(g) { g.carta = (g.cartaFila && g.cartaFila.length) ? g.cartaFila.shift() : null; }

// ---------- missões ----------
const REC_TXT = [[/madeira|lenha|tronco/, 'madeira'], [/pedra/, 'pedra'], [/ferro|minério|minerio/, 'ferro'], [/comida|aliment|gr[ãa]o|colheita|p[ãa]o/, 'comida'], [/ouro|moeda/, 'ouro']];
export function plano(m) {
  const txt = (m.objetivo + ' ' + m.texto).toLowerCase(), d = m.dificuldade || 1;
  const rec = () => { for (const [re, r] of REC_TXT) if (re.test((m.objetivo || '').toLowerCase())) return r; for (const [re, r] of REC_TXT) if (re.test(txt)) return r; return null; };
  if (m.tipo === 'coletar') return { pagar: { rec: rec() || 'madeira', qtd: 8 + 6 * d } };
  if (m.tipo === 'entregar') return { pagar: { rec: rec() || 'comida', qtd: 12 + 8 * d } };
  if (m.tipo === 'matar') return { matar: Math.min(12, 2 + d) };
  if (m.tipo === 'defender') return { matar: Math.min(12, 3 + d) };
  if (m.tipo === 'roubar') return { ir: 10 + 8 * d, matar: Math.min(6, 1 + Math.ceil(d / 2)) };
  return { ir: 10 + 8 * d };                       // explorar, escoltar
}
export const NIVEL_MIN = (m) => Math.max(1, (m.dificuldade || 1) - 1);
export function disponiveis(g) {
  const s = mi(g);
  return MISSOES.filter((m) => !s.feitas.includes(m.id) && !s.ativas.some((a) => a.id === m.id));
}
export function aceitar(g, id, h) {
  const s = mi(g), m = missao(id); if (!m) return 'Missão desconhecida.';
  if (s.ativas.length >= 3) return 'Você já carrega 3 missões. Termine ou abandone uma.';
  if (g.king.nivel < NIVEL_MIN(m)) return `Exige nível ${NIVEL_MIN(m)}.`;
  s.ativas.push({ id, t: 0, n: 0, ok: false }); h && h.msg(g, `Missão aceita: ${m.titulo}.`); return null;
}
export function abandonar(g, id) { const s = mi(g); s.ativas = s.ativas.filter((a) => a.id !== id); }
export function progresso(g, a) {
  const m = missao(a.id), p = plano(m), partes = [];
  if (p.pagar) partes.push({ txt: `Entregar ${p.pagar.qtd} de ${p.pagar.rec} (estoque ${g.estoque[p.pagar.rec]})`, f: Math.min(1, g.estoque[p.pagar.rec] / p.pagar.qtd), ok: !!a.pago });
  if (p.ir) partes.push({ txt: `Explorar ${nomeRegiao(m.regiao)}: ficar ${p.ir}s lá (${Math.floor(a.t)}s)`, f: Math.min(1, a.t / p.ir), ok: a.t >= p.ir });
  if (p.matar) partes.push({ txt: `Abater ${p.matar} inimigos (${a.n}/${p.matar})`, f: Math.min(1, a.n / p.matar), ok: a.n >= p.matar });
  return { partes, pronta: partes.every((x) => x.ok), pagar: p.pagar };
}
export function entregar(g, id, h) {
  const a = mi(g).ativas.find((x) => x.id === id); if (!a) return;
  const p = plano(missao(a.id)).pagar; if (!p || a.pago) return;
  if (g.estoque[p.rec] < p.qtd) return h && h.msg(g, `Faltam ${p.qtd - g.estoque[p.rec]} de ${p.rec} no estoque.`);
  g.estoque[p.rec] -= p.qtd; a.pago = true; conferir(g, h);
}
function concluir(g, a, h) {
  const s = mi(g), m = missao(a.id); s.ativas = s.ativas.filter((x) => x !== a); s.feitas.push(m.id);
  const r = m.recompensa || {};
  for (const k of ['ouro', 'ferro', 'madeira', 'pedra', 'comida']) if (r[k]) g.estoque[k] = Math.min(R.capacidade(g), g.estoque[k] + r[k]);
  if (r.essencia && g.magia) g.magia.essencia += r.essencia;
  if (r.reputacao_faccao) s.rep[m.faccao] = (s.rep[m.faccao] || 0) + r.reputacao_faccao;
  const xp = 20 * (m.dificuldade || 1); h && h.xp(g, xp);
  let extra = ''; if (r.item_id && item(r.item_id)) { darItem(g, r.item_id); extra = ` Item: ${item(r.item_id).nome}.`; }
  h && h.msg(g, `Missão cumprida: ${m.titulo}. ${m.texto_sucesso || ''} (+${xp} xp)${extra}`);
}
function conferir(g, h) {
  for (const a of [...mi(g).ativas]) if (progresso(g, a).pronta) concluir(g, a, h);
}
export function aoAbate(g, e, porRei, h) {
  const s = mi(g); s.abates[e.tipo] = (s.abates[e.tipo] || 0) + 1;
  if (porRei) for (const a of s.ativas) { const p = plano(missao(a.id)); if (p.matar && a.n < p.matar) a.n++; }
  conferir(g, h);
  // butim raro do Barão: equipamento de chefe
  if (e.tipo === 'barao') for (const i of ITENS.filter((x) => x.origem === 'chefe' && x.id === 'espada_gaerik')) darItem(g, i.id);
}
const ITEM_CHEFE = { ulfgar: 'machado_ulfgar', ironar: 'martelo_ironar', velkan: 'cajado_velkan', alvar: 'sabre_alvar' };
export function aoChefe(g, id, h) {
  const s = mi(g); s.chefes = s.chefes || {}; s.chefes[id] = true; const it = item(ITEM_CHEFE[id]);
  if (it) { darItem(g, it.id); { const pf = personagem('chefe_' + id), fala = pf && pf.falas && pf.falas.derrota && pf.falas.derrota[0]; if (fala && h) h.msg(g, `«${fala}»`); } h && h.msg(g, `Chefe derrotado! Você pegou: ${it.nome} (abra a Mochila, tecla I).`); }
  g.estoque.ouro = Math.min(R.capacidade(g), g.estoque.ouro + 40);
}
export function aoMorrer(g) {
  const s = mi(g);
  for (const a of s.ativas) { const p = plano(missao(a.id)); if (p.ir || p.matar) { a.t = 0; a.n = 0; } }
  if (s.ativas.length) { s.falhas++; g.msgPend = (missao(s.ativas[0].id) || {}).texto_falha; }
}

// ---------- itens ----------
export const nivelItem = (i) => Math.max(1, i.nivel * 2 - 1);
export const darItem = (g, id, n = 1) => { const s = mi(g); s.inv[id] = (s.inv[id] || 0) + n; };
export function equipar(g, id) {
  const s = mi(g), i = item(id); if (!i || !s.inv[id]) return 'Você não tem esse item.';
  if (!SLOTS.includes(i.tipo)) return 'Esse item não se equipa.';
  if (g.king.nivel < nivelItem(i)) return `Exige nível ${nivelItem(i)}.`;
  const antigo = item(s.eq[i.tipo]); if (antigo && antigo.tipo === 'amuleto') g.king.hpMax -= s.hpBonus || 0;
  s.eq[i.tipo] = id;
  if (i.tipo === 'amuleto') { s.hpBonus = i.poder * 3; g.king.hpMax += s.hpBonus; } else if (antigo && antigo.tipo === 'amuleto') s.hpBonus = 0;
  g.king.hp = Math.min(g.king.hp, g.king.hpMax); return null;
}
export function desequipar(g, slot) {
  const s = mi(g); if (slot === 'amuleto' && s.eq.amuleto) { g.king.hpMax -= s.hpBonus || 0; s.hpBonus = 0; g.king.hp = Math.min(g.king.hp, g.king.hpMax); }
  delete s.eq[slot];
}
export function usar(g, id, h) {
  const s = mi(g), i = item(id); if (!i || i.tipo !== 'consumivel' || !s.inv[id]) return;
  if (g.king.hp >= g.king.hpMax) return h && h.msg(g, 'Você já está com a vida cheia.');
  s.inv[id]--; if (!s.inv[id]) delete s.inv[id];
  const cura = i.poder * 10; g.king.hp = Math.min(g.king.hpMax, g.king.hp + cura); h && h.msg(g, `${i.nome}: +${cura} de vida.`);
}
const eqPoder = (g, slot) => { const i = item(mi(g).eq[slot]); return i ? i.poder : 0; };
export const bonusDano = (g) => Math.round(eqPoder(g, 'arma') * 1.6);
export const fatorDefesa = (g) => 1 - Math.min(0.6, eqPoder(g, 'armadura') * 0.03 + eqPoder(g, 'escudo') * 0.025);
export const precoLoja = (i) => 8 + i.poder * 10;
export const custoForja = (i) => ({ ferro: i.poder * 4, madeira: i.poder * 2 });
export function comprar(g, id, h) {
  const i = item(id), tem = (t) => g.constr.some((b) => b.tipo === t);
  if (!i || i.origem !== 'loja') return; if (!tem('mercado')) return h.msg(g, 'Construa um Mercado para comprar.');
  if (g.king.nivel < nivelItem(i)) return h.msg(g, `Exige nível ${nivelItem(i)}.`);
  const p = precoLoja(i); if (g.estoque.ouro < p) return h.msg(g, `Faltam ${p - g.estoque.ouro} de ouro.`);
  g.estoque.ouro -= p; darItem(g, id); h.msg(g, `Comprou ${i.nome}.`);
}
export function forjar(g, id, h) {
  const i = item(id), tem = (t) => g.constr.some((b) => b.tipo === t);
  if (!i || i.origem !== 'forja') return; if (!tem('forja')) return h.msg(g, 'Construa uma Forja para fabricar.');
  if (g.king.nivel < nivelItem(i)) return h.msg(g, `Exige nível ${nivelItem(i)}.`);
  if (mi(g).inv[id]) return h.msg(g, 'Você já tem esse item.');
  const c = custoForja(i); for (const [r, v] of Object.entries(c)) if (g.estoque[r] < v) return h.msg(g, `Faltam ${v - g.estoque[r]} de ${r}.`);
  for (const [r, v] of Object.entries(c)) g.estoque[r] -= v; darItem(g, id); h.msg(g, `Forjou ${i.nome}.`);
}

// ---------- marcos de história ----------
const tem = (g, t) => g.constr.filter((b) => b.tipo === t).length;
const feitasReg = (g, reg) => mi(g).feitas.filter((id) => (missao(id) || {}).regiao === reg).length;
const vis = (g, r) => !!mi(g).visitas[r];
const ruinas = (g) => g.magia.ruinas.filter((r) => r.usada).length;
const PRED = {
  inverno_que_vem: (g) => tem(g, 'fazenda') >= 1 && g.estoque.comida >= 90,
  muralhas_de_madeira: (g) => tem(g, 'torre') >= 2,
  homens_da_coroa: (g) => g.soldados.length >= 4,
  sangue_e_ferro: (g) => tem(g, 'mina') >= 1 && tem(g, 'forja') >= 1,
  um_lugar_para_viver: (g) => tem(g, 'casa') >= 2 && (g.pop || 0) >= 8,
  ouro_da_marca: (g) => tem(g, 'mercado') >= 1 && g.estoque.ouro >= 60,
  fortaleza_da_marca: (g) => tem(g, 'torre') >= 4 && g.soldados.length >= 8,
  uma_coroa_digna: (g) => g.king.nivel >= 8 && g.soldados.length >= 10,
  o_vale_sem_senhor: (g) => vis(g, 'vale_dourado'),
  sob_as_asas_dos_corvos: (g) => vis(g, 'floresta_corvina') && feitasReg(g, 'floresta_corvina') >= 1,
  o_urso_corvino: (g) => !!(mi(g).chefes || {}).ulfgar,
  o_coracao_da_montanha: (g) => !!(mi(g).chefes || {}).ironar,
  a_fome_da_cinza: (g) => !!(mi(g).chefes || {}).velkan,
  o_capitao_sem_mar: (g) => !!(mi(g).chefes || {}).alvar,
  a_primeira_centelha: (g) => ruinas(g) >= 1,
  o_preco_do_poder: (g) => (g.magia.aprendidos || []).length >= 2,
  a_verdade_do_pantano: (g) => ruinas(g) >= 2 && vis(g, 'pantano_cinza'),
  ecos_dos_antigos: (g) => ruinas(g) >= 4,
  alem_da_carne: (g) => ruinas(g) >= g.magia.ruinas.length,
  o_primeiro_saque: (g) => g.raids >= 1,
  o_inimigo_entre_nos: (g) => g.barao.espioesPegos >= 1,
  o_gigante_faminto: (g) => (mi(g).abates.brutamontes || 0) >= 1,
  a_marcha_da_ultima_marca: (g) => !!g.invasao || g.barao.postos.every((p) => p.tomado),
  a_ultima_batalha: (g) => !!g.vitoria || !!g.vitoriaVista,
};
const PREMIO_ITEM = {};
const DIA_ABRE = { reino: 1, ilha: 3, guerra: 4, magia: 5 };
export const TRILHAS = ['reino', 'ilha', 'magia', 'guerra'];
export const marcosDaTrilha = (t) => HISTORIA.marcos.filter((m) => m.trilha === t);
export function marcoAtual(g, trilha) { const s = mi(g); return marcosDaTrilha(trilha).find((m) => !s.marcos[m.id] || s.marcos[m.id] !== 'feito') || null; }
export const marcosFeitos = (g, trilha) => marcosDaTrilha(trilha).filter((m) => mi(g).marcos[m.id] === 'feito').length;

// v4: capítulos antigos que a campanha já conta (ou que contradizem a reviravolta) não aparecem mais
const NA_CAMPANHA = new Set(['o_vale_sem_senhor', 'sob_as_asas_dos_corvos', 'o_urso_corvino', 'o_coracao_da_montanha', 'a_fome_da_cinza', 'o_capitao_sem_mar', 'a_verdade_do_pantano', 'a_marcha_da_ultima_marca', 'a_ultima_batalha']);
function checaMarcos(g, h, dia) {
  const s = mi(g);
  if (g.camp) for (const id of NA_CAMPANHA) if (s.marcos[id] !== 'feito') s.marcos[id] = 'feito';
  for (const t of TRILHAS) {
    const m = marcoAtual(g, t); if (!m) continue;
    if (!s.marcos[m.id]) {
      const idx = marcosDaTrilha(t).indexOf(m);
      if (idx > 0 || dia >= DIA_ABRE[t]) {
        const fp = PRED[m.id];
        if (fp && fp(g)) { s.marcos[m.id] = 'feito'; g.estoque.ouro = Math.min(R.capacidade(g), g.estoque.ouro + 12 * (idx + 1)); h.xp(g, 40 * (idx + 1)); continue; }   // já estava cumprido: conta em silêncio, sem aviso
        s.marcos[m.id] = 'aberto'; enfileira(g, { titulo: m.titulo, texto: m.carta_abertura, tipo: 'historia', quando: 'marco' }); }
      continue;
    }
    const f = PRED[m.id];
    if (f && f(g)) {
      s.marcos[m.id] = 'feito'; const idx = marcosDaTrilha(t).indexOf(m);
      const ouro = 12 * (idx + 1), xp = 40 * (idx + 1);
      g.estoque.ouro = Math.min(R.capacidade(g), g.estoque.ouro + ouro); h.xp(g, xp);
      let ex = ''; const it = PREMIO_ITEM[m.id]; if (it && item(it)) { darItem(g, it); ex = ` Item: ${item(it).nome}.`; }
      enfileira(g, { titulo: `Concluído: ${m.titulo}`, texto: `${m.carta_conclusao}\n\nRecompensa: +${ouro} ouro, +${xp} xp.${ex}`, tipo: 'historia', quando: 'marco' });
      h.msg(g, `Marco concluído: ${m.titulo}.`);
    }
  }
}

// ---------- ciclo ----------
export function passo(g, dt, h) {
  const s = mi(g), k = g.king;
  if (!s.prologo && g.camp) s.prologo = true;          // v4: a campanha conta a abertura; o prólogo antigo contradizia ela
  if (g.camp && !s.epilogo) s.epilogo = true;
  if (!s.prologo && HISTORIA.prologo.length) { s.prologo = true; for (const p of HISTORIA.prologo) enfileira(g, { titulo: p.titulo, texto: p.texto, tipo: 'historia', quando: 'prologo' }); }
  if (g.vitoria && !s.epilogo && HISTORIA.epilogo_parte1.length) { s.epilogo = true; for (const p of HISTORIA.epilogo_parte1) enfileira(g, { titulo: p.titulo, texto: p.texto, tipo: 'historia', quando: 'epilogo' }); }
  if (k.hp <= 0) return;
  const reg = regionAt(g.world, k.x, k.y); if (reg) s.visitas[reg.id] = true;
  for (const a of s.ativas) { const p = plano(missao(a.id)); if (p.ir && reg && reg.id === missao(a.id).regiao) a.t += dt; }
  s.acc += dt; if (s.acc >= 1) { s.acc = 0; conferir(g, h); checaMarcos(g, h, Math.floor(g.t / 240) + 1); }
}

export const serialize = (g) => mi(g);
export function restaurar(g, d) {
  if (d && typeof d === 'object') { g.mi = { ...novo(), ...d }; }
  else { g.mi = novo(); if (g.t > 240 * 2) { g.mi.prologo = true; } }
}
