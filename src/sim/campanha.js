// Campanha v4: "A Coroa e a Névoa". Uma história em 5 atos que conduz o jogo do começo ao fim.
// Cada passo tem uma cena de abertura (gente falando com você), um objetivo que obriga a viver o mundo,
// uma cena de conclusão e, às vezes, uma escolha que muda o final.
import { REGIOES, zonaAt } from './world.js';

// ---------------------------------------------------------------- elenco
export const ELENCO = {
  aldric: { nome: 'Aldric', papel: 'Conselheiro da coroa', cor: '#9fb3d9' },
  helena: { nome: 'Helena', papel: 'Intendente do forte', cor: '#e0b96a' },
  marta: { nome: 'Anciã Marta', papel: 'Voz do Vale Dourado', cor: '#d8c25a' },
  roderick: { nome: 'Roderick', papel: 'Capitão sem bandeira', cor: '#c87a5a' },
  ulfgar: { nome: 'Ulfgar, o Corvo', papel: 'Chefe da Companhia dos Corvos', cor: '#6a6a7a' },
  borislav: { nome: 'Mestre Borislav', papel: 'Mineiro das Colinas', cor: '#a0a0aa' },
  morana: { nome: 'Morana', papel: 'Bruxa do Pântano', cor: '#8fc07a' },
  seraphine: { nome: 'Madre Seraphine', papel: 'Abadessa do Mosteiro', cor: '#c9b8e8' },
  edwin: { nome: 'Edwin', papel: 'Espião de capuz cinza', cor: '#8a8a8a' },
  gaerik: { nome: 'Barão Gaerik', papel: 'Senhor de Valmont', cor: '#d05050' },
  hakon: { nome: 'Hakon', papel: 'Chefe do clã da neve', cor: '#cfe3f2' },
  alvar: { nome: 'Alvar', papel: 'O Capitão sem Mar', cor: '#4f8fc0' },
  rei: { nome: 'Você', papel: 'O rei da Última Marca', cor: '#ffe27a' },
  narrador: { nome: '', papel: '', cor: '#e8dcc0' },
};

