// Masmorras (v4): entrar, 3 ondas, guardião, prêmio, desistir, save.
import { newGame, step, toSave, fromSave, TIPOS } from '../src/sim/game.js';
import * as Ms from '../src/sim/masmorras.js';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA') + ' ' + m); if (!c) falhas++; };
const nada = { mx: 0, my: 0 };
const g = newGame(1337); g.semBarao = true; g.semCrit = true; const k = g.king;
ok(g.masm.lista.filter((l) => !l.abismo).length === 6 && g.masm.lista.some((l) => l.abismo), '6 masmorras e o Abismo espalhados pela ilha');
ok(g.masm.lista.every((l) => l.x > 0 && l.y > 0 && l.x < g.world.w && l.y < g.world.h), 'todas dentro do mapa');
ok(Object.keys(TIPOS).filter((t) => t.startsWith('g_')).length === 6, '6 guardiões diferentes');
const l = g.masm.lista[0];
k.x = l.x; k.y = l.y + 1; k.hp = k.hpMax = 1e9; for (let i = 0; i < 6; i++) step(g, nada, 0.1);
ok(l.vista, 'chegar perto revela a masmorra no mapa');
ok(g.masm.ativa && g.masm.ativa.onda === 1, 'na entrada, a masmorra começa (onda 1)');
const n1 = g.ents.filter((e) => e.masm === l.id).length; ok(n1 >= 5, `a primeira onda tem ${n1} inimigos`);
const matar = () => { for (const e of g.ents) if (e.masm === l.id) e.hp = 0; };
for (let w = 2; w <= 3; w++) { matar(); for (let i = 0; i < 40; i++) step(g, nada, 0.1); }
ok(g.masm.ativa && g.masm.ativa.onda === 3, 'as ondas avançam até a 3');
matar(); for (let i = 0; i < 40; i++) step(g, nada, 0.1);
const guard = g.ents.find((e) => e.masm === l.id && e.tipo.startsWith('g_') && e.hp > 0); ok(!!guard, 'depois da 3ª onda o guardião aparece: ' + (guard && TIPOS[guard.tipo].nome));
const inv0 = g.loot.inv.length, ouro0 = g.estoque.ouro; matar(); for (let i = 0; i < 10; i++) step(g, nada, 0.1);
ok(Ms.feita(g, l.id) && !g.masm.ativa, 'vencer o guardião limpa a masmorra');
ok(g.loot.inv.length >= inv0 + 2 && g.estoque.ouro > ouro0, 'o prêmio vem: itens raros e ouro');
for (let i = 0; i < 20; i++) step(g, nada, 0.1); ok(!g.masm.ativa, 'masmorra limpa não recomeça');
// desistir
const l2 = g.masm.lista[1]; k.x = l2.x; k.y = l2.y + 1; for (let i = 0; i < 6; i++) step(g, nada, 0.1);
ok(g.masm.ativa && g.masm.ativa.id === l2.id, 'outra masmorra começa');
k.x = l2.x + 40; for (let i = 0; i < 6; i++) step(g, nada, 0.1);
ok(!g.masm.ativa && !g.ents.some((e) => e.masm === l2.id), 'afastar-se desiste e limpa os inimigos');
const x = fromSave(JSON.parse(JSON.stringify(toSave(g))));
ok(Ms.feita(x, l.id) && !Ms.feita(x, l2.id) && x.masm.lista[1].vista, 'masmorras limpas e vistas sobrevivem ao save');
{ const g2 = newGame(1337); const E = g2.explor, n0 = E.d.reduce((a, b) => a + b, 0); g2.king.x += 60; g2.semBarao = true; for (let i = 0; i < 10; i++) step(g2, nada, 0.1);
  const n1 = E.d.reduce((a, b) => a + b, 0); ok(n0 > 0 && n1 > n0, 'andar revela o mapa (' + n0 + ' -> ' + n1 + ' células)');
  const y = fromSave(JSON.parse(JSON.stringify(toSave(g2)))); ok(y.explor.d.reduce((a, b) => a + b, 0) >= n1, 'o que foi explorado sobrevive ao save'); }
console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTodos os testes de masmorras passaram'); process.exit(falhas ? 1 : 0);
