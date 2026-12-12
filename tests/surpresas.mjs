// Surpresas pelo mundo e castelo que cresce (v4).
import { newGame, step, toSave, fromSave, CAH, castelo } from '../src/sim/game.js';
import * as Su from '../src/sim/surpresas.js';
import * as Ca from '../src/sim/campanha.js';
import * as R from '../src/sim/refugio.js';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA') + ' ' + m); if (!c) falhas++; };
const nada = { mx: 0, my: 0 };
function fora() { const g = newGame(1337); g.camp.i = 2; const k = g.king, r = g.world.regioes.find((x) => x.id === 'vale_dourado'); k.x = r.x; k.y = r.y; k.hp = k.hpMax = 1e9; g.carta = null; g.cartaFila = []; return g; }
// acontecem sozinhas fora de casa
{ const g = fora(); g.sur.t = 0.5; const n0 = g.ents.length; let viu = false; for (let i = 0; i < 20 && !viu; i++) { g.carta = null; step(g, nada, 0.1); viu = !!g.sur.ultima; }
  ok(viu, 'fora do refúgio, uma surpresa acontece: ' + g.sur.ultima); }
{ const g = newGame(1337); g.sur.t = 0.1; for (let i = 0; i < 20; i++) step(g, nada, 0.1); ok(!g.sur.ultima, 'no começo (tutorial) e dentro do refúgio, nada acontece'); }
// cada surpresa funciona
// testa as escolhas diretamente
{ const g = fora(); g.estoque.ouro = 500; g.sur.preco = 100; const inv0 = g.loot.inv.length, n0 = g.ents.length;
  const r = Ca.escolher(g, { chave: 'sur_mercador' }, 0, CAH); ok(g.estoque.ouro === 400 && (g.loot.inv.length > inv0), 'comprar o baú do mercador cobra e dá item: ' + r.slice(0, 40)); }
{ const g = fora(); g.estoque.comida = 50; const vis0 = g.masm.lista.filter((l) => l.vista).length;
  Ca.escolher(g, { chave: 'sur_ferido' }, 0, CAH); ok(g.estoque.comida === 40 && g.masm.lista.filter((l) => l.vista).length === vis0 + 1, 'ajudar o viajante ferido revela uma masmorra no mapa'); }
{ const g = fora(); g.estoque.ouro = 100; const s0 = g.soldados.length; Ca.escolher(g, { chave: 'sur_mercenarios' }, 0, CAH); ok(g.soldados.length === s0 + 3 && g.estoque.ouro === 40, 'contratar mercenários dá 3 soldados por 60 ouro'); }
{ const g = fora(); g.estoque.ouro = 10; const s0 = g.soldados.length; const r = Ca.escolher(g, { chave: 'sur_mercenarios' }, 0, CAH); ok(g.soldados.length === s0 && /não tem/.test(r), 'sem ouro, não contrata'); }
// várias rodadas: todas as surpresas aparecem e nada quebra
{ const g = fora(); const vistas = new Set(); for (let i = 0; i < 400; i++) { g.sur.t = 0; g.carta = null; g.cartaFila = []; g.sur.alvo = null; step(g, nada, 0.05); if (g.sur.ultima) vistas.add(g.sur.ultima); g.ents = g.ents.filter((e) => !e.furia); g.perigos = []; }
  ok(vistas.size === 7, 'as 7 surpresas aparecem com o tempo: ' + [...vistas].join(', ')); }
// estrela caída sobrevive ao save
{ const g = fora(); g.baus.push({ id: 5000, x: g.king.x + 5, y: g.king.y, raridade: 'epico', aberto: false, estrela: true, guardaNasceu: true }); g.sur.n = 1;
  const x = fromSave(JSON.parse(JSON.stringify(toSave(g)))); ok(x.baus.some((b) => b.estrela && !b.aberto), 'a estrela caída continua lá depois de salvar'); }
// castelo
{ const g = newGame(1337); ok((g.castelo || 1) === 1 && R.forte(g).hpMax === 900, 'o jogo começa com o forte de madeira');
  g.camp.i = Ca.PASSOS.findIndex((p) => p.ato === 3); castelo(g); ok(g.castelo === 3 && R.forte(g).hpMax === 1800, 'no ato III o forte vira Castelo da Marca e aguenta mais (' + R.forte(g).hpMax + ')');
  ok([g.carta, ...(g.cartaFila || [])].some((c) => c && /Castelo da Marca/.test(c.titulo)), 'uma cena anuncia o castelo novo');
  const x = fromSave(JSON.parse(JSON.stringify(toSave(g)))); ok(x.castelo === 3, 'o estágio do castelo sobrevive ao save'); }
console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTodos os testes de surpresas e castelo passaram'); process.exit(falhas ? 1 : 0);
