# Estado do projeto (atualizar a cada etapa)

Última atualização: 11/12/2026

## Etapas
1. [x] Esqueleto: loop, mapa da ilha (200x200, 9 regiões, estradas), rei andando, câmera, joystick/teclado, abas Mapa / Como jogar / Menu, save automático, PWA (manifest + service worker), pixel art em atlas. Testes de mundo no Node passam.
2. [ ] Rei e combate (inimigos de teste, dano, vida, esquiva de verdade)
3. [ ] Refúgio (construir, armazém, muralha/torre/portão, dia/noite)
4. [ ] Economia e povo
5. [ ] Soldados
6. [ ] IA do Barão
7. [ ] Magia e corrupção
8. [ ] Trilhas, objetivos, Caminho de poder, Sala de Guerra e invasão
9. [ ] Balanceamento e acabamento

## Conteúdo do ChatGPT
Prompt em `conteudo/PROMPT-CHATGPT.md` (blocos 0 a 8). Arquivos esperados em `conteudo/`: personagens.json, historia.json, missoes.json, eventos.json, itens.json, construcoes_unidades_feiticos.json, como_jogar.json, barao_ia_falas.json. Ainda NÃO recebidos (11/12). O jogo funciona sem eles (usa textos provisórios).

## Pendências / observações
- Service worker não registra no navegador embutido do app (limitação do painel; testar offline no Chrome real).
- Vazante só existe no celular do Daniel: Refúgio feito pela descrição dele; ajustar se ele mandar print.
- Hospedar para abrir no celular dele (GitHub Pages/Vercel) precisa do ok dele.