// ---------------------------------------------------------------- a história
// objetivo: { tipo, ... } ou uma lista deles (todos precisam ser cumpridos)
export const PASSOS = [
  // ===================== ATO I: A ÚLTIMA MARCA (regiões nível 1 a 8)
  {
    id: 'herdeiro', ato: 1, titulo: 'O herdeiro de nada',
    abertura: [
      ['narrador', 'Aldermar já foi uma ilha rica. Então veio a Névoa: navios somem nela, e há duzentos anos ninguém vê o continente. Só um farol abre caminho, no Porto Grilhão, nas mãos do Barão Gaerik de Valmont.'],
      ['narrador', 'Três dias depois do enterro do seu pai, o forte de madeira da Última Marca ainda cheira a fumaça. Restaram doze famílias, um celeiro vazio, um cão velho chamado Brasa... e você.'],
      ['aldric', 'Majestade. Servi seu pai por vinte anos. Sei que o senhor não pediu esta coroa. Mas ela é sua, e o inverno não espera luto.'],
      ['helena', 'Sem comida, a gente vai embora na primeira nevasca. Sem muro, a gente morre antes. Eu cuido das contas. O senhor cuida do resto.'],
      ['aldric', 'Comece pequeno. Um machado, madeira, um teto novo para as famílias. Um rei que corta a própria lenha ganha o respeito que o sangue não dá.'],
    ],
    objetivo: [{ tipo: 'ferramenta', alvo: 'machado', n: 1 }, { tipo: 'construir', alvo: 'casa', n: 1 }],
    texto: 'Faça um machado (aba Ferramentas) e construa uma casa.',
    conclusao: [
      ['helena', 'Quatro famílias dormem num teto novo esta noite. É pouco. Mas é nosso. Fazia tempo que eu não dizia isso.'],
      ['aldric', 'Bom começo. Agora, os rumores: bandidos usando penas de corvo atacam as estradas. E o Vale Dourado, a leste, ficou sem senhor.'],
    ],
    premio: { ouro: 20, xp: 30 },
  },
  {
    id: 'vale', ato: 1, titulo: 'O Vale sem Senhor',
    abertura: [
      ['aldric', 'O Vale Dourado alimentava metade da ilha. Se ele nos jurar lealdade, o inverno deixa de ser uma sentença de morte.'],
      ['helena', 'Leve ouro. Gente com fome não acredita em discurso, acredita em pão.'],
    ],
    objetivo: { tipo: 'aliadas', n: 1 },
    texto: 'Vá ao Vale Dourado (leste) e faça uma vila virar sua aliada.',
    conclusao: [
      ['marta', 'Tenho oitenta invernos, rapaz. Vi três reis passarem por aqui. Todos prometeram. Você foi o primeiro que veio pessoalmente.'],
      ['marta', 'Então escute uma velha: os Corvos não roubam por fome. Alguém paga eles em prata nova. Prata de Valmont. Ou de mais longe.'],
      ['marta', 'E eles pegaram um homem bom. Roderick, um capitão. Está preso no Ninho dos Corvos, na Floresta Corvina, ao norte.'],
    ],
    premio: { ouro: 40, xp: 60 },
  },
  {
    id: 'roderick', ato: 1, titulo: 'Sob as Asas dos Corvos',
    abertura: [
      ['narrador', 'A Floresta Corvina é escura até de dia. Penas negras pregadas nas árvores marcam o território da Companhia.'],
      ['aldric', 'Cuidado, majestade. Lá os bandidos são mais fortes que os da Marca. Leve gente, ou volte quando estiver pronto.'],
    ],
    objetivo: { tipo: 'libertar', vila: 'v_corvos' },
    texto: 'Liberte o Ninho dos Corvos (Floresta Corvina, ao norte).',
    conclusao: [
      ['roderick', 'Dois meses numa jaula de galinha. Eu achava que o próximo rosto que ia ver era o do carrasco.'],
      ['roderick', 'Eu servia o Barão Gaerik. Saí porque vi o que ele faz com quem não paga. Não tenho bandeira. Se o senhor quiser, a minha espada é sua.'],
      ['roderick', 'E digo mais: o líder dos Corvos, Ulfgar, recebe cartas. Vi o selo. Não era o de Valmont. Era um olho dentro de um círculo de fumaça.'],
    ],
    premio: { ouro: 60, xp: 120, companheiro: 'roderick' },
  },
  {
    id: 'ulfgar', ato: 1, titulo: 'O Urso Corvino',
    abertura: [
      ['roderick', 'Ulfgar dorme no coração da floresta, numa toca de ossos. É grande como um urso e luta como um. Não vá cedo demais.'],
      ['aldric', 'Mate o Corvo e os ataques nas estradas acabam. É simples assim, majestade. Não precisa ler cartas de bandido.'],
    ],
    objetivo: { tipo: 'chefe', id: 'ulfgar' },
    texto: 'Derrote Ulfgar, o Corvo, no coração da Floresta Corvina.',
    conclusao: [
      ['ulfgar', 'Ha... você acha que me pagavam pra roubar trigo? Me pagavam pra deixar sua Marca com fome... e fraca... quando ela chegar...'],
      ['narrador', 'No cinto dele, uma carta selada com um olho dentro de um círculo de fumaça. A tinta está borrada. Só dá para ler uma palavra: "Névoa".'],
      ['roderick', 'Quem escreve isso sabe ler e tem prata. Bandido não tem nenhum dos dois. Alguém está mexendo as peças, majestade.'],
    ],
    escolhas: {
      chave: 'carta_ulfgar', pergunta: 'O que fazer com a carta?',
      ops: [
        { texto: 'Mostrar a carta ao conselheiro Aldric', valor: 'aldric', resposta: 'Aldric olha a carta por muito tempo. "Coisa de bandido supersticioso, majestade. Deixe comigo." Ele a guarda no casaco.' },
        { texto: 'Guardar a carta em segredo', valor: 'segredo', resposta: 'Você esconde a carta no forro da armadura. Roderick acena em silêncio. Alguma coisa nesse reino não cheira bem.' },
      ],
    },
    premio: { ouro: 120, xp: 300 },
  },

  // ===================== ATO II: FERRO E CINZA (regiões nível 9 a 15)
  {
    id: 'forja', ato: 2, titulo: 'O Coração da Montanha',
    abertura: [
      ['narrador', 'ATO II: FERRO E CINZA'],
      ['helena', 'A forja precisa de ferro de verdade, não sucata. As Colinas de Ferro, ao norte, têm a melhor mina da ilha. Mas algo vive lá dentro.'],
      ['borislav', 'Um monstro de pedra, majestade. Ironar. Ele acordou quando os homens do Barão abriram o veio fundo. Desde então, quem desce não sobe.'],
    ],
    objetivo: [{ tipo: 'nivel', n: 9 }, { tipo: 'chefe', id: 'ironar' }],
    texto: 'Chegue ao nível 9 e derrote Ironar nas Colinas de Ferro.',
    conclusao: [
      ['borislav', 'Pela barba do meu avô! A mina é livre! O ferro das Colinas é seu, majestade. E eu vou junto: nenhum ferreiro da ilha trabalha como eu.'],
      ['borislav', 'Mas olhe isto. No fundo do veio, alguém gravou o mesmo olho de fumaça. Não fui eu, e o monstro não sabe escrever.'],
    ],
    premio: { ouro: 150, xp: 450, ferro: 30 },
  },
  {
    id: 'morana', ato: 2, titulo: 'A Verdade do Pântano',
    abertura: [
      ['roderick', 'Se tem alguém nesta ilha que entende de olho de fumaça, é a bruxa do Pântano de Cinza, a sudeste. O povo tem medo dela. Eu também.'],
      ['aldric', 'Bruxas mentem, majestade. É o ofício delas. Eu não iria.'],
    ],
    objetivo: { tipo: 'ir', regiao: 'pantano_cinza' },
    texto: 'Encontre a bruxa Morana no Pântano de Cinza (sudeste).',
    conclusao: [
      ['morana', 'Você chegou vivo. Bom sinal. A maioria dos reis manda soldados. Os soldados não voltam.'],
      ['morana', 'Escute com atenção, menino. A Névoa não é tempo ruim. Ela está viva. Come navios, come memórias, come reinos. E alguém está alimentando ela.'],
      ['morana', 'O farol do Porto Grilhão é a única coisa que segura ela no mar. Se o farol apagar, ela entra. Aqui. Nas suas casas.'],
      ['morana', 'E o olho de fumaça é a marca de quem serve a ela. Procure perto de você. Bem perto.'],
    ],
    escolhas: {
      chave: 'marca_morana', pergunta: 'Morana oferece a marca dela: mais poder mágico, mas a Névoa vai conseguir te ver.',
      ops: [
        { texto: 'Aceitar a marca da bruxa (+essência, +corrupção)', valor: 'aceitou', resposta: 'Uma dor fria sobe pelo seu braço. Você sente o poder... e, por um instante, sente algo olhando de volta.', efeito: { essencia: 6, corrupcao: 25 } },
        { texto: 'Recusar', valor: 'recusou', resposta: 'Morana sorri. "Prudente. Seu pai também recusou. E ele morreu cedo." Ela vira as costas antes que você pergunte o que isso quer dizer.' },
      ],
    },
    premio: { ouro: 100, xp: 400, companheiro: 'morana' },
  },
  {
    id: 'mosteiro', ato: 2, titulo: 'Ecos dos Antigos',
    abertura: [
      ['morana', 'As irmãs do Monte do Mosteiro guardam os livros do tempo antes da Névoa. Mas o Pântano mandou o pior dos meus para lá: Velkan, o Cinzento.'],
      ['morana', 'Ele quer os livros queimados. Alguém não quer que você saiba a verdade sobre o farol. E sobre o seu pai.'],
    ],
    objetivo: [{ tipo: 'nivel', n: 13 }, { tipo: 'chefe', id: 'velkan' }],
    texto: 'Chegue ao nível 13 e derrote Velkan, o Cinzento (Pântano de Cinza).',
    conclusao: [
      ['seraphine', 'Os livros estão salvos. E você merece saber o que diz o último deles.'],
      ['seraphine', 'Há duzentos anos, um homem fez um pacto com a Névoa: poder e vida longa, em troca de entregar a ilha. O farol foi construído para impedir isso.'],
      ['seraphine', 'Seu pai descobriu quem herdou esse pacto. Ele ia contar ao conselho. Morreu na semana seguinte.'],
      ['seraphine', 'O nome não está escrito. Mas está escrito que o pactuado nunca envelhece, e serve à coroa de Aldermar há mais tempo do que qualquer um lembra.'],
    ],
    premio: { ouro: 200, xp: 700 },
  },

  // ===================== ATO III: O BARÃO (regiões nível 16 a 20)
  {
    id: 'traidor', ato: 3, titulo: 'O Inimigo entre Nós',
    abertura: [
      ['narrador', 'ATO III: O BARÃO'],
      ['edwin', 'Majestade. Edwin, a seu serviço. Trabalho no escuro. Faz semanas que sigo os papéis que saem do seu forte à noite.'],
      ['edwin', 'Alguém aqui dentro manda notícias ao Barão. E encontrei isto no quarto da intendente Helena: uma pena de corvo e prata nova.'],
      ['aldric', 'Eu sempre desconfiei dela, majestade. Uma mulher que conta cada grão de trigo sabe esconder cada moeda.'],
    ],
    objetivo: { tipo: 'nivel', n: 16 },
    texto: 'Chegue ao nível 16. O Barão se prepara, e você precisa decidir em quem confiar.',
    conclusao: [
      ['helena', 'Eu não sei de onde veio essa prata, majestade. Juro pela memória do seu pai. Eu contei cada saco de trigo deste reino. Por que eu ia vender ele?'],
    ],
    escolhas: {
      chave: 'helena', pergunta: 'Helena é acusada de traição. O que o rei decide?',
      ops: [
        { texto: 'Prender Helena', valor: 'presa', resposta: 'Helena é levada para a cela sem dizer mais nada. Aldric sorri para você pela primeira vez. "Decisão de rei." O forte fica mais quieto. E mais frio.', efeito: { moral: -10 } },
        { texto: 'Confiar em Helena', valor: 'confiou', resposta: 'Você devolve a pena de corvo a Edwin. "Quem deixou isso lá queria que eu achasse." Helena chora em silêncio. Aldric não diz nada, mas não te olha mais nos olhos.', efeito: { moral: 10 } },
      ],
    },
    premio: { ouro: 150, xp: 600 },
  },
  {
    id: 'postos', ato: 3, titulo: 'Quebrar as Correntes',
    abertura: [
      ['roderick', 'Eu conheço o Barão. Ele não abre o Porto enquanto tiver os postos dele espalhados pela ilha. Pedágio, mina, celeiro, torre. É dali que vem o ouro dele.'],
      ['roderick', 'Tome os quatro postos e ele vai ter que lutar com o que tem dentro do Porto. Nem um homem a mais.'],
    ],
    objetivo: { tipo: 'postos', n: 4 },
    texto: 'Tome os 4 postos do Barão (veja a aba Barão).',
    conclusao: [
      ['narrador', 'Um mensageiro do Barão chega ao seu forte com uma bandeira branca e uma carta curta.'],
      ['gaerik', '«Você tomou o que era meu, reizinho. Venha buscar o resto no Porto Grilhão. Eu vou estar esperando no farol. Sozinho com a minha guarda. Como homens.»'],
    ],
    premio: { ouro: 250, xp: 900 },
  },
  {
    id: 'barao', ato: 3, titulo: 'A Última Batalha do Barão',
    abertura: [
      ['aldric', 'É o momento, majestade. Mate Gaerik, tome o farol, e Aldermar é sua. Seu pai sonhou com este dia.'],
      ['morana', 'Pense antes de cortar a cabeça do homem que mantém a luz acesa, menino.'],
    ],
    objetivo: { tipo: 'barao' },
    texto: 'Marche ao Porto Grilhão (nordeste) e derrote o Barão Gaerik.',
    conclusao: [
      ['narrador', 'O farol treme acima de vocês. Lá fora, no mar, a Névoa se aproxima da costa como uma maré.'],
    ],
    premio: { ouro: 400, xp: 1500 },
  },

  // ===================== ATO IV: NEVE E SAL (regiões nível 18 a 26)
  {
    id: 'revelacao', ato: 4, titulo: 'O Olho de Fumaça',
    abertura: [
      ['narrador', 'ATO IV: NEVE E SAL'],
      ['narrador', 'Ao voltar ao forte, você encontra o quarto do conselheiro Aldric vazio. Na mesa, a carta do Ulfgar, queimada pela metade. E um bilhete.'],
      ['aldric', '«Duzentos anos servindo reis tolos, majestade. Seu pai quase me pegou. Você me ajudou a terminar. Obrigado. Nos vemos na Névoa.»'],
      ['roderick', 'Ele. O tempo todo foi ele. Ele mandava a prata pros Corvos. Ele queria que o senhor matasse o Barão e apagasse o farol.'],
      ['morana', 'Agora ele foi para dentro da Névoa buscar o exército dela. Você vai precisar da ilha inteira do seu lado, menino. Até de quem te odeia.'],
    ],
    objetivo: { tipo: 'nivel', n: 20 },
    texto: 'Chegue ao nível 20 e prepare o reino para a guerra contra a Névoa.',
    conclusao: [
      ['edwin', 'Os três reinos rivais estão se armando, majestade: Karzan nas Salinas, Hrafnholm na neve, Morvane na Charneca. Ou vêm com o senhor, ou caem antes.'],
    ],
    premio: { ouro: 200, xp: 1200 },
  },
  {
    id: 'reinos', ato: 4, titulo: 'Uma Ilha, Uma Coroa',
    abertura: [
      ['hakon', 'Eu sou Hakon, do clã da neve. Meu povo só segue quem vence. Mostre que você consegue derrubar os senhores desta ilha e a neve marcha com você.'],
    ],
    objetivo: { tipo: 'reinos', n: 3 },
    texto: 'Derrote os 3 reinos rivais: Karzan (Salinas), Hrafnholm (neve) e Morvane (Charneca).',
    conclusao: [
      ['hakon', 'Pela neve e pelo sal, Aldermar tem um rei só. Quando a Névoa chegar, ela vai encontrar uma ilha inteira de espadas.'],
    ],
    premio: { ouro: 500, xp: 2500 },
  },
  {
    id: 'alvar', ato: 4, titulo: 'O Capitão sem Mar',
    abertura: [
      ['morana', 'Aldric se esconde no coração da Névoa, além do farol. Para chegar lá, você precisa de alguém que já navegou dentro dela e voltou.'],
      ['morana', 'Só um homem fez isso: Alvar, o Capitão sem Mar. Ele enlouqueceu e virou monstro na Costa dos Náufragos. Derrote-o, e o barco dele é seu.'],
    ],
    objetivo: [{ tipo: 'nivel', n: 24 }, { tipo: 'chefe', id: 'alvar' }],
    texto: 'Chegue ao nível 24 e derrote Alvar, o Capitão sem Mar, na Costa dos Náufragos.',
    conclusao: [
      ['alvar', 'Obrigado... rei. A Névoa... cantava na minha cabeça... agora, silêncio. Leve meu barco. Siga a luz do farol... e não escute as vozes.'],
    ],
    premio: { ouro: 400, xp: 2500 },
  },

  // ===================== ATO V: A NÉVOA
  {
    id: 'final', ato: 5, titulo: 'A Última Marca',
    abertura: [
      ['narrador', 'ATO V: A NÉVOA'],
      ['narrador', 'O farol queima com uma luz branca. Na base dele, onde a Névoa toca as pedras, uma figura conhecida espera. Mais alta. Mais velha. Sem rosto humano.'],
      ['aldric', 'Duzentos anos, majestade. Eu vi a sua família nascer, crescer e cair. Você é só mais uma coroa no meu chão.'],
    ],
    objetivo: { tipo: 'aldric' },
    texto: 'Vá ao farol do Porto Grilhão e derrote Aldric, o Arauto da Névoa.',
    conclusao: [],
    premio: { ouro: 1000, xp: 5000 },
  },
];

