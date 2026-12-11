// "Próximo objetivo": lê o estado do jogo e diz o melhor passo agora, e COMO fazer.
// Alertas urgentes (fome, ataque) passam na frente; depois vêm as 4 trilhas livres.
import { CATALOGO, NOMES_REC } from './refugio.js';

const tem = (g, tipo) => g.constr.filter((b) => b.tipo === tipo).length;
const falta = (g, tipo) => {
  const c = CATALOGO[tipo].custo, f = [];
  for (const [r, v] of Object.entries(c)) if (g.estoque[r] < v) f.push(`${v - g.estoque[r]} ${NOMES_REC[r].toLowerCase()}`);
  return f;
};
// passo de construção: "Construa X" ou "Junte N de Y para construir X"
const passoConstruir = (g, tipo, porque) => {
  const f = falta(g, tipo);
  const nome = CATALOGO[tipo].nome.toLowerCase();
  if (!f.length) return `Construa ${/^[aeiou]/i.test(nome) ? 'um' : 'uma'} ${nome} (aba Construir). ${porque}`;
  const ondeJuntar = f.some((x) => /madeira/.test(x)) ? 'Madeira: segure Coletar de frente para uma árvore.' : 'Pedra: segure Coletar nas colinas (terreno cinza).';
  return `Para construir ${nome} faltam ${f.join(' e ')}. ${ondeJuntar} ${porque}`;
};

