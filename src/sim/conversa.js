// Conversa com o povo: toque no botão "Conversar" perto de qualquer aldeão, morador de vila ou soldado.
// Não é inteligência artificial: são falas escritas, escolhidas pelo que está acontecendo no seu reino.
import { enfileira } from './missoes.js';
import { regionAt } from './world.js';
import { REINOS_DEF } from './reinos.js';

const NOMES_H = ['Tomás', 'Bento', 'Aldo', 'Gil', 'Osmar', 'Ivo', 'Rui', 'Caio', 'Dório', 'Evaristo', 'Lauro', 'Mateus'];
const NOMES_M = ['Helena', 'Marta', 'Inês', 'Berta', 'Olga', 'Nina', 'Clara', 'Edna', 'Lúcia', 'Rosa', 'Sofia', 'Tânia'];
const nomeDe = (a) => ((a.tipo === 'aldeoa' ? NOMES_M : NOMES_H)[Math.abs(a.id | 0) % 12]);

export function npcPerto(g, raio = 2.6) {
  let melhor = null, bd = raio;
  const k = g.king;
  const cand = [...g.aldeoes, ...(g.viajantes || []).filter((a) => a.hp > 0), ...g.soldados, ...g.vilas.filter((v) => v.estado !== 'hostil').flatMap((v) => v.gente.map((a) => ({ ...a, _vila: v })))];
  for (const a of cand) { const d = Math.hypot(a.x - k.x, a.y - k.y); if (d < bd) { bd = d; melhor = a; } }
  return melhor;
}

const dirDe = (g, r) => { const dx = r.x - g.king.x, dy = r.y - g.king.y; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'leste' : 'oeste') : (dy > 0 ? 'sul' : 'norte'); };

