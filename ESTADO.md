# Estado do projeto (atualizar a cada etapa)

Ãšltima atualizaÃ§Ã£o: 11/12/2026

## Etapas
1. [x] Esqueleto: loop, mapa da ilha (200x200, 9 regiÃµes, estradas), rei andando, cÃ¢mera, joystick/teclado, abas Mapa / Como jogar / Menu, save automÃ¡tico, PWA (manifest + service worker), pixel art em atlas. Testes de mundo no Node passam.
2. [x] Rei e combate: golpe em arco, esquiva com invulnerabilidade, fôlego, nível/XP, bandidos e lobos com IA, morte = acorda no dia seguinte ferido (13 testes em tests/combate.mjs)
3. [ ] RefÃºgio (construir, armazÃ©m, muralha/torre/portÃ£o, dia/noite)
4. [ ] Economia e povo
5. [ ] Soldados
6. [ ] IA do BarÃ£o
7. [ ] Magia e corrupÃ§Ã£o
8. [ ] Trilhas, objetivos, Caminho de poder, Sala de Guerra e invasÃ£o
9. [ ] Balanceamento e acabamento

## ConteÃºdo do ChatGPT
Prompt em `conteudo/PROMPT-CHATGPT.md` (blocos 0 a 8). Arquivos esperados em `conteudo/`: personagens.json, historia.json, missoes.json, eventos.json, itens.json, construcoes_unidades_feiticos.json, como_jogar.json, barao_ia_falas.json. Ainda NÃƒO recebidos (11/12). O jogo funciona sem eles (usa textos provisÃ³rios).

## PendÃªncias / observaÃ§Ãµes
- Service worker nÃ£o registra no navegador embutido do app (limitaÃ§Ã£o do painel; testar offline no Chrome real).
- Vazante sÃ³ existe no celular do Daniel: RefÃºgio feito pela descriÃ§Ã£o dele; ajustar se ele mandar print.
- Hospedar para abrir no celular dele (GitHub Pages/Vercel) precisa do ok dele.

