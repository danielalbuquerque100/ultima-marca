// Ferramentas feitas pelo próprio rei. Sem elas a coleta é lenta; a picareta é obrigatória nas montanhas.
export const FERRAM = {
  machado: { nome: 'Machado', icone: '🪓', niveis: [
    null,
    { nome: 'Machado de madeira', custo: { madeira: 8 }, desc: 'Corta madeira mais de 2x mais rápido.' },
    { nome: 'Machado de ferro', custo: { madeira: 10, ferro: 4 }, desc: 'Corta madeira quase 4x mais rápido que com as mãos.' },
  ] },
  picareta: { nome: 'Picareta', icone: '⛏️', niveis: [
    null,
    { nome: 'Picareta de pedra', custo: { madeira: 6, pedra: 4 }, desc: 'Quebra pedra mais rápido e libera as montanhas (ferro).' },
    { nome: 'Picareta de ferro', custo: { madeira: 8, ferro: 4 }, desc: 'Minera quase 4x mais rápido que com as mãos.' },
  ] },
};
export const nivel = (g, id) => (g.ferram && g.ferram[id]) || 0;
export function proxima(g, id) { return FERRAM[id].niveis[nivel(g, id) + 1] || null; }
export function fazer(g, id) {
  const p = proxima(g, id); if (!p) return 'Já está no melhor nível.';
  for (const [r, v] of Object.entries(p.custo)) if ((g.estoque[r] || 0) < v) return `Falta ${r} no estoque (precisa de ${v}). Colete e guarde no refúgio.`;
  for (const [r, v] of Object.entries(p.custo)) g.estoque[r] -= v;
  g.ferram[id] = nivel(g, id) + 1; return null;
}