// ---------------------------------------------------------------- estado
export function iniciar(g) { g.camp = { i: 0, aberto: false, escolhas: {}, feito: [], t: 0 }; }
export const atual = (g) => (g.camp ? PASSOS[g.camp.i] || null : null);
export const ato = (g) => { const p = atual(g); return p ? p.ato : 6; };
export const terminou = (g) => !!g.camp && g.camp.i >= PASSOS.length;
export const passoFeito = (g, id) => !!g.camp && g.camp.feito.includes(id);
export const escolha = (g, chave) => (g.camp ? g.camp.escolhas[chave] : undefined);

// uma fala vira um cartão de história com o nome de quem fala
function cartao(g, h, fala, extra = {}) {
  const [quem, texto] = fala; const p = ELENCO[quem] || ELENCO.narrador;
  h.enfileira(g, { titulo: p.nome ? `${p.nome}${p.papel ? ' · ' + p.papel : ''}` : (extra.tituloPadrao || 'História'), texto, tipo: 'historia', quando: 'campanha', quem, ...extra });
}
function cena(g, h, falas, titulo, escolhas) {
  falas.forEach((f, i) => cartao(g, h, f, i === 0 && titulo ? { tituloPadrao: titulo } : {}));
  if (escolhas) h.enfileira(g, { titulo: 'Decisão do rei', texto: escolhas.pergunta, tipo: 'historia', quando: 'campanha', quem: 'rei', escolhas: escolhas.ops.map((o) => ({ texto: o.texto })), chave: escolhas.chave });
}

