// Testes do Refúgio (Node, sem navegador).
import { newGame, step, dormir, hourOf, dayOf, invasao, morrer, toSave, fromSave, DIA_SEG } from '../src/sim/game.js';
import * as R from '../src/sim/refugio.js';
import { walkable } from '../src/sim/world.js';

let falhas = 0;
const ok = (c, msg) => { console.log((c ? 'OK   ' : 'FALHA') + ' ' + msg); if (!c) falhas++; };
const nada = { mx: 0, my: 0 };
const rodar = (g, seg, inp = nada) => { for (let i = 0; i < seg * 60; i++) step(g, inp, 1 / 60); };
const novo = () => { const g = newGame(1337); g.ents = []; g.semBarao = true; g.proxRaid = 999; return g; };
const rico = () => { const g = novo(); g.estoque = { madeira: 99, pedra: 99, comida: 99, ferro: 20, ouro: 50 }; return g; };
const f0 = (g) => R.forte(g);

// 1. Começa com o forte e recursos
{
  const g = novo();
  ok(!!f0(g) && g.constr.length === 2, 'o jogo começa com o Forte de Madeira e uma fazenda');
  ok(g.estoque.madeira === 60 && g.estoque.comida === 60, 'estoque inicial: 60 madeira, 60 comida');
  ok(!walkable(g.world, f0(g).x + 1.5, f0(g).y + 1.5), 'o forte bloqueia a passagem');
}

// 2. Construir: custo, terreno, sobreposição, distância
{
  const g = novo(); const f = f0(g);
  const r = R.construir(g, 'palicada', f.x + 5, f.y);
  ok(r.ok && g.estoque.madeira === 56, 'paliçada custa 4 madeira e é construída');
  ok(!walkable(g.world, f.x + 5.5, f.y + 0.5), 'paliçada bloqueia o rei');
  ok(!R.construir(g, 'palicada', f.x + 5, f.y).ok, 'não constrói em cima de outra construção');
  ok(!R.construir(g, 'palicada', f.x + 40, f.y).ok, 'não constrói longe demais do forte');
  g.estoque.madeira = 0;
  const sem = R.construir(g, 'casa', f.x + 5, f.y + 3);
  ok(!sem.ok && /Faltam/.test(sem.motivo), `sem recursos não constrói (${sem.motivo})`);
  ok(!R.construir(g, 'forte', f.x + 5, f.y + 6).ok, 'só pode haver um forte');
}

// 3. Portão: rei passa, inimigo não
{
  const g = rico(); const f = f0(g);
  R.construir(g, 'portao', f.x + 6, f.y);
  ok(walkable(g.world, f.x + 6.5, f.y + 0.5, false) && !walkable(g.world, f.x + 6.5, f.y + 0.5, true), 'portão deixa o rei passar e barra inimigos');
}

// 4. Armazém aumenta capacidade; carga é guardada ao entrar e perdida ao morrer
{
  const g = novo(); const f = f0(g);
  ok(R.capacidade(g) === 100, 'capacidade inicial 100');
  R.construir(g, 'armazem', f.x + 5, f.y + 3);
  ok(R.capacidade(g) === 200, 'armazém soma +100 de capacidade');
  g.king.x = f.x + 5; g.king.y = f.y + 6; g.carga.madeira = 12; g.carga.pedra = 3;
  step(g, nada, 1 / 60);
  ok(g.carga.madeira === 0 && g.estoque.madeira === 60 - 40 + 12, `carga guardada ao entrar no refúgio (madeira ${g.estoque.madeira})`);
  g.king.x = f.x + 30; g.king.y = f.y; g.carga.madeira = 9; morrer(g);
  ok(R.cargaTotal(g) === 0, 'morrer faz perder o que estava carregando');
}

// 5. Coletar madeira numa floresta
{
  const g = novo(); const k = g.king;
  let achou = null;
  const W0 = g.world.w; for (let y = 2; y < g.world.h - 2 && !achou; y++) for (let x = 2; x < W0 - 2 && !achou; x++) if (g.world.tiles[y * W0 + x] === 4 && g.world.tiles[y * W0 + x - 1] === 3) achou = [x, y];
  k.x = achou[0] - 0.5; k.y = achou[1] + 0.5; k.face = 0;
  rodar(g, 3, { ...nada, coletar: true });
  ok(g.carga.madeira >= 3, `coletar 3 s numa árvore rende madeira (${g.carga.madeira})`);
  g.carga.madeira = R.CARGA_MAX; rodar(g, 2, { ...nada, coletar: true });
  ok(R.cargaTotal(g) === R.CARGA_MAX, 'carga máxima respeitada');
}

