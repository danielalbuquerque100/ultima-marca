// Testes de missões, itens, marcos e história.
import { readFileSync } from 'node:fs';
import { newGame, step } from '../src/sim/game.js';
import * as Mi from '../src/sim/missoes.js';
const lerJ = (f) => JSON.parse(readFileSync(new URL('../conteudo/' + f, import.meta.url), 'utf8'));
Mi.definirConteudo({ missoes: lerJ('missoes.json').missoes, itens: lerJ('itens.json').itens, historia: lerJ('historia.json'), personagens: lerJ('personagens.json').personagens, unid: lerJ('construcoes_unidades_feiticos.json') });
let falhas = 0; const ok = (c, m) => { console.log((c ? 'OK    ' : 'FALHA ') + m); if (!c) falhas++; };
const h = { msg: () => {}, xp: (g, x) => { g.king.xp += x; } };
const g = newGame(); g.semBarao = true;
const nada = { mx: 0, my: 0 };
const roda = (s) => { for (let i = 0; i < s * 60; i++) step(g, nada, 1 / 60); };
roda(2);
ok(g.carta && g.carta.titulo, 'prólogo entra na fila de cartas');
let n = 0; while (g.carta && n < 20) { Mi.proximaCarta(g); n++; } ok(n >= 5, `prólogo tem ${n} telas`);
ok(Mi.todasMissoes().length === 40 && Mi.todosItens().length === 60, 'conteúdo carregado (40 missões, 60 itens)');
// todas as missões têm plano válido
ok(Mi.todasMissoes().every((m) => { const p = Mi.plano(m); return p.pagar || p.ir || p.matar; }), 'toda missão tem exigência verificável');
// missão de coleta
const mc = Mi.todasMissoes().find((m) => m.tipo === 'coletar' && m.dificuldade === 1);
ok(Mi.aceitar(g, mc.id, h) === null, 'aceita missão de coleta nível 1');
const pg = Mi.plano(mc).pagar; g.estoque[pg.rec] = pg.qtd + 3; Mi.entregar(g, mc.id, h); roda(1.2);
ok(g.mi.feitas.includes(mc.id), `coleta concluída ao entregar ${pg.qtd} de ${pg.rec}`);
// missão de exploração: permanece na região
g.king.nivel = 6;
const me = Mi.todasMissoes().find((m) => m.tipo === 'explorar' && m.regiao === 'marca');
Mi.aceitar(g, me.id, h); const tneed = Mi.plano(me).ir; roda(tneed + 3);
ok(g.mi.feitas.includes(me.id), `exploração concluída após ${tneed}s na região`);
// limite de 3 ativas e nível mínimo
g.king.nivel = 1; const duras = Mi.todasMissoes().filter((m) => m.dificuldade >= 5);
ok(Mi.aceitar(g, duras[0].id, h) !== null, 'missão difícil exige nível');
// itens: equipar, bônus, nível
Mi.darItem(g, 'espada_curta'); g.king.nivel = 1; ok(Mi.equipar(g, 'espada_curta') === null && Mi.bonusDano(g) > 0, 'equipa arma e ganha dano');
const forte = Mi.todosItens().filter((i) => i.nivel === 5 && i.tipo === 'arma')[0]; Mi.darItem(g, forte.id); ok(Mi.equipar(g, forte.id) !== null, 'item de nível 5 trava no nível 1');
Mi.darItem(g, 'armadura_rei_2'); g.king.nivel = 3; Mi.equipar(g, 'armadura_rei_2'); ok(Mi.fatorDefesa(g) < 1, 'armadura reduz dano sofrido');
g.king.nivel = 9; const am = Mi.todosItens().filter((i) => i.tipo === 'amuleto').sort((a, b) => a.nivel - b.nivel)[0]; Mi.darItem(g, am.id); const hp0 = g.king.hpMax; Mi.equipar(g, am.id); ok(g.king.hpMax > hp0, 'amuleto aumenta vida máxima'); Mi.desequipar(g, 'amuleto'); ok(g.king.hpMax === hp0, 'tirar o amuleto devolve a vida máxima');
// loja e forja exigem prédios
g.estoque.ouro = 500; const lj = Mi.todosItens().find((i) => i.origem === 'loja' && i.nivel === 1); Mi.comprar(g, lj.id, h); ok(!g.mi.inv[lj.id], 'loja exige Mercado');
// marcos
roda(2); g.estoque.comida = 100; g.constr.push({ tipo: 'fazenda', x: 1, y: 1, w: 3, h: 3, hp: 99 }); roda(2.5);
ok(g.mi.marcos.inverno_que_vem === 'feito', 'marco "O Inverno que Virá" conclui (fazenda + 60 de comida)');
ok(g.carta || (g.cartaFila && g.cartaFila.length), 'cartas de marco entram na fila');
// save/load
import('../src/sim/game.js').then(({ toSave, fromSave }) => { const s = JSON.parse(JSON.stringify(toSave(g))); const g2 = fromSave(s); ok(g2.mi.feitas.length === g.mi.feitas.length && g2.mi.marcos.inverno_que_vem === 'feito', 'save/load preserva missões e marcos'); console.log(falhas ? `${falhas} falha(s)` : 'Todos os testes de missões passaram'); process.exit(falhas ? 1 : 0); });