// ---------------------------------------------------------------- objetivos
function ok1(g, o) {
  const k = g.king;
  switch (o.tipo) {
    case 'construir': return g.constr.filter((b) => b.tipo === o.alvo).length >= o.n;
    case 'ferramenta': return ((g.ferram && g.ferram[o.alvo]) || 0) >= o.n;
    case 'nivel': return k.nivel >= o.n;
    case 'aliadas': return (g.vilas || []).filter((v) => v.estado === 'aliada' || v.estado === 'libertada').length >= o.n;
    case 'libertar': { const v = (g.vilas || []).find((q) => q.id === o.vila); return !!v && v.estado !== 'hostil'; }
    case 'chefe': return !!(g.mi && g.mi.chefes && g.mi.chefes[o.id]);
    case 'ir': return zonaAt(g.world, k.x, k.y).id === o.regiao;
    case 'postos': return !!g.barao && g.barao.postos.filter((p) => p.tomado).length >= o.n;
    case 'barao': return !!g.porto && g.porto.derrotado;
    case 'reinos': return (g.reinos || []).filter((r) => r.derrotado).length >= o.n;
    case 'aldric': return !!g.camp.aldricMorto;
    default: return false;
  }
}
export const cumprido = (g, p) => (Array.isArray(p.objetivo) ? p.objetivo.every((o) => ok1(g, o)) : ok1(g, p.objetivo));
export function progresso(g, p) {
  const os = Array.isArray(p.objetivo) ? p.objetivo : [p.objetivo];
  return os.map((o) => ({ o, feito: ok1(g, o) }));
}

