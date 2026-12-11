# Prompt para o ChatGPT (conteúdo do jogo "Última Marca")

**Como usar:** abra um chat novo no ChatGPT (o modelo mais forte que você tiver). Cole o BLOCO 0 (contexto) primeiro. Depois mande **um bloco por mensagem** (BLOCO 1, 2, 3...), esperando terminar cada um. Cada resposta vem em JSON puro: copie e salve em `Projetos\reino-medieval\conteudo\` com o nome indicado (ex.: `historia.json`). Se a resposta cortar no meio, mande "continue de onde parou, só o JSON restante". Depois me avise e eu carrego e valido.

---

## BLOCO 0 — Contexto (cole primeiro)

Você é roteirista e designer de conteúdo de um jogo de ação e sobrevivência medieval, em português do Brasil. Vou pedir arquivos JSON de conteúdo, um por vez. Regras para TODAS as respostas:

- Responda **somente com JSON válido** (sem texto antes ou depois, sem comentários, sem ```), aspas duplas, sem vírgula sobrando.
- Todo texto para o jogador em **português do Brasil**, simples, direto, tom sério e sombrio, sem gíria moderna. Frases curtas (o jogo roda em celular).
- Use **exatamente** os nomes de campos e os ids que eu definir. Ids em minúsculas, sem acento, com underline (ex.: `espada_curta`).
- Não invente balanceamento fino: números ficam em escalas relativas que eu indico. Eu balanceio depois.

**O jogo:** "Última Marca". Visão de cima, o jogador é um rei com um reino minúsculo (uma vila e um forte de madeira) numa ilha grande chamada **Aldermar**, na Europa medieval. Ele anda, luta junto com os soldados, constrói, planeja invasões. Magia existe, mas é **rara, difícil de obter e cobra preço** (essência + corrupção). Mundo punitivo e realista: erro custa caro, mas dá para crescer. Estilo anime shounen: começa fraco e vai ficando forte, com chefes, treino e viradas.

**A ilha:** cercada pela **Névoa**, que faz sumir quem navega. Só o **Farol do Porto Grilhão** abre um canal na Névoa, e o farol está nas mãos do inimigo. Derrotar o inimigo acende o farol e libera o **continente** (isso é a "parte 2"; aqui só plantamos a semente).

**O inimigo:** **Barão Gaerik de Valmont**, senhor do feudo vizinho (nordeste). Ambicioso, calculista, cruel mas racional, nada de vilão caricato: ele acredita que só um senhor forte salva a ilha da fome e da Névoa, e que o jogador é um rival fraco que vai atrapalhar. Ele ataca, rouba, sabota, espiona e se fortifica o tempo todo.

**Regiões:** Marca (do jogador, sudoeste), Vale Dourado (aldeias e comércio), Floresta Corvina (bandidos, madeira, ruínas druídicas), Colinas de Ferro (minério, mineiros), Pântano de Cinza (magia, bruxa), Monte do Mosteiro (monges da essência), Costa dos Náufragos (naufrágios), Feudo de Valmont (nordeste), Porto Grilhão (porto, farol).

**Facções:** Aldeões do Vale, Companhia dos Corvos (mercenários/bandidos), Irmandade da Cinza (monges guardiões da magia), Mineiros das Colinas, Clã do Pântano.

**Trilhas livres (o jogador faz na ordem que quiser):** `reino` (crescer a vila), `ilha` (explorar, aliar, masmorras, chefes opcionais), `magia` (essência e a Irmandade), `guerra` (o Barão).

**Recursos:** comida, madeira, pedra, ferro, ouro, essencia. **Estações:** primavera, verão, outono, inverno (o inverno é duro). **Dia/noite.**

Responda apenas: "Entendi. Mande o bloco 1."

---

## BLOCO 1 — `personagens.json`

Gere de 18 a 24 personagens com a forma:

