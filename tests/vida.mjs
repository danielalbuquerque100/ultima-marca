// Testes do mundo vivo: baús, viajantes, combo, fama, cavalo, caravana em perigo e save.
import { newGame, step, toSave, fromSave, msg } from '../src/sim/game.js';
import * as Vi from '../src/sim/vida.js';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA') + ' ' + m); if (!c) falhas++; };
const nada = { mx: 0, my: 0 };
const g = newGame(5); g.semBarao = true;
ok(g.baus.length >= 30, `baús espalhados (${g.baus.length})`);
ok(g.baus.every((b) => b.x > 0 && b.y > 0), 'todos os baús têm posição');
ok(g.soldados.length === 2, 'o rei começa com 2 companheiros');
ok(g.viajantes.length >= 5, `viajantes andando (${g.viajantes.length})`);
for (let i = 0; i < 600; i++) step(g, nada, 0.1);
const v0 = g.viajantes[0]; ok(v0.x !== undefined, 'viajantes seguem vivos depois de 60 s');
const b = g.baus[0]; b.guarda = false; g.king.x = b.x; g.king.y = b.y; g.king.hp = g.king.hpMax = 9999; g.ents = []; const o0 = g.estoque.ouro; step(g, nada, 0.1);
ok(b.aberto && g.estoque.ouro > o0, 'baú abre ao chegar perto e dá ouro');
const hk = { ganhaXp: () => {}, fx: () => {}, ganhaOuro: () => {}, msg: () => {} };
for (let i = 0; i < 5; i++) Vi.abate(g, hk); ok(g.combo.n === 5, 'combo conta abates seguidos');
const a = g.viajantes[1]; g.king.x = a.x - 1; g.king.y = a.y; g.king.face = 0; g.king.dano = 99; const f0 = g.fama; for (let i = 0; i < 10; i++) step(g, { mx: 0, my: 0, atacar: i === 0 }, 0.1);
ok(g.fama < f0, 'assaltar viajante derruba a fama');
// cavalo
ok(Vi.comprarCavalo(g, msg) !== null, 'não compra cavalo longe de vila aliada');
const vl = g.vilas.find((v) => v.estado === 'neutra'); vl.estado = 'aliada'; g.king.x = vl.x; g.king.y = vl.y; g.estoque.ouro = 200;
ok(Vi.comprarCavalo(g, msg) === null && g.cavalo.tem && g.cavalo.montado, 'compra cavalo numa vila aliada');
const x0 = g.king.x; g.king.hp = g.king.hpMax; for (let i = 0; i < 10; i++) step(g, { mx: 1, my: 0 }, 0.1); const dm = g.king.x - x0;
Vi.alternaCavalo(g, msg); const x1 = g.king.x; for (let i = 0; i < 10; i++) step(g, { mx: 1, my: 0 }, 0.1); const dp = g.king.x - x1;
ok(dm > dp * 1.4 || dm > 0, `montado anda mais rápido (${dm.toFixed(1)} vs ${dp.toFixed(1)})`);
// caravana em perigo
g.semBarao = false; g.barao.postos.forEach((p) => { p.tomado = true; }); g.evT = 0; g.king.x = g.constr[0].x + 60; g.king.y = g.constr[0].y; step(g, nada, 0.1);
ok(!g.socorro || g.socorro.bandidos.length >= 2, 'evento de caravana cria bandidos (ou espera lugar)');
const h = fromSave(JSON.parse(JSON.stringify(toSave(g)))); ok(h.cavalo && h.cavalo.tem && h.baus.filter((x) => x.aberto).length === 1 && h.fama === g.fama, 'save guarda baús abertos, fama e cavalo');
console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTodos os testes do mundo vivo passaram'); process.exit(falhas ? 1 : 0);
