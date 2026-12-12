// Testes da campanha v4 "A Coroa e a Névoa" (Node, sem navegador).
import { newGame, step, toSave, fromSave, CAH, TIPOS } from '../src/sim/game.js';
import * as Ca from '../src/sim/campanha.js';
import * as Mi from '../src/sim/missoes.js';
import { REGIOES, W } from '../src/sim/world.js';

let falhas = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA') + ' ' + m); if (!c) falhas++; };
const nada = { mx: 0, my: 0 };
const lerTudo = (g) => { let n = 0; while (g.carta && n++ < 200) { if (g.carta.escolhas) Ca.escolher(g, g.carta, 0, CAH); Mi.proximaCarta(g); } };
const rodar = (g, s) => { for (let i = 0; i < s * 10; i++) { step(g, nada, 0.1); lerTudo(g); } };

// mundo maior
ok(W === 630, `mapa novo tem 630 casas de lado (${W})`);
ok(REGIOES.find((r) => r.id === 'porto_grilhao').nivel === 20 && REGIOES[0].nivel === 1, 'cada região tem um nível de perigo');

// 1. a história começa sozinha e mostra quem fala
{
  const g = newGame(1337, { magro: true }); g.semBarao = true;
  for (let i = 0; i < 10; i++) step(g, nada, 0.1);
  let viuAldric = false; let n = 0; while (g.carta && n++ < 50) { if (g.carta.quem === 'aldric') viuAldric = true; Mi.proximaCarta(g); }
  rodar(g, 1);
  ok(viuAldric, 'a primeira cena tem o conselheiro Aldric falando');
  ok(Ca.atual(g).id === 'herdeiro' && g.camp.aberto, 'a primeira missão é "O herdeiro de nada"');
  ok(!!g.alvoCamp || Ca.alvo(g, CAH) === null, 'missão sem lugar fixo não aponta seta');
  // cumpre: machado + fazenda
  g.ferram.machado = 1; g.constr.push({ id: 999, tipo: 'casa', x: 1, y: 1, hp: 100, hpMax: 100 });
  rodar(g, 2);
  ok(Ca.atual(g).id === 'vale', 'com machado e casa a história avança para "O Vale sem Senhor"');
  ok(Ca.alvo(g, CAH) && Ca.alvo(g, CAH).nome === 'Vale Dourado', 'a seta aponta para o Vale Dourado');
}

// 2. escolhas ficam guardadas e passam pelo save
{
  const g = newGame(7, { magro: true }); g.semBarao = true;
  const i = Ca.PASSOS.findIndex((p) => p.id === 'ulfgar'); g.camp.i = i; g.camp.aberto = true;
  g.mi.chefes = { ulfgar: true }; rodar(g, 1);
  ok(Ca.escolha(g, 'carta_ulfgar') === 'aldric', 'a escolha da carta do Ulfgar foi registrada');
  const g2 = fromSave(JSON.parse(JSON.stringify(toSave(g))));
  ok(Ca.escolha(g2, 'carta_ulfgar') === 'aldric' && Ca.atual(g2).id === 'forja', 'escolhas e andamento sobrevivem ao save');
}

// 3. Roderick entra para o grupo e não morre de vez
{
  const g = newGame(3, { magro: true }); g.semBarao = true;
  CAH.companheiro(g, 'roderick'); const r = g.soldados.find((s) => s.heroi === 'roderick');
  ok(!!r && r.hpMax > 95, `Roderick entra como herói forte (vida ${r && r.hpMax})`);
}

// 4. o Porto fica trancado antes da hora; depois, o Barão se rende e o rei decide
{
  const g = newGame(11); g.semCrit = true; g.king.hp = g.king.hpMax = 1e9; g.king.dano = 400;
  g.king.x = g.porto.x; g.king.y = g.porto.y + 6; g.ents = [];
  rodar(g, 1);
  ok(!g.ents.some((e) => e.tipo === 'barao'), 'antes da hora o Barão não aparece (portões trancados)');
  g.camp.i = Ca.PASSOS.findIndex((p) => p.id === 'barao'); g.camp.aberto = true; g.camp.feito.push('postos');
  g.king.x = g.porto.x + 40; rodar(g, 1); g.king.x = g.porto.x; g.king.y = g.porto.y + 3; rodar(g, 1);
  const b = g.ents.find((e) => e.tipo === 'barao');
  ok(!!b, 'na hora certa o Barão espera no Porto');
  ok(b && b.hpMax > TIPOS.barao.hp * 3, `o Barão tem a força da região nível 20 (vida ${b && b.hpMax})`);
  b.hp = b.hpMax * 0.31; g.ents = g.ents.filter((e) => e === b);
  for (let i = 0; i < 40 && !b.rendido; i++) { g.king.face = Math.atan2(b.y - g.king.y, b.x - g.king.x); g.king.x = b.x - Math.cos(g.king.face); g.king.y = b.y - Math.sin(g.king.face); step(g, { ...nada, atacar: true }, 0.1); step(g, nada, 0.3); }
  ok(b.rendido && b.hp > 0, 'quase morto, o Barão se rende em vez de morrer');
  const carta = g.carta && g.carta.chave === 'gaerik' ? g.carta : (g.cartaFila || []).find((c) => c.chave === 'gaerik');
  ok(!!carta, 'aparece a decisão: executar ou poupar');
  Ca.escolher(g, carta, 1, CAH);
  ok(Ca.escolha(g, 'gaerik') === 'poupado' && g.porto.derrotado && !g.vitoria, 'poupar o Barão encerra a batalha, mas o jogo continua');
}

// 5. o final: Aldric aparece no farol, morre, e o epílogo muda com as escolhas
{
  const g = newGame(12); g.semCrit = true; g.king.hp = g.king.hpMax = 1e9; g.king.dano = 5000;
  g.camp.i = Ca.PASSOS.findIndex((p) => p.id === 'final'); g.camp.aberto = true; g.camp.escolhas = { helena: 'confiou', gaerik: 'poupado' };
  g.ents = []; g.king.x = g.porto.x; g.king.y = g.porto.y + 4;
  for (let i = 0; i < 10; i++) step(g, nada, 0.1);
  const a = g.ents.find((e) => e.tipo === 'aldric');
  ok(!!a, 'Aldric, o Arauto da Névoa, aparece no farol');
  a.hp = 1; a.x = g.king.x + 1; a.y = g.king.y; g.king.face = 0; g.ents = g.ents.filter((e) => e === a);
  step(g, { ...nada, atacar: true }, 0.1); for (let i = 0; i < 10; i++) step(g, nada, 0.1);
  ok(g.camp.aldricMorto, 'derrotar Aldric é registrado');
  let txt = ''; for (let i = 0; i < 20; i++) { step(g, nada, 0.6); let n = 0; while (g.carta && n++ < 50) { txt += g.carta.texto + '\n'; Mi.proximaCarta(g); } }
  ok(g.vitoria, 'o fim da campanha é a vitória');
  ok(/tranquei os portões/.test(txt) && /Trinta anos guardando o farol/.test(txt), 'o epílogo conta o que você decidiu (Helena e o Barão)');
}

console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTodos os testes da campanha passaram');
process.exit(falhas ? 1 : 0);
