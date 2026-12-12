// Pedidos das vilas: cada vila aliada ou libertada oferece um pedido novo por dia. Aceite até 3.
export const MAX_ATIVOS = 3;
const REC = ['madeira', 'pedra', 'comida'];
export const NOME_REC = { madeira: 'madeira', pedra: 'pedra', comida: 'comida' };
export function iniciar(g) { g.pedidos = { ativos: [], feitos: 0, prox: 1 }; }
const dia = (g) => Math.floor(g.t / 240) + 1;
const h = (a, b, c) => { let x = (a * 374761393 + b * 668265263 + c * 2147483647) >>> 0; x = ((x ^ (x >>> 13)) * 1274126177) >>> 0; return (x ^ (x >>> 16)) >>> 0; };
export const vilaAmiga = (v) => v.estado === 'aliada' || v.estado === 'liberta';
export function oferta(g, vi) {
  const v = g.vilas[vi]; if (!v || !vilaAmiga(v)) return null;
  const d = dia(g), r = h(vi + 1, d, g.seed || 1), n = g.king.nivel;
  if (g.pedidos.ativos.some((p) => p.vila === vi && p.dia === d)) return null;     // já aceitou o de hoje
  if ((g.pedidos.feitoHoje || {})[vi] === d) return null;
  const tipo = ['abate', 'entrega', 'bau'][r % 3];
  if (tipo === 'abate') { const meta = 4 + Math.floor(n / 2); return { vila: vi, dia: d, tipo, meta, titulo: `Caçada perto de ${v.nome}`, texto: `Derrote ${meta} inimigos. Os caminhos ao redor de ${v.nome} estão perigosos.`, premio: { ouro: 20 + meta * 5, xp: 25 + meta * 6, fama: 2 } }; }
  if (tipo === 'bau') return { vila: vi, dia: d, tipo, meta: 1, titulo: `Tesouro perdido`, texto: `Um velho de ${v.nome} jura que há um baú escondido por aí. Abra qualquer baú do mundo e traga a notícia.`, premio: { ouro: 40 + n * 4, xp: 40 + n * 5, fama: 2 } };
  const rec = REC[(r >> 3) % 3], meta = 10 + n * 2; return { vila: vi, dia: d, tipo, rec, meta, titulo: `Suprimentos para ${v.nome}`, texto: `A vila precisa de ${meta} de ${rec}. Entregue do seu estoque do refúgio.`, premio: { ouro: 15 + meta * 3, xp: 20 + meta * 3, fama: 3 } };
}
export function ofertasPerto(g, raio = 9) { const k = g.king, o = []; g.vilas.forEach((v, i) => { if (Math.hypot(v.x - k.x, v.y - k.y) <= raio) { const of = oferta(g, i); if (of) o.push(of); } }); return o; }
export function aceitar(g, of, msg) {
  if (g.pedidos.ativos.length >= MAX_ATIVOS) return `Você já tem ${MAX_ATIVOS} pedidos. Termine ou abandone um.`;
  g.pedidos.ativos.push({ id: g.pedidos.prox++, ...of, prog: 0 }); msg(g, `Pedido aceito: ${of.titulo}.`); return null;
}
export function abandonar(g, id) { g.pedidos.ativos = g.pedidos.ativos.filter((p) => p.id !== id); }
function concluir(g, p, hk) {
  g.pedidos.ativos = g.pedidos.ativos.filter((x) => x.id !== p.id); g.pedidos.feitos++; (g.pedidos.feitoHoje = g.pedidos.feitoHoje || {})[p.vila] = p.dia;
  hk.ganhaOuro(g, p.premio.ouro); hk.ganhaXp(g, p.premio.xp); g.fama = (g.fama || 0) + p.premio.fama;
  hk.msg(g, `PEDIDO CUMPRIDO: ${p.titulo}! +${p.premio.ouro} ouro, +${p.premio.xp} xp, +${p.premio.fama} fama.`); hk.fx(g, g.king.x, g.king.y - 2, '📜 Pedido cumprido', '#ffd24a'); hk.som(g, 'bau');
  if (hk.drop) hk.drop(g, 'comum', hk, 0.5);
}
function avanca(g, tipo, hk) { for (const p of [...g.pedidos.ativos]) if (p.tipo === tipo && p.prog < p.meta) { p.prog++; if (p.prog >= p.meta) concluir(g, p, hk); } }
export const aoAbate = (g, hk) => avanca(g, 'abate', hk);
export const aoBau = (g, hk) => avanca(g, 'bau', hk);
export function entregar(g, id, hk) {
  const p = g.pedidos.ativos.find((x) => x.id === id); if (!p || p.tipo !== 'entrega') return 'Pedido não encontrado.';
  const falta = p.meta - p.prog, tem = g.estoque[p.rec] || 0; if (tem < 1) return `Seu estoque não tem ${p.rec}.`;
  const q = Math.min(falta, tem); g.estoque[p.rec] -= q; p.prog += q; if (p.prog >= p.meta) concluir(g, p, hk); return null;
}
export const serialize = (g) => g.pedidos;
export function restaurar(g, s) { if (s && s.ativos) g.pedidos = s; else iniciar(g); }
