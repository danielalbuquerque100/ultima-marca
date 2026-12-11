// Testes dos soldados (Node, sem navegador).
import { newGame, step, TIPOS, toSave, fromSave, DIA_SEG } from '../src/sim/game.js';
import * as R from '../src/sim/refugio.js';
import * as E from '../src/sim/economia.js';
import * as S from '../src/sim/soldados.js';

let falhas = 0;
const ok = (c, msg) => { console.log((c ? 'OK   ' : 'FALHA') + ' ' + msg); if (!c) falhas++; };
const nada = { mx: 0, my: 0 };
const rodar = (g, seg) => { for (let i = 0; i < seg * 60; i++) step(g, nada, 1 / 60); };
const rico = () => { const g = newGame(1337); g.ents = []; g.soldados = []; g.semBarao = true; g.proxRaid = 99999; g.estoque = { madeira: 100, pedra: 100, comida: 100, ferro: 60, ouro: 100 }; g.pop = 20; return g; };
const comQuartel = () => { const g = rico(); const f = R.forte(g); R.construir(g, 'quartel', f.x + 6, f.y + 6); g.estoque = { madeira: 100, pedra: 100, comida: 100, ferro: 60, ouro: 100 }; return g; };
const bandido = (g, x, y) => { const e = { id: g.nextId++, tipo: 'bandido', x, y, hp: 30, kb: 0, kx: 0, ky: 0, wind: 0, cd: 0, flash: 0, face: 0 }; g.ents.push(e); return e; };

// 1. Recrutar: exige quartel, camponês livre e recursos
{
  const g = rico();
  ok(S.recrutar(g, 'lanceiro') !== null, 'sem quartel só milícia recruta (lanceiro não)');
  const h = comQuartel();
  const p0 = h.pop, o0 = h.estoque.ouro;
  ok(S.recrutar(h, 'milicia') === null && h.soldados.length === 1 && h.pop === p0 - 1 && h.estoque.ouro === o0 - 10, 'recruta milícia: paga ouro/comida e gasta um camponês');
  h.pop = E.empregados(h); ok(S.recrutar(h, 'milicia') !== null, 'sem camponês livre não recruta');
}

// 2. Capacidade do quartel e tipos que exigem forja
{
  const g = comQuartel();
  for (let i = 0; i < 10; i++) S.recrutar(g, 'milicia');
  ok(g.soldados.length === 10 && S.recrutar(g, 'milicia') !== null, 'quartel (6) + forte (4) abrigam só 10');
  const h = comQuartel(); ok(S.recrutar(h, 'lanceiro') !== null, 'lanceiro exige Forja');
  const f = R.forte(h); R.construir(h, 'forja', f.x - 6, f.y + 6); h.estoque = { madeira: 100, pedra: 100, comida: 100, ferro: 60, ouro: 100 };
  ok(S.recrutar(h, 'lanceiro') === null && S.recrutar(h, 'arqueiro') === null && S.recrutar(h, 'cavaleiro') === null, 'com forja recruta lanceiro, arqueiro e cavaleiro');
}

// 3. Seguir o rei
{
  const g = comQuartel(); S.recrutar(g, 'milicia'); S.recrutar(g, 'milicia');
  g.king.x = R.forte(g).x + 12; g.king.y = R.forte(g).y + 9;
  rodar(g, 10);
  ok(g.soldados.every((s) => Math.hypot(s.x - g.king.x, s.y - g.king.y) < 4), 'soldados acompanham o rei');
}

// 4. Soldados matam um bandido sozinhos
{
  const g = comQuartel(); for (let i = 0; i < 3; i++) S.recrutar(g, 'milicia');
  const f = R.forte(g); g.king.x = f.x + 8; g.king.y = f.y + 8;
  for (const s of g.soldados) { s.x = g.king.x + 1; s.y = g.king.y + 1; }
  bandido(g, g.king.x + 5, g.king.y + 2);
  rodar(g, 15);
  ok(g.ents.length === 0, 'três milicianos matam um bandido');
}

