@echo off
title Ultima Marca
cd /d "%~dp0"
echo Abrindo o jogo em http://localhost:8123 ...
echo (Feche esta janela para parar o jogo.)
start "" http://localhost:8123
node tools\serve.mjs 8123
pause
