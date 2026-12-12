// Economia: povo, empregos, produção diária, comida, impostos, moral, comércio e economia de guerra.
import { RECURSOS, CATALOGO, capacidade } from './refugio.js';

export const IMPOSTOS = [
  { nome: 'Sem imposto', ouro: 0, moral: 2 },
  { nome: 'Baixo', ouro: 1, moral: 0 },
  { nome: 'Médio', ouro: 2, moral: -3 },
  { nome: 'Alto', ouro: 4, moral: -8 },
];
export const COME_POR_DIA = 2;                 // comida por camponês por dia
export const ALOJA_FORTE = 4;                  // o forte abriga 4
export const ALOJA_CASA = 4;
const FATOR_ESTACAO = {                         // [Primavera, Verão, Outono, Inverno]
  comida: [1.0, 1.2, 1.4, 0.1], madeira: [1, 1, 1, 0.7], pedra: [1, 1, 1, 0.8], ferro: [1, 1, 1, 0.8],
};
export const PRECO_BASE = { madeira: 1, pedra: 2, comida: 1.5, ferro: 5 };   // ouro por unidade

export function iniciarEconomia(g) {
  g.pop = 4; g.moral = 60; g.imposto = 1; g.guerra = false; g.fome = 0;
  g.precos = { madeira: 1, pedra: 2, comida: 1.5, ferro: 5 };
  g.relatorio = { dia: 0, linhas: ['O reino começou. O relatório aparece amanhã de manhã.'] };
  g.diaEco = 0;
}

export const alojamento = (g) => ALOJA_FORTE + g.constr.filter((b) => b.tipo === 'casa').length * ALOJA_CASA;
export const empregados = (g) => g.constr.reduce((s, b) => s + (b.trab || 0), 0);
export const ocioso = (g) => Math.max(0, g.pop - empregados(g));
export const produtores = (g) => g.constr.filter((b) => CATALOGO[b.tipo].trabalho);

export function atribuir(g, id, delta) {
  const b = g.constr.find((x) => x.id === id); if (!b) return false;
  const v = CATALOGO[b.tipo].trabalho; if (!v) return false;
  const novo = (b.trab || 0) + delta;
  if (novo < 0 || novo > v.vagas) return false;
  if (delta > 0 && ocioso(g) < delta) return false;
  b.trab = novo; return true;
}

export function definirImposto(g, n) { g.imposto = Math.max(0, Math.min(IMPOSTOS.length - 1, n)); }
export function definirGuerra(g, ligada) {
  if (ligada && g.moral < 25) return 'Moral baixa demais para a economia de guerra.';
  g.guerra = !!ligada; return null;
}

export const FESTA_CUSTO = { ouro: 40, comida: 10 }, FESTA_ESPERA = 5;
export function festa(g, dia, msg) {
  if (!g.constr.some((b) => b.tipo === 'taverna')) return 'Construa uma Taverna para dar festas.';
  if (g.festaDia !== undefined && dia - g.festaDia < FESTA_ESPERA) return `O povo ainda está cansado da última festa. Espere mais ${FESTA_ESPERA - (dia - g.festaDia)} dia(s).`;
  if (g.estoque.ouro < FESTA_CUSTO.ouro || g.estoque.comida < FESTA_CUSTO.comida) return `Uma festa custa ${FESTA_CUSTO.ouro} de ouro e ${FESTA_CUSTO.comida} de comida.`;
  g.estoque.ouro -= FESTA_CUSTO.ouro; g.estoque.comida -= FESTA_CUSTO.comida; g.festaDia = dia; g.moral = Math.min(100, g.moral + 15); g.fama = (g.fama || 0) + 3;
  msg(g, 'FESTA na taverna! O povo canta o seu nome. +15 de moral, +3 de fama.'); return null;
}
export function mercado(g) { return g.constr.some((b) => b.tipo === 'mercado'); }
export function precoCompra(g, r) { return Math.max(1, Math.round(g.precos[r] * 1.6 * 10) / 10); }
export function precoVenda(g, r) { return Math.max(0.5, Math.round(g.precos[r] * 0.8 * 10) / 10); }
export function comprar(g, r, qtd) {
  if (!mercado(g)) return 'Você precisa de um Mercado.';
  const custo = Math.ceil(precoCompra(g, r) * qtd);
  if (g.estoque.ouro < custo) return `Faltam ${custo - g.estoque.ouro} de ouro.`;
  if (g.estoque[r] + qtd > capacidade(g)) return 'Sem espaço no estoque.';
  g.estoque.ouro -= custo; g.estoque[r] += qtd; return null;
}
export function vender(g, r, qtd) {
  if (!mercado(g)) return 'Você precisa de um Mercado.';
  if (g.estoque[r] < qtd) return 'Você não tem isso tudo.';
  const ganho = Math.floor(precoVenda(g, r) * qtd);
  if (g.estoque.ouro + ganho > capacidade(g)) return 'Sem espaço para tanto ouro no estoque.';
  g.estoque[r] -= qtd; g.estoque.ouro += ganho; return null;
}

