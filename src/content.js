// Conteúdo do jogo (textos). Usa o JSON do ChatGPT em /conteudo se existir e for válido;
// senão cai no conteúdo embutido, para o jogo nunca ficar vazio.
export const COMO_JOGAR_PADRAO = {
  secoes: [
    { id: 'objetivo', titulo: 'A história: A Coroa e a Névoa', paragrafos: [
      'Seu pai morreu e deixou para você um forte de madeira, doze famílias e um reino à beira do fim, na ilha de Aldermar, cercada pela Névoa.',
      'A história anda em 5 atos. O quadro no alto da tela (📜) mostra a missão da história; a seta dourada na borda da tela aponta para onde ir. Pessoas da história falam com você, entram no seu grupo e pedem decisões. Suas escolhas mudam o final.',
      'O mundo inteiro está aberto desde o começo, mas cada região tem um nível de perigo. A Marca é tranquila; a Floresta Corvina já é perigosa; o norte gelado e o Porto Grilhão matam quem chega cedo. Fique mais forte para ir mais longe.'],
      dicas: ['Se uma região está matando você rápido, ela é forte demais para o seu nível: volte, suba de nível, pegue equipamento melhor.', 'Nem todo mundo que sorri para o rei está do lado dele.'] },
    { id: 'aventura', titulo: 'Chefes, masmorras e surpresas', paragrafos: [
      'Chefes avisam o golpe: um círculo vermelho, cinza ou azul aparece no chão e enche. Quando enche, explode. Saia de dentro ou esquive na hora certa. A barra de vida do chefe aparece embaixo, com a fase dele (fúria, couraça, fase 2 e 3).',
      'Masmorras (☠ no mapa) ficam espalhadas pela ilha, do nível 7 ao 28. Chegue na entrada: vêm 3 ondas de inimigos e depois o guardião, cada um com um golpe próprio. Vencer dá 2 itens raros, ouro, essência e muita experiência. Se você se afastar no meio, desiste e tudo recomeça.',
      'Fora do refúgio, coisas acontecem: emboscadas, um mercador encapuzado, um viajante ferido, uma estrela que cai do céu (siga a seta branca), mercenários, o Lobo Branco e a Névoa que sobe do chão. Algumas pedem uma decisão.',
      'Brasa, o cão do seu pai, anda com você: morde quem chega perto e late quando fareja um baú escondido (ele aparece no mapa). Se ele se machucar demais, volta ao forte e retorna em 40 segundos. Vença o Lobo Branco para ganhar a loba Neve. Troque na aba Caça.',
      'Caçada do dia: todo amanhecer chega um pedido de caça (aba Caça). Bestiário: matar 25, 100 e 300 do mesmo inimigo deixa você 5%, 10% e 15% mais forte contra ele.',
      'O Abismo da Névoa, nas Planícies de Trigo, não tem fundo. A partir do nível 10, desça andar por andar; a cada 5 andares vem um guardião e um item raro. Saia de perto quando quiser parar: você leva o prêmio dos andares vencidos e o recorde fica guardado.',
      'Seu forte cresce com a história: vira forte de pedra, castelo, ganha torre de menagem e vira cidadela. Cada estágio aguenta mais dano.'],
      dicas: ['O nome da região no painel mostra o perigo dela. ⚠ = forte para você. ☠ = vai te matar.', 'Roderick e Morana falam durante a jornada. Preste atenção no que eles dizem.'] },
    { id: 'controles_toque', titulo: 'Controles no celular', paragrafos: [
      'Joystick (canto esquerdo): arraste para andar.',
      'Atacar: golpe de espada na direção em que você olha. Esquivar: um avanço rápido na direção em que você anda, gasta pouco fôlego e te protege do golpe.'],
      dicas: ['Esquivar no último instante evita muito dano.'] },
    { id: 'controles_teclado', titulo: 'Controles no computador', paragrafos: [
      'Andar: W A S D ou setas. Atacar: Espaço ou J. Esquivar: Shift ou K. Coletar/consertar/absorver: segure E.',
      'Painéis: R Reino, X Exército, V Barão, B Construir, M Mapa, Esc Menu. O: muda a ordem dos soldados. 1 a 4: feitiços.'] },
    { id: 'ajudantes', titulo: 'Ajudantes, ferramentas e montaria', paragrafos: [
      'No começo você tem quase nada. Corte madeira com as mãos, guarde no refúgio e faça um machado de madeira em ☰ → Ajudantes e ferramentas. Depois faça a picareta de pedra: sem ela a montanha (ferro) fica trancada. Com ferro, as ferramentas de ferro coletam quase 4 vezes mais rápido.',
      'O escudeiro Tomé é seu ajudante: mande cortar madeira, quebrar pedra, construir a paliçada em volta do forte, consertar prédios ou guardar um ponto. Ele cumpre sozinho, luta contra quem chegar perto, pode cair em combate (volta em 45 segundos) e sobe de nível matando.',
      'A mochila enche rápido: use bois (+30 cada, até 2), camponeses que seguem você (+12 cada, até 3), o cavalo de carga (+40 montado) e o ponto de habilidade Mochila.',
      'Cavalo: compre numa vila aliada (80 de ouro), monte e desmonte com H. Depois escolha cavalo de carga ou de guerra (mais rápido, +30% de dano).'],
      dicas: ['Os animais e camponeses só ajudam na mochila quando estão perto de você.'] },
    { id: 'mundo', titulo: 'Mundo vivo, chefes e conquistas', paragrafos: [
      'Há 48 baús espalhados pelo mundo (alguns guardados por bandidos) e viajantes andando entre as vilas: converse para ganhar o mapa de um tesouro, ou salve caravanas atacadas por bandidos. Assaltar viajantes derruba sua fama e as vilas aliadas passam a pagar menos.',
      'Chefes avisam o golpe no chão com um círculo vermelho: saia dele ou esquive. Abaixo de metade da vida eles entram em fúria e chamam reforços.',
      'Cada nível dá 1 ponto de habilidade (Força, Vigor, Fôlego, Sorte, Liderança, Mochila). Há 21 conquistas que pagam ouro e experiência. Às vezes chove.'],
      dicas: ['Matar rápido forma combo: com 5 abates seguidos você ataca mais rápido. Golpes críticos aparecem em dourado.'] },
    { id: 'refugio', titulo: 'O Refúgio (sua base)', paragrafos: [
      'Construa na aba Construir: casas, fazenda, serraria, pedreira, mina, mercado, quartel, forja, paliçada, muralha, portão e torres. Torres atiram sozinhas; portões deixam você passar e barram inimigos.',
      'Colete madeira (floresta), pedra (colinas) e ferro (montanha) segurando Coletar, e volte ao refúgio para guardar. Se o rei morrer, perde o que carregava. Segurar Coletar de frente para um prédio ferido conserta (gasta madeira).',
      'Dentro do refúgio você dorme (a partir das 18h) e se cura perto da fogueira.'],
      dicas: ['Armazém maior = mais capacidade. Estoque cheio desperdiça produção.'] },
    { id: 'reino', titulo: 'Povo, comida e impostos', paragrafos: [
      'Cada casa e o forte alojam gente. Quem não trabalha é desperdício: a aba Reino mostra quantos estão em cada prédio. Todo mundo come todo dia, e seus soldados comem mais.',
      'Impostos dão ouro, mas derrubam a moral. A Economia de Guerra acelera tudo e cobra um preço alto: só aguenta por pouco tempo. O mercado compra e vende, e os preços mudam.',
      'No inverno quase nada cresce. Guarde comida antes dele.'] },
    { id: 'exercito', titulo: 'Exército', paragrafos: [
      'O quartel recruta milícia, lanceiros, arqueiros e cavaleiros. A forja melhora armas e armaduras. Soldados sobem de nível lutando; soldado morto não volta, e feridos se curam no refúgio.',
      'Botão de ordem: Seguir, Manter posição, Atacar ou Recuar.'] },
    { id: 'barao', titulo: 'O Barão de Valmont', paragrafos: [
      'O Barão joga limpo: tem economia própria, gasta o que ganha e só sabe o que espionou. Ele manda saqueadores atrás do seu estoque, espiões para incendiar prédios, brutamontes para derrubar muros e cercos quando se acha forte.',
      'Ele tem 4 postos pela ilha (vermelhos no mapa). Derrote a guarnição e fique 4 segundos no centro para tomar um: ele perde a renda e fica mais fraco. Setas vermelhas nas bordas da tela apontam tropas dele chegando.',
      'A aba Barão mostra o que você sabe dele. Capturar um espião revela a força dele.'],
      dicas: ['Mate o saqueador que foge: ele leva o seu estoque junto.'] },
    { id: 'magia', titulo: 'Magia (rara e perigosa)', paragrafos: [
      'A essência (✨) só existe em ruínas antigas, que brilham em roxo. Segure Coletar perto de uma por 3 segundos: cada ruína dá essência uma única vez e algumas ensinam um feitiço. Ficam em lugares perigosos: o mapa mostra as que você já viu.',
      'Feitiços: Cura (1), Lâmina em brasa (1), Barreira (2) e Tempestade (3). Cada um gasta essência e suja você com corrupção (☠).',
      'Corrupção alta deixa o corpo fraco: você leva mais dano e perde fôlego. Ela baixa um pouco por dia, e mais se você dormir no refúgio. Com ☠ perto de 100 nenhum feitiço pode ser lançado.'],
      dicas: ['São só 11 essências na ilha inteira. Guarde para os momentos que decidem a luta.'] },
    { id: 'dia_noite', titulo: 'Dia, noite e estações', paragrafos: [
      'Cada dia dura 4 minutos. À noite fica escuro e perigoso. A cada 15 dias muda a estação.',
      'O inverno é duro: nada cresce e a fome mata. Chegue ao inverno com comida guardada.'] },  ],
  dicas_carregamento: ['Soldado morto não volta. Cuide dos seus.'], avisos_inverno: [],
};

