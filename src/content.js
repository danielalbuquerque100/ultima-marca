// Conteúdo do jogo (textos). Usa o JSON do ChatGPT em /conteudo se existir e for válido;
// senão cai no conteúdo embutido, para o jogo nunca ficar vazio.
export const COMO_JOGAR_PADRAO = {
  secoes: [
    { id: 'objetivo', titulo: 'O que você precisa fazer', paragrafos: [
      'Você é o rei de um reino minúsculo na ilha de Aldermar. A Névoa cerca a ilha e ninguém sai dela.',
      'O Barão Gaerik de Valmont, seu vizinho, tem o único farol que abre caminho pela Névoa. Ele quer a ilha toda para ele, e você está no caminho.',
      'Seu objetivo: sobreviver, crescer e um dia derrubar o Barão. Só então a Névoa se abre e o continente fica livre.'],
      dicas: ['Você não precisa ter pressa em atacar. Mas o Barão também não espera: ele cresce o tempo todo.'] },
    { id: 'controles_toque', titulo: 'Controles no celular', paragrafos: [
      'Joystick (canto esquerdo): arraste para andar.',
      'Atacar: golpe de espada na direção em que você olha. Esquivar: um pulo rápido para o lado, gasta fôlego.'],
      dicas: ['Esquivar no último instante evita muito dano.'] },
    { id: 'controles_teclado', titulo: 'Controles no computador', paragrafos: [
      'Andar: W A S D ou setas. Atacar: Espaço ou J. Esquivar: Shift ou K. Mapa: M. Menu: Esc.'] },
    { id: 'dia_noite', titulo: 'Dia, noite e estações', paragrafos: [
      'Cada dia dura alguns minutos. À noite fica escuro e perigoso. A cada 15 dias muda a estação.',
      'O inverno é duro: nada cresce e a fome mata. Chegue ao inverno com comida guardada.'] },
    { id: 'em_breve', titulo: 'O que vem por aí', paragrafos: [
      'Construção do Refúgio, soldados, economia, magia e o Barão chegam nas próximas etapas. Esta aba cresce junto com o jogo.'] },
  ],
  dicas_carregamento: ['Soldado morto não volta. Cuide dos seus.'], avisos_inverno: [],
};

export async function carregarComoJogar() {
  try {
    const r = await fetch('conteudo/como_jogar.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('sem arquivo');
    const j = await r.json();
    if (!Array.isArray(j.secoes) || !j.secoes.length) throw new Error('formato');
    return j;
  } catch { return COMO_JOGAR_PADRAO; }
}
