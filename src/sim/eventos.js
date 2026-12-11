// Eventos narrativos (conteúdo do ChatGPT em conteudo/eventos.json): dilemas com 2–3 escolhas e efeitos reais.
// Sorteio uma vez por dia, só entre os que combinam com a situação do reino.
import { RECURSOS, capacidade } from './refugio.js';

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export const CHANCE_DIA = 0.4, CARENCIA = 2;

export function iniciarEventos(g) { g.eventos = { lista: [], usados: [], ultimo: 0, pendente: null, historico: [] }; }
export function definirLista(g, lista) { g.eventos.lista = Array.isArray(lista) ? lista.filter((e) => e && e.id && Array.isArray(e.escolhas) && e.escolhas.length) : []; }

function combina(g, ev, ctx) {
  const est = norm(ctx.estacao);
  if (ev.estacao && ev.estacao !== 'qualquer' && norm(ev.estacao) !== est) return false;
  const tem = (t) => g.constr.some((b) => b.tipo === t);
  const consumo = (g.pop || 4) + g.soldados.length * 3;
  switch (ev.gatilho) {
    case 'fome': return g.estoque.comida < consumo * 4 || g.fome > 0;
    case 'moral_baixa': return g.moral < 40;
    case 'imposto_alto': return g.imposto >= 2;
    case 'guerra': return !!g.guerra || g.barao.raidsEnviados > 0;
    case 'paz': return !g.ents.some((e) => e.partida) && ctx.dia - (g.barao.ultimoRaid || 0) >= 3;
    case 'colheita': return tem('fazenda') && ['verao', 'outono'].includes(est);
    case 'caravana': return ctx.dia >= 5;
    default: return true;           // dia, noite
  }
}

// chamado uma vez por dia (06:00). Devolve o evento sorteado, ou null.
export function sortear(g, ctx, rnd) {
  const E = g.eventos; if (E.pendente || !E.lista.length) return null;
  if (ctx.dia < 3 || ctx.dia - E.ultimo < CARENCIA || rnd() > CHANCE_DIA) return null;
  let cand = E.lista.filter((e) => !E.usados.includes(e.id) && combina(g, e, ctx));
  if (!cand.length) { E.usados = []; cand = E.lista.filter((e) => combina(g, e, ctx)); }       // todos já vistos: recomeça
  if (!cand.length) return null;
  // eventos que combinam com um gatilho específico têm preferência sobre os genéricos
  const esp = cand.filter((e) => e.gatilho !== 'dia' && e.gatilho !== 'noite');
  const pool = esp.length && rnd() < 0.7 ? esp : cand;
  const ev = pool[Math.floor(rnd() * pool.length)];
  E.pendente = ev.id; E.ultimo = ctx.dia; E.usados.push(ev.id);
  return ev;
}

export const eventoPendente = (g) => (g.eventos.pendente ? g.eventos.lista.find((e) => e.id === g.eventos.pendente) || null : null);

// aplica a escolha i do evento pendente; devolve o texto do resultado
export function escolher(g, i, hooks) {
  const ev = eventoPendente(g); if (!ev) return null;
  const esc = ev.escolhas[Math.max(0, Math.min(ev.escolhas.length - 1, i))]; const f = esc.efeitos || {};
  const cap = capacidade(g);
  for (const r of RECURSOS) if (typeof f[r] === 'number' && f[r]) g.estoque[r] = Math.max(0, Math.min(cap, g.estoque[r] + f[r]));
  if (f.moral) g.moral = Math.max(0, Math.min(100, g.moral + f.moral));
  if (f.essencia) g.magia.essencia = Math.max(0, g.magia.essencia + f.essencia);
  if (f.corrupcao) g.magia.corrupcao = Math.max(0, Math.min(100, g.magia.corrupcao + f.corrupcao));
  if (f.reputacao_faccao) { g.reputacao = g.reputacao || {}; for (const [k, v] of Object.entries(f.reputacao_faccao)) g.reputacao[k] = (g.reputacao[k] || 0) + v; }
  g.eventos.pendente = null; g.eventos.historico.unshift({ dia: hooks.dia, titulo: ev.titulo, escolha: esc.texto }); g.eventos.historico.length = Math.min(g.eventos.historico.length, 15);
  const partes = RECURSOS.filter((r) => f[r]).map((r) => `${f[r] > 0 ? '+' : ''}${f[r]} ${r}`);
  if (f.moral) partes.push(`${f.moral > 0 ? '+' : ''}${f.moral} moral`);
  if (f.corrupcao) partes.push(`${f.corrupcao > 0 ? '+' : ''}${f.corrupcao} corrupção`);
  if (f.essencia) partes.push(`${f.essencia > 0 ? '+' : ''}${f.essencia} essência`);
  return { texto: esc.efeito_texto || '', resumo: partes.join(' · ') };
}

export const serialize = (g) => ({ usados: g.eventos.usados, ultimo: g.eventos.ultimo, pendente: g.eventos.pendente, historico: g.eventos.historico, reputacao: g.reputacao || {} });
export function restaurar(g, s) { if (!s) return; Object.assign(g.eventos, { usados: s.usados || [], ultimo: s.ultimo || 0, pendente: s.pendente || null, historico: s.historico || [] }); g.reputacao = s.reputacao || {}; }