export async function carregarConteudo() {
  const ler = async (f) => { try { const r = await fetch('conteudo/' + f, { cache: 'no-cache' }); return r.ok ? await r.json() : null; } catch { return null; } };
  const [m, i, h, p, u] = await Promise.all([ler('missoes.json'), ler('itens.json'), ler('historia.json'), ler('personagens.json'), ler('construcoes_unidades_feiticos.json')]);
  return { missoes: m && m.missoes, itens: i && i.itens, historia: h, personagens: p && p.personagens, unid: u };
}

export async function carregarDicas() {
  try {
    const r = await fetch('conteudo/como_jogar_chatgpt.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('sem arquivo'); const j = await r.json();
    const ruim = /Bloquear|Aldric e Helena|quatro chefes|curandeiro|Carroceiros/i;
    return { dicas: (j.dicas_carregamento || []).filter((t) => !ruim.test(t)), inverno: (j.avisos_inverno || []).filter((t) => !ruim.test(t)) };
  } catch { return { dicas: [], inverno: [] }; }
}

export async function carregarFalas() {
  try { const r = await fetch('conteudo/barao_ia_falas.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('sem arquivo'); const j = await r.json(); return Array.isArray(j.mensagens) ? j.mensagens : []; } catch { return []; }
}

export async function carregarEventos() {
  try { const r = await fetch('conteudo/eventos.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('sem arquivo'); const j = await r.json(); return Array.isArray(j.eventos) ? j.eventos : []; } catch { return []; }
}

export async function carregarComoJogar() {
  try {
    const r = await fetch('conteudo/como_jogar.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('sem arquivo');
    const j = await r.json();
    if (!Array.isArray(j.secoes) || !j.secoes.length) throw new Error('formato');
    return j;
  } catch { return COMO_JOGAR_PADRAO; }
}
