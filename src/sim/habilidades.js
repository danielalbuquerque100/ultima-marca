// Habilidades do rei: cada nível dá 1 ponto. Escolha como ficar mais forte.
export const HAB = {
  forca:   { nome: 'Força',     icone: '⚔️', desc: '+3 de dano por ponto.',                         max: 10 },
  vigor:   { nome: 'Vigor',     icone: '❤️', desc: '+15 de vida máxima por ponto.',                 max: 10 },
  folego:  { nome: 'Fôlego',    icone: '💨', desc: '+10 de fôlego por ponto (mais esquivas).',      max: 8 },
  sorte:   { nome: 'Sorte',     icone: '🍀', desc: '+12% de ouro em baús e saques por ponto.',      max: 8 },
  carga:   { nome: 'Mochila',   icone: '🎒', desc: '+10 de carga por ponto (menos viagens ao refúgio).', max: 8 },
  lider:   { nome: 'Liderança', icone: '🚩', desc: 'Seus soldados causam +8% de dano por ponto.',   max: 8 },
};
export function hab(g) { const k = g.king; if (!k.hab) { k.hab = { forca: 0, vigor: 0, folego: 0, sorte: 0, lider: 0, carga: 0 }; k.pontos = 0; k.pontosGanhos = 0; } if (k.hab.carga == null) k.hab.carga = 0; return k.hab; }
export const pontosLivres = (g) => { hab(g); const gastos = Object.values(g.king.hab).reduce((a, b) => a + b, 0); return Math.max(0, (g.king.nivel - 1) - gastos); };
export function gastar(g, id) {
  const h = hab(g), H = HAB[id]; if (!H) return 'Habilidade desconhecida.';
  if (pontosLivres(g) < 1) return 'Sem pontos. Suba de nível para ganhar mais.';
  if ((h[id] || 0) >= H.max) return 'Essa habilidade já está no máximo.';
  h[id] = (h[id] || 0) + 1; const k = g.king;
  if (id === 'forca') k.dano += 3; if (id === 'vigor') { k.hpMax += 15; k.hp += 15; } if (id === 'folego') k.stamMax += 10;
  return null;
}
export const bonusSorte = (g) => (1 + 0.12 * (g.king.hab ? g.king.hab.sorte : 0)) * (1 + ((g.loot ? Object.values(g.loot.eq).reduce((s, it) => s + (it ? it.afs.filter((a) => a.id === 'sorte').reduce((q, a) => q + a.v, 0) : 0), 0) : 0)) / 100);
export const bonusLider = (g) => 1 + 0.08 * (g.king.hab ? g.king.hab.lider : 0);
