// Testes da economia (Node, sem navegador): simulação de dias sem jogador.
import { newGame, step, dayOf, seasonOf, DIA_SEG } from '../src/sim/game.js';
import * as R from '../src/sim/refugio.js';
import * as E from '../src/sim/economia.js';

let falhas = 0;
const ok = (c, msg) => { console.log((c ? 'OK   ' : 'FALHA') + ' ' + msg); if (!c) falhas++; };
const nada = { mx: 0, my: 0 };
const novo = () => { const g = newGame(1337); g.ents = []; g.soldados = []; g.semBarao = true; g.proxRaid = 99999; return g; };
// roda N dias com o rei parado dentro do refúgio (seguro)
const dias = (g, n) => { const alvo = g.t + n * DIA_SEG; while (g.t < alvo) step(g, nada, 0.5); };
const rnd = () => 0.5;

// 1. Começa com fazenda e 4 pessoas trabalhando
{
  const g = novo();
  ok(g.pop === 4 && E.empregados(g) === 3 && E.ocioso(g) === 1, `começa com 4 pessoas, 3 na fazenda, 1 ociosa`);
  ok(E.alojamento(g) === 4, 'forte abriga 4');
}

// 2. Um dia de produção e consumo (primavera)
{
  const g = novo(); const c0 = g.estoque.comida;
  const L = E.tickDia(g, 2, 0, rnd);
  ok(g.estoque.comida === c0 + 18 - 8, `fazenda 3×6 = +18, 4 pessoas comem 8 (comida ${c0} → ${g.estoque.comida})`);
  ok(L.length >= 2, 'o relatório do dia tem linhas');
}

// 3. Inverno: a fazenda quase não produz e a comida acaba sem estoque
{
  const g = novo(); g.estoque.comida = 0;
  E.tickDia(g, 50, 3, rnd);
  ok(g.fome === 1 && g.moral < 60, `inverno sem estoque dá fome (fome ${g.fome}, moral ${Math.round(g.moral)})`);
  E.tickDia(g, 51, 3, rnd);
  ok(g.pop === 3, 'dois dias de fome: alguém morre');
}

// 4. Trabalhadores: atribuir respeita vagas e ociosos
{
  const g = novo(); const f = R.forte(g);
  R.construir(g, 'serraria', f.x + 6, f.y + 6); g.estoque.madeira = 99; g.estoque.pedra = 99;
  const s = g.constr.find((b) => b.tipo === 'serraria');
  ok(E.atribuir(g, s.id, 1) && s.trab === 1, 'põe o ocioso para trabalhar na serraria');
  ok(!E.atribuir(g, s.id, 1), 'sem ociosos não dá para colocar mais');
  ok(!E.atribuir(g, s.id, -2), 'não tira mais do que há');
}

// 5. Impostos: dão ouro e custam moral
{
  const a = novo(), b = novo(); a.imposto = 0; b.imposto = 3;
  for (let d = 2; d < 8; d++) { E.tickDia(a, d, 0, rnd); E.tickDia(b, d, 0, rnd); }
  ok(b.estoque.ouro > a.estoque.ouro, `imposto alto rende mais ouro (${a.estoque.ouro} vs ${b.estoque.ouro})`);
  ok(b.moral < a.moral, `imposto alto derruba a moral (${Math.round(a.moral)} vs ${Math.round(b.moral)})`);
}

// 6. Casas atraem gente (se há comida e moral)
{
  const g = novo(); const f = R.forte(g); g.estoque.madeira = 200;
  R.construir(g, 'casa', f.x + 6, f.y + 6);
  ok(E.alojamento(g) === 8, 'casa abriga mais 4');
  for (let d = 2; d < 10; d++) E.tickDia(g, d, 0, rnd);
  ok(g.pop > 4 && g.pop <= 8, `com casa e comida a população cresce (${g.pop})`);
}

// 7. Economia de guerra: mais produção de recursos de guerra, mais impostos, custa moral; colapsa
{
  const a = novo(), b = novo(); const f = R.forte(a);
  for (const g of [a, b]) { g.estoque.madeira = 300; g.estoque.pedra = 100; R.construir(g, 'serraria', f.x + 6, f.y + 6); const s = g.constr.find((x) => x.tipo === 'serraria'); s.trab = 1; g.pop = 6; g.moral = 70; g.estoque.comida = 500; }
  b.guerra = true;
  E.tickDia(a, 2, 0, rnd); E.tickDia(b, 2, 0, rnd);
  ok(b.estoque.madeira >= a.estoque.madeira, 'guerra produz ao menos igual de madeira');
  ok(b.moral < a.moral, 'guerra custa moral');
  const c = novo(); c.moral = 30; ok(E.definirGuerra(c, true) === null, 'moral 30 ainda liga a guerra');
  c.moral = 10; ok(E.definirGuerra(c, true) !== null, 'moral baixa demais não liga a guerra');
  const d = novo(); d.guerra = true; d.moral = 5; d.imposto = 3; E.tickDia(d, 2, 0, rnd);
  ok(!d.guerra, 'a economia de guerra colapsa se o povo não aguenta');
}

// 8. Mercado: comprar e vender
{
  const g = novo(); const f = R.forte(g);
  ok(E.comprar(g, 'madeira', 5) !== null, 'sem mercado não compra');
  g.estoque.madeira = 100; g.estoque.pedra = 100; R.construir(g, 'mercado', f.x + 6, f.y + 6);
  g.estoque.ouro = 50;
  const m0 = g.estoque.madeira, o0 = g.estoque.ouro;
  ok(E.vender(g, 'madeira', 10) === null && g.estoque.madeira === m0 - 10 && g.estoque.ouro > o0, 'vende madeira por ouro');
  const o1 = g.estoque.ouro; ok(E.comprar(g, 'pedra', 5) === null && g.estoque.ouro < o1, 'compra pedra com ouro');
  ok(E.precoCompra(g, 'ferro') > E.precoVenda(g, 'ferro'), 'comprar é mais caro que vender');
}

// 9. Simulação longa sem jogador (60 dias): estável, sem números absurdos
{
  const g = novo();
  const f = R.forte(g); g.estoque.madeira = 100; R.construir(g, 'casa', f.x + 6, f.y + 6);
  const faz = g.constr.find((b) => b.tipo === 'fazenda'); faz.trab = 3;
  let minPop = 99;
  for (let d = 0; d < 60; d++) { dias(g, 1); minPop = Math.min(minPop, g.pop); }
  ok(dayOf(g) >= 60 && !g.fimDeJogo, `60 dias passam (dia ${dayOf(g)}, ${seasonOf(g)})`);
  ok(g.pop >= 1 && g.pop <= E.alojamento(g), `população fica entre 1 e o alojamento (${g.pop})`);
  ok(Object.values(g.estoque).every((v) => v >= 0 && v <= R.capacidade(g)), 'estoques nunca negativos nem acima do limite');
  ok(g.moral >= 0 && g.moral <= 100, `moral válida (${Math.round(g.moral)})`);
}

// 10. Salvar/carregar preserva a economia
{
  const g = novo(); g.pop = 7; g.moral = 33; g.imposto = 2; g.guerra = true;
  const mod = await import('../src/sim/game.js');
  const h = mod.fromSave(JSON.parse(JSON.stringify(mod.toSave(g))));
  ok(h.pop === 7 && h.moral === 33 && h.imposto === 2 && h.guerra === true, 'economia sobrevive ao salvar/carregar');
}

console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTodos os testes de economia passaram');
process.exit(falhas ? 1 : 0);