// 5. Inimigos atacam soldados (e soldados podem morrer de vez)
{
  const g = comQuartel(); S.recrutar(g, 'milicia');
  const f = R.forte(g); g.king.x = f.x - 20; g.king.y = f.y - 20; g.king.hp = 100;
  const s = g.soldados[0]; s.x = f.x + 9; s.y = f.y + 9; S.darOrdem(g, 'manter'); g.pontoManter = { x: s.x, y: s.y };
  for (let i = 0; i < 6; i++) bandido(g, s.x + 3 + i * 0.3, s.y);
  rodar(g, 30);
  ok(g.soldados.length === 0, 'seis bandidos matam um miliciano sozinho e ele não volta');
  ok(g.king.hp === 100, 'o rei longe não foi atacado');
}

// 6. Ordens
{
  const g = comQuartel(); S.recrutar(g, 'milicia');
  const f = R.forte(g); const s = g.soldados[0];
  g.king.x = f.x + 20; g.king.y = f.y + 20; s.x = g.king.x; s.y = g.king.y;
  S.darOrdem(g, 'recuar'); rodar(g, 12);
  ok(Math.hypot(s.x - (f.x + 1.5), s.y - (f.y + 4)) < 4, 'recuar leva os soldados ao forte');
  s.x = g.king.x; s.y = g.king.y; S.darOrdem(g, 'manter'); const p = { ...g.pontoManter }; g.king.x -= 15; rodar(g, 5);
  ok(Math.hypot(s.x - p.x, s.y - p.y) < 3, 'manter posição: ficam onde a ordem foi dada');
  S.darOrdem(g, 'atacar'); g.king.x = f.x + 8; g.king.y = f.y + 3; s.x = g.king.x; s.y = g.king.y;
  bandido(g, g.king.x, g.king.y - 12); rodar(g, 14);
  ok(g.ents.length === 0, 'atacar: vão atrás do inimigo distante');
}

// 7. Nível e equipamento
{
  const g = comQuartel(); S.recrutar(g, 'milicia'); const s = g.soldados[0];
  const d0 = S.danoDe(g, s), h0 = s.hpMax;
  const f = R.forte(g); R.construir(g, 'forja', f.x - 6, f.y + 6); g.estoque = { madeira: 100, pedra: 100, comida: 100, ferro: 60, ouro: 100 };
  const dr0 = g.king.dano;
  ok(S.melhorar(g, 'arma') === null && S.danoDe(g, s) > d0 && g.king.dano === dr0 + 3, 'arma melhor aumenta o dano dos soldados e do rei');
  ok(S.melhorar(g, 'armadura') === null && s.hpMax > h0, 'armadura melhor aumenta a vida dos soldados');
  const g2 = comQuartel(); ok(S.melhorar(g2, 'arma') !== null, 'sem forja não melhora');
  let x = 0; while (S.melhorar(g, 'arma') === null) x++; ok(g.equip.arma === 3, `equipamento tem limite (nível ${g.equip.arma})`);
  // nível por abates
  const h = comQuartel(); S.recrutar(h, 'milicia'); const m = h.soldados[0];
  const fh = R.forte(h); h.king.x = fh.x + 8; h.king.y = fh.y + 8; m.x = h.king.x + 1; m.y = h.king.y;
  for (let i = 0; i < 4; i++) { bandido(h, h.king.x + 4, h.king.y + (i - 1.5)); rodar(h, 12); h.king.hp = 100; m.hp = m.hpMax; }
  ok(m.nivel >= 2 || h.soldados.length === 0, `soldado que luta ganha nível (nível ${m.nivel})`);
}

