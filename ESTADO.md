# Estado do projeto (atualizar a cada etapa)

Última atualização: 11/12/2026

## Etapas
1. [x] Esqueleto: loop, mapa da ilha (200x200, 9 regiões, estradas), rei andando, câmera, joystick/teclado, abas Mapa / Como jogar / Menu, save automático, PWA (manifest + service worker), pixel art em atlas. Testes de mundo no Node passam.
2. [x] Rei e combate: golpe em arco, esquiva com invulnerabilidade, fôlego, nível/XP, bandidos e lobos com IA, morte = acorda no dia seguinte ferido (13 testes em tests/combate.mjs).
3. [x] Refúgio: forte, casa, armazém, paliçada, muralha, portão (só o rei passa), torre que atira, fogueira; estoque com limite, carga que se perde se morrer, coletar madeira/pedra/ferro, reparar, dormir, invasões noturnas de teste (tests/refugio.mjs, 25 verificações)
4. [x] Economia e povo: população e moradias, trabalhadores por prédio (fazenda, serraria, pedreira, mina), comida e fome, estações (inverno quase sem comida), impostos x moral, economia de guerra (colapsa), mercado com preço variável, relatório diário, aba Reino (tests/economia.mjs, 60 dias sem jogador estáveis)
5. [x] Soldados: quartel (6 vagas), forja, 4 tipos (milícia, lanceiro, arqueiro, cavaleiro), ordens (seguir, manter, atacar, recuar), contornam prédios, níveis por abates, morte permanente, cura no refúgio, comem 3/dia, equipamento arma/armadura até nível 3, aba Exército (tests/soldados.mjs)
6. [x] IA do Barão: economia própria (renda, upkeep), 4 postos com guarnição que podem ser tomados, planejador por utilidade (espionar, crescer, treinar, fortificar, assediar, sabotar, cercar), tropas físicas (saqueador, soldado, brutamontes, espião) que chegam por terra, saque, sabotagem, retirada, aba Barão e setas de alerta (tests/barao.mjs: 100+ dias contra jogador passivo e jogador bom). PENDENTE de balanceamento: contra jogador passivo o forte cai por volta do dia 16 (cedo demais).
7. [x] Magia: 5 ruínas com essência (11 no total) que ensinam 4 feitiços (Cura, Lâmina em brasa, Barreira, Tempestade), corrupção que pesa no corpo e só baixa com o tempo/descanso, botões e teclas 1-4 (tests/magia.mjs). Ritual da Irmandade para limpar corrupção fica para a etapa 8 e corrupção
8. [x] (núcleo: Próximo objetivo vivo, aba Caminho com 4 trilhas, Sala de Guerra com provisões, farol e batalha final com o Barão, vitória; falta integrar cartas/eventos/missões do ChatGPT)  [era: Trilhas, objetivos, Caminho de poder, Sala de Guerra e invasão
9. [ ] Balanceamento e acabamento

## Conteúdo do ChatGPT
Prompt em `conteudo/PROMPT-CHATGPT.md` (blocos 0 a 8). O Claude manda os blocos pelo Chrome do Daniel (ChatGPT logado) e grava as respostas em `conteudo/`.
- Recebido e validado: `personagens.json` (21 personagens).
- Recebido e validado: `historia.json` (prólogo 5, 24 marcos, epílogo 3). `missoes.json` (40 missões). `eventos.json` (65). Em andamento: itens.json. Faltam: itens, construcoes_unidades_feiticos, como_jogar, barao_ia_falas.
- O jogo funciona sem eles (usa textos provisórios). Os JSON ainda não são lidos pelo jogo (integração na etapa 8).
- Método: clipboard do Windows (copiar bloco -> colar -> botão Copiar da resposta -> script limpa o markdown e valida o JSON).

## Pendências / observações
- Service worker não registra no navegador embutido do app (limitação do painel; testar offline no Chrome real).
- Vazante só existe no celular do Daniel: Refúgio feito pela descrição dele; ajustar se ele mandar print.
- Hospedar para abrir no celular dele (GitHub Pages/Vercel) precisa do ok dele.

## Situação em 11/12/2026 (noite)
- Publicado: https://danielalbuquerque100.github.io/ultima-marca/ (GitHub Pages, repo danielalbuquerque100/ultima-marca).
- Conteúdo do ChatGPT recebido: personagens, historia, missoes, eventos (ligado ao jogo), itens, construcoes_unidades_feiticos, como_jogar_chatgpt (rascunho, revisar antes de trocar o texto embutido). Falta: barao_ia_falas.json (bloco 8 enviado).
- Falta para 1.0: ligar itens/missões/história/falas do Barão ao jogo, arte e interface de acabamento, balanceamento por simulação (passivo cai ~dia 18), teste offline e fps no Chrome real/celular.
- Jogo novo exige digitar APAGAR e guarda backup; derrota (forte cai) é permanente e salva.

## Atualização (arte/UI + cartas)
- Feito: tema medieval, icones pixel art, minimapa, decoracoes do terreno, espuma, clima por estacao, particulas, tremida, cartas e falas do Barão (barao_ia_falas.json).
- Todo o conteudo do ChatGPT recebido (8 arquivos). Ligados ao jogo: eventos, falas do Barão, como_jogar embutido. Ainda NAO ligados: itens, missoes, historia (marcos), construcoes/unidades/feiticos (textos), personagens.

## Fechamento (11/12/2026)
- Ligados ao jogo: eventos (65), falas do Barão (40), missões (40, aba Missões, tecla Q), itens (60, aba Mochila, tecla I: equipar, forja, loja), marcos da história (26, aba Caminho), prólogo e epílogo, dicas e avisos de inverno, dicas de construção e unidade.
- Medido no Chrome real (site publicado): 60 fps, pior quadro 22 ms; PWA instalada com cache v8 (código e conteúdo).
- Falta: balanceamento fino por jogo humano (campanha longa), chefes opcionais da ilha (hoje o item vem do marco), Irmandade/ritual para limpar corrupção, segunda parte (continente), teste no celular.

## V2 etapa 4-5 (11/12/2026)
- Mundo 350x350, 14 biomas. Reinos rivais (reinos.js): Karzan, Hrafnholm, Morvane, com capital, senhor e ataques crescentes. Vilas (vilas.js): 7 neutras (aliar 30 ouro), 6 de bandidos (libertar). Fauna selvagem, escala de inimigos por dia, soldo dos soldados. Vitoria exige os 4 senhores derrotados.



## v3 gigante (ramo v3-gigante, NÃO publicada, 11/12/2026)
Som e música já publicados. No ramo: início magro (sem madeira/pedra/soldados), ferramentas (machado, picareta), mochila (bois, camponeses seguidores, cavalo de carga, ponto Mochila), escudeiro Tomé com ordens (madeira, pedra, paliçada, consertar, guardar; cai e evolui), baús, viajantes e mapa do tesouro, cavalo (comum/carga/guerra), caravana em perigo, combo e fama, habilidades, 21 conquistas, chuva, inimigos por região, chefes com golpe avisado, fúria e reforços, combate com crítico/tremor/pausa/arco, esquiva melhor, minimapa no celular. Publicar só com o ok do Daniel: mesclar v3-gigante na main e dar push. Pendente: equilíbrio em partida longa no celular (só ele confirma), sistema de equipamentos.

## v4 "A Coroa e a Névoa" (ramo v4, NÃO publicado) — 12/12/2026
Motivo: o Daniel jogou a 2.0 e zerou em menos de 15 min; achou fácil, sem história, mapa pequeno, repetitivo.
- Mundo 630x630 todo aberto (3x maior), perigo por região (1 a 26) mostrado no painel; inimigos e guardas de baú com a força do lugar; curva de nível mais longa.
- Campanha em 5 atos (src/sim/campanha.js): 13 missões, cenas com personagens, escolhas que mudam o final, seta dourada, Porto trancado até o ato III, Barão se rende (executar/poupar), traidor Aldric como chefe final em 3 fases.
- Companheiros Roderick e Morana (não morrem de vez, falam em campo).
- Chefes com golpes avisados no chão + barra de vida do chefe.
- 6 masmorras (src/sim/masmorras.js) com 3 ondas + guardião.
- Castelo cresce com os atos. Surpresas pelo mundo (src/sim/surpresas.js).
- Save novo `ultima-marca-save-v5` (o da 2.0 fica intacto). 31 suítes de teste passam.
- Falta: o Daniel jogar e dizer se ficou bom; publicar só com "pode publicar" (merge do ramo v4 em main).

## v4.1 (12/12/2026)
Ideias trazidas do Kakele (sem copiar): companheiro animal, bestiário, tarefa diária de caça e masmorra infinita.
- Brasa, o cão do pai (src/sim/pet.js): segue o rei, morde, fareja baú escondido. Loba Neve ao matar o Lobo Branco.
- Bestiário e caçada do dia (src/sim/bestiario.js): 25/100/300 abates = +5/10/15% de dano naquele inimigo.
- Abismo da Névoa (masmorras.js): andares sem fim a partir do nível 10, recorde salvo.
- História unificada: o prólogo antigo e 9 capítulos antigos repetidos não aparecem mais com a campanha.
- Aba nova "Caça e companheiro". Testes: tests/v41.mjs (20). Suíte: 32 grupos passando.