```
{ "personagens": [
  { "id": "barao_gaerik", "nome": "...", "titulo": "...", "faccao": "barao|aldeoes|corvos|irmandade|mineiros|cla_pantano|reino|neutro",
    "regiao": "marca|vale_dourado|floresta_corvina|colinas_ferro|pantano_cinza|monte_mosteiro|costa_naufragos|feudo_valmont|porto_grilhao",
    "papel": "inimigo_principal|aliado|mercador|mentor|chefe_opcional|conselheiro|espiao|outro",
    "descricao": "2 a 3 frases", "personalidade": "1 frase", "segredo": "1 frase",
    "falas": { "primeiro_encontro": ["..."], "amistoso": ["..."], "hostil": ["..."], "vitoria": ["..."], "derrota": ["..."] } } ] }
```
Obrigatórios: o Barão (id `barao_gaerik`), 2 conselheiros do jogador (um militar, uma administradora), a chefe da Irmandade da Cinza, a bruxa do Pântano, o líder da Companhia dos Corvos, o líder dos Mineiros, 1 mercador viajante, 1 espião do Barão (id `espiao_cinza`), 4 chefes opcionais (um por região de ilha, fortes, com motivo para existirem), e o guardião do Farol do Porto Grilhão. Cada lista de `falas` com 2 a 3 frases. Mande tudo em português.

---

## BLOCO 2 — `historia.json`

```
{ "prologo": [ { "tela": 1, "titulo": "...", "texto": "..." } ],
  "marcos": [
    { "id": "inverno_que_vem", "titulo": "...", "trilha": "reino|ilha|magia|guerra",
      "carta_abertura": "texto de 4 a 7 frases, com motivo claro do que fazer e por quê",
      "objetivos": [ { "id": "...", "texto": "o que fazer", "dica": "como fazer, concreto" } ],
      "carta_conclusao": "3 a 5 frases", "recompensa_texto": "o que o jogador ganha, em palavras" } ],
  "epilogo_parte1": [ { "tela": 1, "titulo": "...", "texto": "..." } ] }
```
- `prologo`: 4 a 6 telas curtas: queda do pai/antigo rei, a Névoa, por que a Marca é pequena, o Barão, a primeira ameaça.
- `marcos`: **24 marcos**, sendo 8 de `reino`, 6 de `ilha`, 5 de `magia`, 5 de `guerra`. Os marcos de guerra incluem: primeiro saque do Barão (~dia 6), a sabotagem, descobrir a fraqueza dele, a decisão de invadir, a Marcha, o Porto Grilhão e o duelo final. Cada marco com 2 a 4 objetivos.
- Dê ritmo e motivo: cada marco responde "por que isso importa agora". O jogador **nunca pode ficar sem saber o próximo passo**.
- `epilogo_parte1`: 3 telas: o farol se acende, a Névoa abre, o continente aparece.

---

## BLOCO 3 — `missoes.json` (missões secundárias)

```
{ "missoes": [ { "id": "...", "titulo": "...", "regiao": "...", "faccao": "...", "dador": "id_de_personagem",
  "texto": "3 a 5 frases", "tipo": "matar|escoltar|entregar|explorar|defender|roubar|coletar",
  "objetivo": "frase curta", "dificuldade": 1,
  "recompensa": { "ouro": 0, "ferro": 0, "madeira": 0, "pedra": 0, "comida": 0, "essencia": 0, "reputacao_faccao": 0, "item_id": "" },
  "texto_sucesso": "...", "texto_falha": "..." } ] }
```
**40 missões** espalhadas pelas regiões e facções. `dificuldade` de 1 a 10 (começo=1-3, fim=8-10). Essência só em recompensas raras (no máximo 6 missões com essência, e valor 1 ou 2). Quem avança ganha poder real (itens, reputação, aliados).

---

## BLOCO 4 — `eventos.json` (eventos aleatórios)

```
{ "eventos": [ { "id": "...", "titulo": "...", "estacao": "qualquer|primavera|verao|outono|inverno", "gatilho": "dia|noite|colheita|fome|guerra|paz|imposto_alto|moral_baixa|caravana",
  "texto": "3 a 4 frases",
  "escolhas": [ { "texto": "...", "efeito_texto": "o que acontece, em palavras", "efeitos": { "comida": 0, "madeira": 0, "pedra": 0, "ferro": 0, "ouro": 0, "essencia": 0, "moral": 0, "corrupcao": 0, "reputacao_faccao": {} } } ] } ] }
```
**60 eventos**, 2 a 3 escolhas cada, com dilemas reais (não existe escolha só boa). Efeitos pequenos (valores entre -30 e +30; moral e corrupção entre -10 e +10). Misture: doença, deserção, mercador, bandidos, tempestade, nevasca, boatos sobre o Barão, achados mágicos (raros, com preço).