// 8. Arqueiro atira de longe
{
  const g = comQuartel(); const f = R.forte(g); R.construir(g, 'forja', f.x - 6, f.y + 6); g.estoque = { madeira: 100, pedra: 100, comida: 100, ferro: 60, ouro: 100 };
  S.recrutar(g, 'arqueiro'); const a = g.soldados[0];
  g.king.x = f.x + 10; g.king.y = f.y + 9; a.x = g.king.x; a.y = g.king.y;
  const e = bandido(g, a.x + 6, a.y); const hp0 = e.hp;
  for (let i = 0; i < 60 * 2.2; i++) step(g, nada, 1 / 60);
  ok(e.hp < hp0 || g.ents.length === 0, 'arqueiro acerta a 6 tiles de distância');
}

// 9. Cura no refúgio e comida
{
  const g = comQuartel(); S.recrutar(g, 'milicia'); const s = g.soldados[0]; const f = R.forte(g);
  s.hp = 5; s.x = f.x + 1.5; s.y = f.y + 4; g.king.x = s.x; g.king.y = s.y; rodar(g, 15);
  ok(s.hp > 20, `soldado ferido se cura no refúgio (hp ${Math.round(s.hp)})`);
  g.estoque.comida = 50; const c0 = g.estoque.comida; E.tickDia(g, 3, 0, () => 0.5);
  const sem = comQuartel(); sem.estoque.comida = 50; const c1 = sem.estoque.comida; sem.soldados = []; E.tickDia(sem, 3, 0, () => 0.5);
  ok(c0 - g.estoque.comida > c1 - sem.estoque.comida, 'soldados comem comida todo dia');
}

// 10. Salvar e carregar
{
  const g = comQuartel(); S.recrutar(g, 'milicia'); g.soldados[0].nivel = 3; g.equip.arma = 2; S.darOrdem(g, 'atacar');
  const h = fromSave(JSON.parse(JSON.stringify(toSave(g))));
  ok(h.soldados.length === 1 && h.soldados[0].nivel === 3 && h.equip.arma === 2 && h.ordem === 'atacar', 'soldados, equipamento e ordem sobrevivem ao salvar');
}

// 11. Defesa de verdade: rei + 4 soldados contra 6 bandidos vence; rei sozinho nível 1 não
{
  const luta = (n) => {
    const g = comQuartel(); for (let i = 0; i < n; i++) S.recrutar(g, 'milicia');
    const f = R.forte(g); g.king.x = f.x + 9; g.king.y = f.y + 8;
    for (const s of g.soldados) { s.x = g.king.x + 1; s.y = g.king.y + 1; }
    for (let i = 0; i < 6; i++) bandido(g, g.king.x + 6 + (i % 3) * 0.6, g.king.y - 1 + Math.floor(i / 3));
    for (let i = 0; i < 60 * 40; i++) { // rei ataca o mais próximo
      const e = g.ents.slice().sort((a, b) => Math.hypot(a.x - g.king.x, a.y - g.king.y) - Math.hypot(b.x - g.king.x, b.y - g.king.y))[0];
      const inp = e ? { mx: Math.cos(Math.atan2(e.y - g.king.y, e.x - g.king.x)) * 0.6, my: Math.sin(Math.atan2(e.y - g.king.y, e.x - g.king.x)) * 0.6, atacar: i % 30 === 0, esquivar: false } : nada;
      step(g, inp, 1 / 60); if (!g.ents.length) break;
    }
    return { vivos: g.ents.length, soldados: g.soldados.length, mortes: g.mortes };
  };
  const sem = luta(0), com = luta(4);
  ok(com.vivos === 0, `rei + 4 soldados derrotam 6 bandidos (soldados vivos ${com.soldados}, mortes do rei ${com.mortes})`);
  ok(sem.vivos > 0 || sem.mortes > 0, `rei sozinho nível 1 sofre muito contra 6 (inimigos vivos ${sem.vivos}, mortes ${sem.mortes})`);
}

console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTodos os testes de soldados passaram');
process.exit(falhas ? 1 : 0);