// 6. Reparar
{
  const g = novo(); const f = f0(g); const k = g.king;
  const b = R.construir(g, 'muralha', f.x + 5, f.y + 4); g.estoque.pedra = 50; g.estoque.madeira = 20; b.b.hp = 100;
  k.x = f.x + 4.2; k.y = f.y + 4.5; k.face = 0; rodar(g, 2.2, { ...nada, coletar: true });
  ok(b.b.hp > 100 && g.estoque.madeira < 20, `reparar usa madeira do estoque (hp ${Math.round(b.b.hp)})`);
}

// 7. Torre atira e mata invasores
{
  const g = rico(); const f = f0(g);
  R.construir(g, 'torre', f.x + 5, f.y + 4);
  g.ents.push({ id: 99, tipo: 'bandido', x: f.x + 9, y: f.y + 5, hp: 30, kb: 0, kx: 0, ky: 0, wind: 0, cd: 0, flash: 0, face: 0 });
  g.king.x = f.x - 8; g.king.y = f.y + 9;
  rodar(g, 8);
  ok(g.ents.length === 0, 'torre de vigia derruba um bandido sozinha');
}

// 8. Invasores atacam as construções e destroem uma paliçada sem defesa
{
  const g = novo(); const f = f0(g);
  g.king.x = f.x - 8; g.king.y = f.y + 12;      // rei longe
  const p = R.construir(g, 'palicada', f.x + 4, f.y - 3).b;
  g.ents.push({ id: 98, tipo: 'bandido', x: f.x + 4, y: f.y - 9, hp: 30, kb: 0, kx: 0, ky: 0, wind: 0, cd: 0, flash: 0, face: 0, raid: true });
  rodar(g, 40);
  ok(g.constr.length < 2 || p.hp < p.hpMax, `invasor ataca construções (paliçada hp ${Math.round(p.hp)}/${p.hpMax}, construções ${g.constr.length})`);
}

// 9. Dormir: só à noite, dentro do refúgio e sem inimigos; acorda às 6h curado
{
  const g = novo(); const f = f0(g); const k = g.king;
  k.x = f.x + 1.5; k.y = f.y + 4; k.hp = 20;
  ok(dormir(g) !== null, 'de dia não dá para dormir');
  g.t = DIA_SEG * (19 / 24);
  ok(dormir(g) === null && g.dormindo, 'à noite dentro do refúgio dá para dormir');
  for (let i = 0; i < 60 * 240 && g.dormindo; i++) step(g, nada, 1 / 60 * 8);
  ok(!g.dormindo && hourOf(g) >= 6 && hourOf(g) < 12 && k.hp === k.hpMax, `acorda de manhã curado (hora ${hourOf(g).toFixed(1)}, hp ${Math.round(k.hp)})`);
}
{
  const g = novo(); const f = f0(g);
  g.king.x = f.x + 1.5; g.king.y = f.y + 4; g.t = DIA_SEG * (20 / 24);
  g.ents.push({ id: 97, tipo: 'lobo', x: f.x + 10, y: f.y, hp: 16, kb: 0, kx: 0, ky: 0, wind: 0, cd: 0, flash: 0, face: 0 });
  ok(dormir(g) !== null, 'com inimigo por perto não dá para dormir');
}

// 10. Invasão: aparece à noite no dia 3 e tem tamanho crescente
{
  const g = newGame(1337); g.ents = []; g.semBarao = true; g.proxRaid = 3; g.king.x = 10; g.king.y = 10;
  g.t = DIA_SEG * 2 + DIA_SEG * (20.9 / 24);
  rodar(g, 12);
  ok(g.raids >= 1 && g.ents.some((e) => e.raid), `primeira invasão chega na noite do dia 3 (${g.ents.length} invasores)`);
}

// 11. Salvar e carregar preserva construções
{
  const g = rico(); const f = f0(g);
  R.construir(g, 'torre', f.x + 5, f.y + 4); g.estoque.ouro = 77;
  const h = fromSave(JSON.parse(JSON.stringify(toSave(g))));
  ok(h.constr.length === 3 && h.estoque.ouro === 77 && !walkable(h.world, f.x + 5.5, f.y + 4.5), 'salvar/carregar preserva construções, estoque e colisão');
}

// 12. Queda do forte = fim de jogo
{
  const g = novo(); R.danificar(g, f0(g), 99999);
  ok(g.fimDeJogo, 'se o forte cai, o reino acaba');
}

console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTodos os testes do refúgio passaram');
process.exit(falhas ? 1 : 0);
