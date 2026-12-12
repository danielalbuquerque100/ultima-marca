import { newGame, step, TIPOS, CAH } from '../src/sim/game.js';
import * as Ca from '../src/sim/campanha.js';
import * as Gu from '../src/sim/guerra.js';
import * as S from '../src/sim/soldados.js';
let falhas = 0; const ok = (c, n) => { console.log((c ? 'OK    ' : 'FALHA ') + n); if (!c) falhas++; };
const DT = 1 / 60, nada = { mx: 0, my: 0 };
const novo = () => { const g = newGame(1337); g.semBarao = true; return g; };
{ const g = novo(); ok(!!g.porto && g.vitoria === false, 'porto existe e não há vitória no começo');
  ok(!!Gu.podeMarchar(g, 4), 'não dá para marchar sem soldados');
  g.soldados = Array.from({ length: 4 }, (_, i) => ({ id: i, tipo: 'milicia', x: g.king.x, y: g.king.y, hp: 40, hpMax: 40, nivel: 1, face: 0 }));
  g.estoque.comida = 10; ok(/Faltam/.test(Gu.podeMarchar(g, 4)), 'sem comida suficiente não marcha');
  g.estoque.comida = 100; const hooks = { msg() {}, darOrdem() {}, capacidade: () => 200 };
  ok(Gu.marchar(g, 4, hooks) === null && g.estoque.comida === 52 && g.invasao.comida === 48, 'marchar 4 dias gasta 48 de comida (4 soldados × 3 × 4)');
  Gu.tickDia(g, hooks); ok(g.invasao.comida === 36, 'a cada dia o exército consome as provisões');
  g.invasao.comida = 5; Gu.tickDia(g, hooks); Gu.tickDia(g, hooks); ok(g.invasao.fome === 2 && g.soldados[0].hp < 40, 'sem comida os soldados enfraquecem');
  Gu.recolher(g, hooks); ok(g.invasao === null, 'recolher encerra a marcha');
}
{ const g = novo(); g.camp.i = Ca.PASSOS.findIndex((p) => p.id === 'barao'); g.camp.feito.push('postos'); g.king.x = g.porto.x; g.king.y = g.porto.y + 8; step(g, nada, DT);
  const chefe = g.ents.find((e) => e.chefe); ok(g.porto.ativo && !!chefe && g.ents.filter((e) => e.porto).length >= 4, 'perto do porto surgem a guarda e o Barão');
  const hp0 = chefe.hp; g.king.x = g.porto.x - 80; step(g, nada, DT); ok(!g.porto.ativo && !g.ents.some((e) => e.porto), 'ao se afastar, a guarnição some e é lembrada');
  g.king.x = g.porto.x; g.king.y = g.porto.y + 8; step(g, nada, DT); ok(g.ents.some((e) => e.chefe), 'ao voltar, o Barão reaparece');
  g.reinos.forEach((r) => { r.derrotado = true; });
  const c2 = g.ents.find((e) => e.chefe); c2.hp = 1; g.king.x = c2.x; g.king.y = c2.y + 1; g.king.face = -Math.PI / 2; g.king.dano = 99;
  for (let i = 0; i < 40 && !c2.rendido; i++) step(g, { ...nada, atacar: true }, DT);
  ok(c2.rendido, 'quase morto, o Barão se rende');
  Ca.escolherGaerik(g, 0, CAH); ok(g.porto.derrotado && c2.hp <= 0 && !g.vitoria, 'executar o Barão toma o Porto, mas a história continua');
}
console.log(falhas ? falhas + ' FALHA(S)' : 'Todos os testes de guerra passaram'); process.exit(falhas ? 1 : 0);
