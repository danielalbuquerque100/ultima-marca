// v4.1: bestiário e caçada do dia.
// Bestiário: cada tipo de inimigo abatido conta. Em 25, 100 e 300 abates o rei fica +5% mais forte contra ele e ganha ouro.
// Caçada do dia: todo amanhecer, um pedido de caça que combina com a região onde o rei está.
export const DEGRAUS = [25, 100, 300];
export const grau = (g, tipo) => { const n = (g.best && g.best.abates[tipo]) || 0; return DEGRAUS.filter((d) => n >= d).length; };
export const bonusContra = (g, tipo) => 1 + 0.05 * grau(g, tipo);

export function iniciar(g) { g.best = { abates: {}, caca: null, diaCaca: 0, feitas: 0 }; }

const POR_NIVEL = (nv) => nv < 6 ? ['lobo', 'bandido'] : nv < 12 ? ['bandido', 'nomade', 'cultista', 'minerador'] : nv < 20 ? ['soldado', 'cultista', 'cacador', 'brutamontes'] : ['soldado', 'cacador', 'brutamontes'];

export function aoAbate(g, e, h) {
  if (!g.best || !e || e.civil || !e.tipo) return; const t = e.tipo, B = g.best;
  const antes = grau(g, t); B.abates[t] = (B.abates[t] || 0) + 1; const depois = grau(g, t);
  if (depois > antes) { const ouro = 25 * depois * depois; g.estoque.ouro = Math.min(h.capacidade(g), g.estoque.ouro + ouro); h.msg(g, `Bestiário: ${DEGRAUS[depois - 1]} ${h.nome(t)} abatidos! Agora você causa +${5 * depois}% de dano neles (+${ouro} ouro).`); h.som(g, 'nivel'); }
  const c = B.caca;
  if (c && !c.feita && c.tipo === t) {
    c.n++; if (c.n >= c.alvo) { c.feita = true; B.feitas++; g.estoque.ouro = Math.min(h.capacidade(g), g.estoque.ouro + c.ouro); h.ganhaXp(g, c.xp); h.msg(g, `Caçada do dia cumprida: ${c.alvo} ${h.nome(t)}! +${c.ouro} ouro e +${c.xp} xp.`); h.som(g, 'moeda'); }
    else if (c.n % 3 === 0) h.msg(g, `Caçada: ${c.n}/${c.alvo} ${h.nome(t)}.`);
  }
}

export function passo(g, dia, h) {
  const B = g.best; if (!B || B.diaCaca === dia) return; B.diaCaca = dia;
  if (dia < 2) return;
  const nv = Math.max(h.nivelZona(g, g.king.x, g.king.y), Math.min(g.king.nivel, 26)), op = POR_NIVEL(nv), tipo = op[Math.floor(g.rnd() * op.length)];
  B.caca = { tipo, n: 0, alvo: 8 + Math.floor(nv / 2), ouro: 30 + nv * 6, xp: 50 + nv * 20, feita: false, dia };
  h.msg(g, `Nova caçada do dia: abata ${B.caca.alvo} ${h.nome(tipo)}. Prêmio: ${B.caca.ouro} ouro e ${B.caca.xp} xp. (aba Caça)`);
}

export const serialize = (g) => g.best || null;
export function restaurar(g, s) { if (!s || !g.best) return; g.best.abates = s.abates || {}; g.best.caca = s.caca || null; g.best.diaCaca = s.diaCaca || 0; g.best.feitas = s.feitas || 0; }