// onde fica o objetivo (para a seta e o mapa)
export function alvo(g, hooks) {
  const p = atual(g); if (!p) return null;
  const os = (Array.isArray(p.objetivo) ? p.objetivo : [p.objetivo]).filter((o) => !ok1(g, o));
  for (const o of os) {
    if (o.tipo === 'ir') { const r = REGIOES.find((q) => q.id === o.regiao); return { x: r.x, y: r.y, nome: r.nome }; }
    if (o.tipo === 'libertar') { const v = g.vilas.find((q) => q.id === o.vila); if (v) return { x: v.x, y: v.y, nome: v.nome }; }
    if (o.tipo === 'aliadas') { const r = REGIOES.find((q) => q.id === 'vale_dourado'); return { x: r.x, y: r.y, nome: r.nome }; }
    if (o.tipo === 'chefe' && hooks && hooks.lugarChefe) { const l = hooks.lugarChefe(g, o.id); return { x: l.x, y: l.y, nome: ELENCO[o.id] ? ELENCO[o.id].nome : o.id }; }
    if (o.tipo === 'barao' || o.tipo === 'aldric') return { x: g.porto.x, y: g.porto.y, nome: 'Porto Grilhão' };
    if (o.tipo === 'postos' && g.barao) { const q = g.barao.postos.find((x) => !x.tomado); if (q) return { x: q.x, y: q.y, nome: q.nome }; }
  }
  return null;
}

