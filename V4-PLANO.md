# Última Marca v4: plano de reconstrução (12/12/2026)

## O que o Daniel disse depois de jogar a 2.0
Acabou em menos de 15 minutos. Fácil demais, pouca história, mapa pequeno, nada pra fazer, mais do mesmo. Quer um jogo que o prenda por horas.

## Diagnóstico (medido no código)
- **Mapa:** 350×350 casas. A cavalo o rei anda cerca de 8 casas por segundo, então cruza a ilha em uns 45 segundos.
- **Vitória:** dá para ir direto ao Porto Grilhão e matar o Barão sozinho. Nada obriga a passar pela história, pelos reinos ou pela base.
- **Dificuldade:** os inimigos crescem com os dias, não com o lugar. Quem corre não encontra perigo.
- **História:** são cartas de texto para ler, não coisas para viver. Ninguém da história anda com você.
- **Variedade:** os mesmos 4 ou 5 inimigos e baús em todo lugar.

## O perfil do jogador (o que prende o Daniel)
Lido das conversas e dos pedidos dele:
1. **Ser o rei que sai do nada e vira lenda** (progressão shounen). Precisa ver o reino e o personagem crescendo.
2. **Mandar em gente** (escudeiro que obedece, soldados que seguem, cidadãos que falam). Gosta de comandar, como dono de negócio.
3. **Ação com peso** (dash, combate frenético, chefe que mata).
4. **Joga no celular à noite**, em sessões. Cada sessão precisa terminar com um "só mais um pouco".
5. **Surpresa.** Detesta "mais do mesmo". Quer coisa nova a cada poucos minutos.
6. **História com motivo.** Quer saber por que está lutando.

Como no algoritmo do Instagram, são 3 laços de recompensa:
- **Laço curto (30 s):** golpe forte, item que cai, número subindo, recurso coletado.
- **Laço médio (5 min):** coisa nova destravada, personagem novo, região nova, chefe derrotado, prédio novo.
- **Laço longo (1 h ou mais):** capítulo da história, reviravolta, final que muda com as escolhas.

## O que muda (em ordem de construção)
1. **Mundo 3,2 vezes maior** (630×630), com cada região tendo um **nível** (1 a 30). Inimigos têm a força do lugar, não do dia. A Névoa tranca as regiões do próximo ato até você abri-lo pela história.
2. **Campanha em 5 atos**, com objetivos que obrigam a viver o jogo:
   - **Ato 1, A Marca:** sobreviver, construir, a Companhia dos Corvos. Chefe: Ulfgar, o Corvo.
   - **Ato 2, Ferro e Cinza:** Colinas, Pântano e Mosteiro. Companheiros novos. Chefes: Ironar e a Bruxa Velkan.
   - **Ato 3, O Barão:** tomar os 4 postos dele antes que o Porto abra, e a reviravolta (quem manda no Barão).
   - **Ato 4, Neve e Sal:** os 3 reinos rivais, com alianças ou guerra.
   - **Ato 5, A Névoa:** o Senhor da Névoa, chefe final com fases.
3. **Companheiros com nome e personalidade**, que entram no grupo, falam e lutam do seu lado: Tomé, Mirela (bruxa), Irmão Aldo (monge) e Brann (mercenário). Cada um tem missão própria.
4. **Cenas de história com escolhas** que mudam o caminho, por exemplo poupar ou executar, aliar ou trair.
5. **Chefes de verdade,** cada um com golpes próprios e fases. Exigem nível e equipamento.
6. **Masmorras:** ruínas e cavernas com andares, tesouro e chefe no fundo.
7. **Reino que cresce na tela:** o forte de madeira vira castelo de pedra, e depois fortaleza.
8. **Surpresas espalhadas:** mercador misterioso, chefe errante, estrela cadente, noite de lua de sangue e caravana para escoltar.

Meta realista: a primeira jogada leva **de 6 a 10 horas**. Hoje leva 15 minutos.

## Regras desta reconstrução
- Ramo `v4`, construído em cima da v3. Não publicar sem o "pode publicar" do Daniel.
- Save novo (`ultima-marca-save-v5`), porque o mapa muda. O save antigo fica intacto.
- Cada parte é testada em Node e vista na tela antes de passar para a próxima.

## Andamento
- [x] 1. Mundo 630x630 TODO ABERTO (Daniel pediu o mundo inteiro de uma vez) + nível de perigo por região; inimigos com a força do lugar; curva de nível mais longa
- [x] 2. Campanha em 5 atos (src/sim/campanha.js): 13 missões, cenas com quem fala, seta dourada, Porto trancado até a hora, Barão se rende, chefe final Aldric, epílogo que muda
- [~] 3. Companheiros: Roderick e Morana entram no grupo e não morrem de vez (falta: falas em campo)
- [x] 4. Cenas com escolhas: carta do Ulfgar, marca da bruxa, Helena, Barão
- [x] 5. Chefes com golpes próprios avisados no chão (Ulfgar investida+matilha, Ironar pedras+couraça, Velkan teleporte+cinza, Alvar maré+afogados, Barão investida, Aldric 3 fases) + barra de vida do chefe na tela
- [x] 6. Masmorras: 6 (níveis 7 a 28), 3 ondas + guardião com golpe próprio, prêmio de 2 itens raros, ouro, essência e xp; desistir recomeça
- [x] 7. Castelo que cresce com os atos (madeira → pedra → torres → menagem → cidadela), com cena e forte mais resistente
- [x] 8. Surpresas fora do refúgio: emboscada, mercador encapuzado, viajante ferido, estrela caída (seta branca), mercenários, Lobo Branco, Névoa; perigo da região no painel
