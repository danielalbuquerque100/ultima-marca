import { readFileSync } from 'node:fs';
import { newGame, step, TIPOS } from '../src/sim/game.js';
import * as Mi from '../src/sim/missoes.js';
const lerJ = (f) => JSON.parse(readFileSync(new URL('../conteudo/' + f, import.meta.url), 'utf8'));
Mi.definirConteudo({ missoes: lerJ('missoes.json').missoes, itens: lerJ('itens.json').itens, historia: lerJ('historia.json'), personagens: lerJ('personagens.json').personagens, unid: lerJ('construcoes_unidades_feiticos.json') });
let falhas = 0; const ok = (c, m) => { console.log((c ? 'OK    ' : 'FALHA ') + m); if (!c) falhas++; };
const g = newGame(); g.semBarao = true; const nada = { mx: 0, my: 0 };
const roda = (s) => { for (let i = 0; i < s * 60; i++) { g.king.hp = g.king.hpMax; step(g, nada, 1 / 60); } };
roda(3);
ok(!g.ents.some((e) => TIPOS[e.tipo].chefeIlha), 'chefes não existem longe do jogador');
const alvo = { ulfgar: 'machado_ulfgar', ironar: 'martelo_ironar', velkan: 'cajado_velkan', alvar: 'sabre_alvar' };
for (const id of Object.keys(alvo)) {
  let b = null;
  // teleporta o rei para perto de cada chefe tentando posições até o chefe nascer
  for (const [dx, dy] of [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8], [15, 15], [-15, -15], [15, -15], [-15, 15]]) {
    for (const base of [[50, 95], [62, 50], [150, 135], [20, 30], [100, 100]]) { /* varredura abaixo */ }
  }
  // varre o mundo em grade grossa até o chefe aparecer
  outer: for (let y = 10; y < 190; y += 20) for (let x = 10; x < 190; x += 20) { g.king.x = x; g.king.y = y; g.t += 0; roda(2.2); b = g.ents.find((e) => e.tipo === id); if (b) break outer; }
  ok(!!b, `${id} nasce quando o rei chega perto`);
  if (b) { g.king.x = b.x - 1; g.king.y = b.y; b.hp = 1; g.king.dano = 99; g.king.face = 0; g.king.atkT = 0; g.king.stam = 100; step(g, { mx: 0, my: 0, atacar: true }, 1 / 60); roda(0.6); ok(g.mi.chefes && g.mi.chefes[id] && g.mi.inv[alvo[id]] === 1, `${id} derrotado dá ${alvo[id]}`); }
}
g.king.nivel = 9; g.mi.marcos = {}; roda(3);
console.log(falhas ? falhas + ' falha(s)' : 'Todos os testes de chefes passaram'); process.exit(falhas ? 1 : 0);