---

## BLOCO 5 — `itens.json` (armas, armaduras, equipamentos)

```
{ "itens": [ { "id": "espada_curta", "nome": "...", "tipo": "arma|armadura|escudo|amuleto|consumivel",
  "classe": "espada|lanca|machado|arco|martelo|leve|media|pesada|outro", "nivel": 1,
  "descricao": "1 a 2 frases", "historia": "1 frase", "origem": "forja|loja|missao|chefe|ruina",
  "poder": 1, "peso": 1, "raridade": "comum|incomum|raro|lendario" } ] }
```
**60 itens** em 5 níveis (`nivel` 1 a 5; `poder`/`peso` na escala 1 a 10). Inclua uma **linha de evolução de arma do rei** (nome que evolui em 5 níveis, de ferro velho a lendária) e uma de armadura. Armas de chefes opcionais únicas. 6 amuletos ligados à magia (com corrupção como tema).

---

## BLOCO 6 — `construcoes_unidades_feiticos.json`

```
{ "construcoes": [ { "id": "...", "nome": "...", "categoria": "producao|armazenamento|defesa|militar|povo|magia|comercio", "nivel_max": 3,
   "descricao": "o que faz, em 1 a 2 frases", "dica_uso": "quando construir, 1 frase", "requer_texto": "o que precisa antes, em palavras" } ],
  "unidades": [ { "id": "...", "nome": "...", "classe": "infantaria|lanceiro|arqueiro|cavalaria|cerco|especial", "nivel_max": 5,
   "descricao": "1 a 2 frases", "forca_texto": "forte contra...", "fraqueza_texto": "fraco contra...", "falas_batalha": ["...","..."] } ],
  "feiticos": [ { "id": "...", "nome": "...", "descricao": "efeito em 1 frase", "preco_texto": "o que custa (essência e corrupção) em palavras", "lore": "2 frases", "risco_texto": "o que dá errado se abusar" } ] }
```
Quantidades: **22 construções** (inclua: casa, fazenda, celeiro, serraria, pedreira, mina de ferro, armazém, paliçada, muralha, torre de vigia, portão, quartel, pátio de treino, forja, curandeiro, mercado, Sala de Guerra, taverna, capela, altar de essência), **14 unidades** (milícia, lanceiro, arqueiro, besteiro, cavaleiro, batedor, espião, carroceiro, ariete, catapulta, etc.), **6 feitiços** (cura, lâmina em brasa, muralha de pedra, tempestade, olhos na névoa, e um proibido de alto preço).

---

## BLOCO 7 — `como_jogar.json` (aba "Como jogar" e dicas)

```
{ "secoes": [ { "id": "...", "titulo": "...", "paragrafos": ["..."], "dicas": ["..."] } ],
  "dicas_carregamento": ["..."], "avisos_inverno": ["..."] }
```
Seções (nesta ordem, explicando como se o jogador nunca tivesse jogado nada): `objetivo`, `controles_toque`, `controles_teclado`, `combate`, `soldados_e_comandos`, `refugio_e_construcao`, `recursos_e_producao`, `impostos_e_moral`, `economia_de_guerra`, `estacoes_e_inverno`, `magia_e_corrupcao`, `o_barao_e_as_ameacas`, `invasao_e_sala_de_guerra`, `ilha_e_nevoa`, `dicas_de_sobrevivencia`. Onde precisar de botões, use os nomes: **Atacar, Esquivar, Bloquear, Comandar, Construir, Mapa, Menu**. **30 dicas de carregamento** (1 frase cada) e **8 avisos de inverno**.

---

## BLOCO 8 — `barao_ia_falas.json` (falas do Barão durante a guerra)

```
{ "mensagens": [ { "id": "...", "quando": "primeiro_saque|sabotagem|espiao_capturado|jogador_forte|jogador_fraco|cerco|retirada|vitoria_barao|derrota_barao|oferta_paz|ameaca",
  "tipo": "carta|arauto|fala_em_batalha", "texto": "2 a 4 frases, na voz dele" } ] }
```
**40 mensagens**, a voz do Barão evolui: no começo despreza o jogador, depois respeita, depois teme. Inclua 3 ofertas de paz (armadilhas ou não, ambíguas) e 3 falas finais conforme o jogador vença por força, astúcia ou magia.
