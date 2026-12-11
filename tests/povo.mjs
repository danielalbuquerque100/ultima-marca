import { newGame, step, TIPOS } from '../src/sim/game.js';
import * as R from '../src/sim/refugio.js';
import * as P from '../src/sim/povo.js';
import assert from 'node:assert/strict';
const g = newGame(1); g.semBarao = true;
for (let i = 0; i < 180; i++) step(g, {}, 1 / 30);
assert.equal(g.aldeoes.length, Math.min(g.pop, P.MAX_VISIVEL), 'um aldeão visível por camponês');
assert.ok(g.aldeoes.every((a) => a.civil && a.hp > 0));
// um bandido perto de um aldeão o mata e a população cai
const a = g.aldeoes[0]; const pop0 = g.pop;
g.ents.push({ id: 9999, tipo: 'bandido', x: a.x + 0.5, y: a.y, hp: 30, kb: 0, kx: 0, ky: 0, wind: 0, cd: 0, flash: 0, face: 0 });
g.king.x = 5; g.king.y = 5;
for (let i = 0; i < 900 && g.pop === pop0; i++) { g.ents.forEach((e) => { if (e.id === 9999) { e.hp = 30; } }); step(g, {}, 1 / 30); }
assert.ok(g.pop < pop0, 'aldeão morto reduz a população');
console.log('Todos os testes do povo passaram');