function falas(g, a) {
  const L = [];
  const dia = Math.floor(g.t / 240) + 1;
  const reg = regionAt(g.world, a.x, a.y).nome;
  const rei = g.reinos.filter((r) => !r.derrotado);
  const rival = rei.length ? rei[(a.id | 0) % rei.length] : null;
  const v = a._vila;
  if (a.tipo === 'aldeao' || a.tipo === 'aldeoa') {
    L.push(`Dia ${dia} e ainda estamos de pé, majestade. Cada telhado novo me dá mais coragem.`);
    if (g.estoque.comida < 20) L.push('A despensa está quase vazia. Sem fazenda funcionando, o inverno vai ser cruel.');
    else L.push('Comida tem. Mas quem trabalha na fazenda precisa de proteção quando escurece.');
    if (!g.constr.some((b) => b.tipo === 'quartel')) L.push('Dizem que um quartel faria bem. Soldado treinado afasta bandido.');
    if (g.soldados.length === 0) L.push('Majestade, não temos nem um soldado. Se vierem à noite, só temos o senhor.');
    if (!g.constr.some((b) => b.tipo === 'torre')) L.push('Uma torre perto da fazenda salvaria muita gente.');
    L.push('Fujo para o forte quando vejo inimigo. Foi o que me ensinaram, e estou vivo por isso.');
    if (rival) L.push(`Um viajante contou que ${rival.senhor} está juntando tropas, rumo ${dirDe(g, rival)}. Não gosto disso.`);
    // humor do povo: o que eles dizem depende de como o reino anda
    if (g.moral < 30) L.unshift('Majestade, o povo anda com medo. Perder muro e casa assusta. Precisamos de uma vitória.', 'Há quem fale em ir embora do reino. Dê um motivo para ficarmos.');
    else if (g.moral >= 70) L.unshift('O povo está feliz, majestade! Há quem cante na fazenda ao amanhecer.', 'Sinto orgulho de viver aqui. Seu reino é o mais seguro da ilha.');
    if (g.perdasCerco > 0) L.push(`Ainda lembro de quando caíram ${g.perdasCerco} construções no ataque. Construa mais torres, por favor.`);
    if ((g.fama || 0) >= 15) L.push('Dizem por aí que o senhor é um herói. Os viajantes só falam do seu nome.');
    if (g.pedidos && g.pedidos.ativos.length) L.push(`Ouvi dizer que o senhor aceitou o pedido "${g.pedidos.ativos[0].titulo}". Que os deuses o acompanhem.`);
    if (g.escudeiro) L.push(`O ${g.escudeiro.nome} trabalha muito, majestade. Parece incansável, e luta bem para um escudeiro.`);
    L.push('Muros ajudam. Brutamontes quebram, mas um portão bem guardado segura os bandidos comuns.');
  }
  if (a.viajante) {
    L.push(`Sou ${a.nome}, ${a.papel.toLowerCase()}. Ando de vila em vila e vejo de tudo, majestade.`);
    const ba = (g.baus || []).filter((b) => !b.aberto); const b = ba.length ? ba[(a.id | 0) % ba.length] : null;
    if (b) L.push(`Escutei que há um baú esquecido para o lado ${dirDe(g, b)}, a uns ${Math.round(Math.hypot(b.x - g.king.x, b.y - g.king.y))} passos. Mas bandidos rondam.`);
    L.push((g.fama || 0) <= -8 ? 'Falam mal do senhor por aí. Dizem que assalta viajante. Não faça isso comigo, por favor.' : 'Falam bem do senhor nas estradas. Continue assim e as vilas te recebem de braços abertos.');
    if (rival) L.push(`Cruzei com tropas de ${rival.nome}, rumo ${dirDe(g, rival)}. Estão afiando as lâminas.`);
    L.push(`Nas vilas aliadas o povo manda ouro e comida todo dia. Eu levo e trago as notícias.`);
  }
  if (v) {
    L.push(`Aqui é ${v.nome}. ${v.estado === 'neutra' ? 'Ainda não escolhemos lado. Um bom aliado, com uma moeda e um aperto de mão, muda isso.' : 'Somos seus aliados, majestade. Mandamos o que podemos todo dia.'}`);
    const ham = g.vilas.find((q) => q.estado === 'hostil');
    if (ham) L.push(`Bandidos tomaram ${ham.nome}, rumo ${dirDe(g, ham)}. Quem libertar aquele povo ganha um amigo para sempre.`);
    if (rival) L.push(`O ${rival.nome} cobra tributo de quem passa. Quem se alia a ele é engolido.`);
  }
  if (a.tipo && !['aldeao', 'aldeoa'].includes(a.tipo) && !v) {
    L.push('Às ordens, majestade. Diga "atacar" e vou à frente.');
    L.push('Soldo em dia, espada afiada. Não nos deixe sem ouro, ou a fila de deserção anda rápido.');
    L.push('Prefiro lutar perto do forte e das torres. Longe dele, cada vez mais cai um dos nossos.');
    if (rival) L.push(`Ouvi no acampamento: ${rival.senhor} tem uma guarda forte, mas ninguém é invencível com um exército bem pago.`);
  }
  L.push(`Estamos em ${reg}. Cuidado com bichos e bandidos fora do refúgio, ficam piores a cada dia.`);
  L.push(`Dizem que só quem derrubar ${REINOS_DEF.length + 1} senhores abre a Névoa. Eu rezo pelo senhor, majestade.`);
  return L;
}

export function falar(g, a) {
  g.conversas = (g.conversas || 0) + 1;
  const L = falas(g, a);
  const nome = a.nome || nomeDe(a);
  const papel = a.viajante ? a.papel : a._vila ? `Morador de ${a._vila.nome}` : (a.tipo === 'aldeao' || a.tipo === 'aldeoa') ? (a.tipo === 'aldeoa' ? 'Aldeã do seu reino' : 'Aldeão do seu reino') : 'Soldado do seu reino';
  let i = ((a.id | 0) * 7 + g.conversas) % L.length;
  if (a.viajante) {   // viajante vende um "mapa do tesouro": revela o baú fechado mais próximo no mapa
    const ba = (g.baus || []).filter((b) => !b.aberto && !b.revelado).sort((p, q) => Math.hypot(p.x - g.king.x, p.y - g.king.y) - Math.hypot(q.x - g.king.x, q.y - g.king.y));
    if (ba[0]) { ba[0].revelado = true; L.unshift(`Tome, majestade: marquei um tesouro no seu mapa (ponto dourado), a uns ${Math.round(Math.hypot(ba[0].x - g.king.x, ba[0].y - g.king.y))} passos daqui. Cuidado com quem o guarda.`); i = 0; }
  }
  enfileira(g, { titulo: `${nome} (${papel})`, texto: `"${L[i]}"`, tipo: 'conversa', quando: 'conversa' });
  return nome;
}