// ---------------------------------------------------------------- andamento
export function passo(g, dt, h) {
  if (!g.camp) iniciar(g);
  const c = g.camp; c.t -= dt; if (c.t > 0) return; c.t = 0.5;
  if (!c.pronto) { c.pronto = true; return; }        // primeiro instante: deixa o prólogo entrar na fila antes
  if (g.carta) return;                               // espera o jogador ler o que já está na tela
  const p = atual(g); if (!p) return;
  if (!c.aberto) { c.aberto = true; cena(g, h, p.abertura, p.titulo); h.msg(g, `📜 Nova missão da história: ${p.titulo}`); return; }
  if (!cumprido(g, p)) return;
  c.feito.push(p.id); c.i++; c.aberto = false;
  const pr = p.premio || {};
  if (pr.ouro) g.estoque.ouro = Math.min(h.capacidade(g), g.estoque.ouro + pr.ouro);
  if (pr.ferro) g.estoque.ferro = Math.min(h.capacidade(g), g.estoque.ferro + pr.ferro);
  if (pr.xp) h.ganhaXp(g, pr.xp);
  if (pr.companheiro) h.companheiro(g, pr.companheiro);
  cena(g, h, p.conclusao, p.titulo, p.escolhas);
  h.msg(g, `História concluída: ${p.titulo}${pr.ouro ? ` (+${pr.ouro} ouro` : ''}${pr.xp ? `, +${pr.xp} xp)` : pr.ouro ? ')' : ''}`);
  if (p.id === 'final') fim(g, h);
}