function moraliza(g, d) { g.moral = Math.max(0, Math.min(100, g.moral + d)); }

// Roda 1x por dia, de manhã. Retorna as linhas do relatório.
export function tickDia(g, dia, estacao, rnd = Math.random) {
  const L = []; const cap = capacidade(g);
  const fm = g.moral >= 50 ? 1 : g.moral >= 30 ? 0.8 : 0.55;           // moral baixa corta produção
  const fg = g.guerra ? 1.25 : 1;
  const nova = {};
  for (const b of produtores(g)) {
    const v = CATALOGO[b.tipo].trabalho; if (!b.trab) continue;
    const bonus = v.rec === 'comida' ? 1 : fg;                          // economia de guerra: +25% nas matérias de guerra
    const q = Math.floor(b.trab * v.taxa * FATOR_ESTACAO[v.rec][estacao] * fm * bonus * (b.hp / b.hpMax > 0.5 ? 1 : 0.6));
    nova[v.rec] = (nova[v.rec] || 0) + q;
  }
  for (const [r, q] of Object.entries(nova)) {
    const antes = g.estoque[r]; g.estoque[r] = Math.min(cap, antes + q);
    L.push(`+${g.estoque[r] - antes} ${r}` + (g.estoque[r] - antes < q ? ' (estoque cheio, perdeu ' + (q - (g.estoque[r] - antes)) + ')' : ''));
  }
  // comida
  const consumo = Math.ceil((g.pop * COME_POR_DIA + (g.soldados && !(g.invasao && g.invasao.fase === 'marcha') ? g.soldados.length * 3 : 0)) * (g.guerra ? 1.3 : 1) * (estacao === 3 ? 1.2 : 1));
  if (g.estoque.comida >= consumo) { g.estoque.comida -= consumo; g.fome = 0; L.push(`-${consumo} comida (${g.pop} pessoas${g.soldados && g.soldados.length ? ' e ' + g.soldados.length + ' soldados' : ''} comeram)`); moraliza(g, 1); }
  else {
    const faltou = consumo - g.estoque.comida; g.estoque.comida = 0; g.fome++;
    L.push(`FOME: faltaram ${faltou} de comida!`); moraliza(g, -12);
    if (g.fome >= 2 && g.pop > 1) { g.pop--; L.push('Alguém morreu de fome. A população caiu.'); const sobra = empregados(g) - g.pop; if (sobra > 0) tiraTrabalhadores(g, sobra); }
  }
  // impostos
  const im = IMPOSTOS[g.imposto]; let ouro = im.ouro * g.pop, dm = im.moral;
  if (g.guerra) { ouro = Math.ceil(ouro * 1.5) + g.pop; dm -= 4; }
  if (ouro > 0) { const antes = g.estoque.ouro; g.estoque.ouro = Math.min(cap, antes + ouro); L.push(`+${g.estoque.ouro - antes} ouro de impostos (${im.nome}${g.guerra ? ', guerra' : ''})`); }
  moraliza(g, dm);
  { const tv = Math.min(2, g.constr.filter((b) => b.tipo === 'taverna').length); if (tv) { moraliza(g, 3 * tv); L.push(`A taverna alegra o povo (+${3 * tv} de moral).`); } }
  // moral tende a voltar ao meio e cai se houver gente sem casa
  moraliza(g, (55 - g.moral) * 0.05);
  if (g.pop > alojamento(g)) { moraliza(g, -3); L.push('Gente sem casa: construa mais casas.'); }
  // chegada / fuga de gente
  if (g.moral >= 40 && g.pop < alojamento(g) && g.estoque.comida >= g.pop * 3) { g.pop++; L.push('Um camponês chegou ao reino.'); }
  if (g.moral < 15 && g.pop > 1) { g.pop--; L.push('Um camponês fugiu: a moral está péssima.'); const sobra = empregados(g) - g.pop; if (sobra > 0) tiraTrabalhadores(g, sobra); }
  // economia de guerra não aguenta para sempre
  if (g.guerra && (g.moral < 15 || g.estoque.comida <= 0)) { g.guerra = false; L.push('A economia de guerra COLAPSOU: o povo não aguentou. Voltou ao normal.'); }
  // mercado: preços variam
  for (const r of Object.keys(g.precos)) { const alvo = PRECO_BASE[r]; g.precos[r] = Math.max(alvo * 0.6, Math.min(alvo * 1.6, g.precos[r] + (alvo - g.precos[r]) * 0.2 + (rnd() - 0.5) * alvo * 0.3)); g.precos[r] = Math.round(g.precos[r] * 100) / 100; }
  g.relatorio = { dia, linhas: L };
  return L;
}

function tiraTrabalhadores(g, n) {
  for (const b of g.constr) { while (n > 0 && (b.trab || 0) > 0) { b.trab--; n--; } }
}

export function serialize(g) { return { pop: g.pop, moral: g.moral, imposto: g.imposto, guerra: g.guerra, fome: g.fome, precos: g.precos, relatorio: g.relatorio, diaEco: g.diaEco }; }
export function restaurar(g, s) { if (s) Object.assign(g, s); }