export function proximoObjetivo(g, ctx) {
  const dia = ctx.dia, est = ctx.estacao;
  const soldados = g.soldados.length, torres = tem(g, 'torre');
  const postos = g.barao.postos.filter((p) => p.tomado).length;
  const ruinasUsadas = g.magia.ruinas.filter((r) => r.usada).length;
  const alertas = [];

  // ---- urgências ----
  const perto = g.ents.filter((e) => e.partida && !e.fuga).length;
  if (perto) alertas.push({ trilha: 'ALERTA', texto: `Tropas do Barão na ilha (${perto}). Proteja o estoque e os prédios; mate saqueadores antes que fujam.`, prog: null });
  const consumo = (g.pop || 4) + soldados * 3;
  if (g.estoque.comida < consumo * 2) alertas.push({ trilha: 'ALERTA', texto: `Comida acabando (${g.estoque.comida}). Tenha uma fazenda com trabalhadores (aba Reino) e guarde comida: faltar comida mata gente.`, prog: null });
  if (est === 'Outono' && g.estoque.comida < consumo * 15) alertas.push({ trilha: 'ALERTA', texto: 'O inverno vem aí e nada cresce nele. Estoque de comida abaixo do ideal.', prog: null });
  if (g.magia.corrupcao >= 60) alertas.push({ trilha: 'ALERTA', texto: `Corrupção alta (${Math.round(g.magia.corrupcao)}). Evite feitiços e durma no refúgio para limpar.`, prog: null });

  // ---- trilhas ----
  const trilhas = [];
  // REINO
  let reino;
  if (!tem(g, 'serraria')) reino = passoConstruir(g, 'serraria', 'Ela corta madeira todo dia sem você precisar.');
  else if (tem(g, 'casa') < 1) reino = passoConstruir(g, 'casa', 'Mais casas, mais camponeses trabalhando.');
  else if (!tem(g, 'pedreira')) reino = passoConstruir(g, 'pedreira', 'Pedra dá torres e muralhas.');
  else if (torres < 2) reino = passoConstruir(g, 'torre', `Torres atiram sozinhas (${torres}/2). Ponha uma na entrada do refúgio.`);
  else if (!tem(g, 'quartel')) reino = passoConstruir(g, 'quartel', 'É onde você recruta soldados.');
  else if (!tem(g, 'armazem')) reino = passoConstruir(g, 'armazem', 'Seu estoque está limitado a 100 de cada recurso.');
  else if (!tem(g, 'mina')) reino = passoConstruir(g, 'mina', 'Ferro para a forja e para o portão.');
  else if (!tem(g, 'forja')) reino = passoConstruir(g, 'forja', 'Melhora armas e armaduras dos soldados.');
  else if (!tem(g, 'mercado')) reino = passoConstruir(g, 'mercado', 'Compre e venda recursos.');
  else reino = 'Reino sólido. Ponha mais casas e torres, e ajuste os impostos na aba Reino.';
  const marcosReino = ['serraria', 'casa', 'pedreira', 'quartel', 'armazem', 'mina', 'forja', 'mercado'].filter((t) => tem(g, t)).length + Math.min(2, torres);
  trilhas.push({ trilha: 'REINO', texto: reino, prog: marcosReino / 10 });

  // GUERRA
  let guerra, pg;
  if (!tem(g, 'quartel')) { guerra = 'Primeiro construa um quartel (trilha Reino).'; pg = 0; }
  else if (soldados < 4) { guerra = `Recrute soldados na aba Exército (${soldados}/4). Eles comem 3 de comida por dia: confira o estoque.`; pg = soldados / 12; }
  else if (postos < 1) { guerra = 'Tome um posto do Barão (aba Barão, ponto vermelho no mapa). O mais perto é o Posto da Estrada. Leve o exército e fique 4 segundos no centro depois de matar a guarnição.'; pg = 0.33 + 0.0; }
  else if (postos < g.barao.postos.length) { guerra = `Postos tomados: ${postos}/${g.barao.postos.length}. Cada um corta a renda do Barão. Veja a aba Barão.`; pg = 0.4 + 0.4 * postos / g.barao.postos.length; }
  else if (!g.invasao) { guerra = 'Com a renda dele cortada, abra a Sala de Guerra (aba Guerra) e prepare a marcha ao Porto Grilhão.'; pg = 0.85; }
  else if (g.invasao.fase === 'preparo') { guerra = 'Sala de Guerra: junte tropas e suprimentos e dê a ordem de marchar.'; pg = 0.9; }
  else { guerra = 'A marcha está em andamento: lidere o ataque ao Barão no Porto Grilhão.'; pg = 0.95; }
  trilhas.push({ trilha: 'GUERRA', texto: guerra, prog: pg });

  // MAGIA
  let magia;
  if (!ruinasUsadas) magia = 'Procure uma ruína roxa que brilha (Círculo de Pedras na Floresta Corvina é a mais perto). Segure Coletar por 3 s para absorver essência e aprender um feitiço.';
  else if (ruinasUsadas < g.magia.ruinas.length) magia = `Ruínas absorvidas: ${ruinasUsadas}/${g.magia.ruinas.length}. A próxima fica numa região ainda inexplorada (veja o mapa).`;
  else magia = 'Toda a essência da ilha foi colhida. Use-a com sabedoria.';
  trilhas.push({ trilha: 'MAGIA', texto: magia, prog: ruinasUsadas / g.magia.ruinas.length });

  // ILHA
  const vistas = g.magia.ruinas.filter((r) => r.vista).length;
  let ilha = vistas < g.magia.ruinas.length ? 'Explore a ilha: Vale Dourado a leste, Floresta Corvina ao norte, Colinas de Ferro e o Monte do Mosteiro mais longe. Leve armas e volte antes de anoitecer. Quatro chefes opcionais guardam armas únicas (Floresta Corvina, Colinas de Ferro, Pântano de Cinza, Costa dos Náufragos): só os enfrente com soldados e equipamento.' : 'A ilha está mapeada. O que falta é o Barão.';
  trilhas.push({ trilha: 'ILHA', texto: ilha, prog: (vistas + postos) / (g.magia.ruinas.length + g.barao.postos.length) });

  // escolha da principal: alerta > primeira trilha com algo a fazer, por dia
  let principal = alertas[0];
  if (!principal) {
    const ordem = dia <= 3 ? ['REINO', 'ILHA', 'GUERRA', 'MAGIA'] : dia <= 8 ? ['REINO', 'GUERRA', 'MAGIA', 'ILHA'] : ['GUERRA', 'REINO', 'MAGIA', 'ILHA'];
    principal = trilhas.find((t) => t.trilha === ordem[0]);
  }
  return { principal, alertas, trilhas };
}