// a escolha numa carta de decisão
export function escolher(g, carta, i, h) {
  if (carta.chave === 'gaerik') return escolherGaerik(g, i, h);
  if (carta.chave && carta.chave.startsWith('sur_')) return h.surpresa ? h.surpresa(g, carta.chave, i) : '';
  const p = PASSOS.find((q) => q.escolhas && q.escolhas.chave === carta.chave); if (!p) return '';
  const op = p.escolhas.ops[i]; if (!op) return '';
  g.camp.escolhas[carta.chave] = op.valor;
  const ef = op.efeito || {};
  if (ef.moral && typeof g.moral === 'number') g.moral = Math.max(0, Math.min(100, g.moral + ef.moral));
  if (ef.essencia && g.magia) g.magia.essencia += ef.essencia;
  if (ef.corrupcao && g.magia) g.magia.corrupcao = Math.min(100, g.magia.corrupcao + ef.corrupcao);
  return op.resposta;
}

// o Barão se rende quando está quase morto: a escolha é do rei
export const ESCOLHA_GAERIK = {
  chave: 'gaerik', pergunta: 'Gaerik larga a espada e se ajoelha. "Eu mantenho o farol aceso há trinta anos. Se eu cair, a Névoa entra. Me mate e você entrega a ilha a quem pagou os Corvos."',
  ops: [
    { texto: 'Executar o Barão', valor: 'executado', resposta: 'Sua lâmina desce. No alto, a luz do farol pisca... e apaga. No mar, a Névoa começa a avançar. Atrás de você, alguém ri baixinho.' },
    { texto: 'Poupar o Barão', valor: 'poupado', resposta: 'Você embainha a espada. Gaerik te olha como quem vê um fantasma. "Seu pai fez a mesma cara quando me poupou, anos atrás." O farol continua aceso.' },
  ],
};
export function rendeGaerik(g, h) {
  if (g.camp.escolhas.gaerik || g.camp.gaerikAjoelhou) return;
  g.camp.gaerikAjoelhou = true;
  h.enfileira(g, { titulo: 'Decisão do rei', texto: ESCOLHA_GAERIK.pergunta, tipo: 'historia', quando: 'campanha', quem: 'gaerik', escolhas: ESCOLHA_GAERIK.ops.map((o) => ({ texto: o.texto })), chave: 'gaerik' });
}
export function escolherGaerik(g, i, h) {
  const op = ESCOLHA_GAERIK.ops[i]; if (!op) return '';
  g.camp.escolhas.gaerik = op.valor; h.gaerik(g, op.valor); return op.resposta;
}

