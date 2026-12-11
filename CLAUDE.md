# Última Marca (jogo PWA, projeto do Daniel)

Jogo de ação e sobrevivência medieval, câmera de cima, HTML/JS puro (sem bibliotecas), roda no navegador e no celular. O Daniel não programa: o Claude decide o método, testa e entrega rodando.

## Ideia (resumo)
- Rei de um reino minúsculo na ilha **Aldermar**, cercada pela Névoa. O único farol que abre a Névoa está no Porto Grilhão, nas mãos do **Barão Gaerik de Valmont**, que é uma IA de verdade (sem trapaça de recursos). Derrotar o Barão libera o continente (parte 2).
- A ilha é aberta: 4 trilhas livres (Reino, Ilha, Magia, Guerra). Matar o Barão não é a única atividade.
- Mundo punitivo e justo; começo fraco, fica forte. Magia rara, com preço (essência + corrupção).
- Sempre mostrar o "Próximo objetivo" e como cumprir. Aba "Como jogar" completa.
- Plano completo aprovado: `C:\Users\Usuario\.claude\plans\misty-wondering-deer-of-98373dde-6c41-4b6c-a4af-df3693f85df5.md`

## Estrutura
- `src/sim/` regras e estado (rodam no Node, sem tela). `src/render/` desenho e pixel art (art.js gera atlas uma vez). `src/ui/` entrada e interface. `conteudo/` JSON do ChatGPT (ver PROMPT-CHATGPT.md).
- `tests/run.mjs` testes da simulação: `node tests/run.mjs` (usar `--mapa` para ver o mapa em texto).
- Servidor: `node tools/serve.mjs 8123` ou duplo clique em `JOGAR.bat`.

## Regras de trabalho
- Não mexer no jogo Vazante (outro projeto, só existe no celular dele).
- Pixel art por código, sem imagens externas; tudo pré-renderizado (leveza no celular).
- Não declarar nada pronto sem teste (Node + navegador, desktop e 375x812).
- Chaves/senhas nunca em arquivo. Publicar na internet / criar repositório no GitHub só com o ok do Daniel.
- Texto do jogo em português do Brasil, frases curtas.
- Node: `C:\Program Files\nodejs\node.exe`. Git: `C:\Users\Usuario\.cache\codex-runtimes\codex-primary-runtime\dependencies\native\git\cmd` (pôr no PATH).