// ---------------------------------------------------------------- os finais
function fim(g, h) {
  const e = g.camp.escolhas; const L = [];
  if (e.helena === 'confiou') L.push(['helena', 'Quando a Névoa entrou no forte, fui eu que tranquei os portões por dentro e segurei o povo. Obrigada por ter confiado em mim, majestade.']);
  else L.push(['narrador', 'Helena morreu na cela durante a última noite da Névoa. Os guardas dizem que ela chamava pelo seu nome. Nunca se descobriu de onde veio a prata.']);
  if (e.gaerik === 'poupado') L.push(['gaerik', 'Trinta anos guardando o farol sozinho. Agora tenho um rei para guardar comigo. Seu pai ficaria orgulhoso, garoto.']);
  else L.push(['narrador', 'Sem o Barão, foram precisos cem homens e trinta dias para reacender o farol. Muitos não voltaram da Névoa.']);
  if (e.marca_morana === 'aceitou') L.push(['morana', 'A marca no seu braço vai doer nas noites frias. É o preço de quem olhou a Névoa nos olhos e venceu. Agora você também é um pouco bruxo, menino.']);
  if (e.carta_ulfgar === 'segredo') L.push(['roderick', 'Ainda bem que o senhor guardou aquela carta. Foi ela que convenceu os reinos de que o traidor era real.']);
  L.push(['narrador', 'A Névoa recua. Pela primeira vez em duzentos anos, os navios de Aldermar enxergam o horizonte. Lá longe, um continente inteiro espera.']);
  L.push(['narrador', `FIM DA PRIMEIRA PARTE. Dias de reinado: ${Math.floor(g.t / 240) + 1}. Seu reino continua; os Arautos do continente vão testar a sua coroa.`]);
  cena(g, h, L, 'Epílogo');
  g.vitoria = true;
}

// ---------------------------------------------------------------- save
export const serialize = (g) => (g.camp ? { i: g.camp.i, aberto: g.camp.aberto, escolhas: g.camp.escolhas, feito: g.camp.feito, aldricMorto: !!g.camp.aldricMorto, gaerikAjoelhou: !!g.camp.gaerikAjoelhou } : null);
export function restaurar(g, s) { iniciar(g); if (!s) return; Object.assign(g.camp, s, { t: 0 }); }
