import { newGame, step, toSave, fromSave, dayOf, ferirRei } from '../src/sim/game.js';
import * as M from '../src/sim/magia.js';
import { walkable } from '../src/sim/world.js';
let falhas = 0;
const ok = (c, n) => { console.log((c ? 'OK    ' : 'FALHA ') + n); if (!c) falhas++; };
const DT = 1 / 60, nada = { mx: 0, my: 0 };
const novo = () => { const g = newGame(1337); g.semBarao = true; return g; };
const vaiA = (g, r) => { g.king.x = r.x; g.king.y = r.y; };

{ const g = novo();
  ok(g.magia.ruinas.length === 5, '5 ruínas na ilha');
  ok(g.magia.ruinas.every((r) => walkable(g.world, r.x, r.y)), 'todas as ruínas estão em chão andável');
  ok(g.magia.essencia === 0 && g.magia.aprendidos.length === 0, 'começa sem essência nem feitiços');
  ok(g.magia.ruinas.reduce((s, r) => s + r.essencia, 0) === 11, 'essência total no mapa é 11 (rara)');
}
{ const g = novo(); const r = g.magia.ruinas[0]; vaiA(g, r);
  for (let i = 0; i < 190; i++) step(g, { ...nada, coletar: true }, DT);
  ok(r.usada && g.magia.essencia === 2, 'segurar coletar 3 s numa ruína dá 2 de essência');
  ok(g.magia.aprendidos.includes('cura'), 'a primeira ruína ensina Cura');
  for (let i = 0; i < 300; i++) step(g, { ...nada, coletar: true }, DT);
  ok(g.magia.essencia === 2, 'a ruína só dá essência uma vez');
}
{ const g = novo(); g.magia.aprendidos = ['cura', 'lamina', 'barreira', 'tempestade']; g.magia.essencia = 10;
  ok(M.podeLancar(g, 'cura') === null, 'pode lançar com essência');
  g.king.hp = 20; step(g, { ...nada, feitico: 'cura' }, DT);
  ok(g.king.hp >= 70 && g.magia.essencia === 9 && g.magia.corrupcao === 8, 'Cura: +50% de vida, custa 1 essência e 8 de corrupção');
  g.magia.corrupcao = 95; ok(!!M.podeLancar(g, 'tempestade'), 'corrupção alta impede lançar (consumiria o rei)');
  g.magia.corrupcao = 0;
  const e = { id: 99, tipo: 'bandido', x: g.king.x + 3, y: g.king.y, hp: 30, kb: 0, kx: 0, ky: 0, wind: 0, cd: 0, flash: 0, face: 0 }; g.ents.push(e);
  step(g, { ...nada, feitico: 'tempestade' }, DT); for (let i = 0; i < 150; i++) step(g, nada, DT);
  ok(g.ents.every((x) => x.id !== 99), 'Tempestade mata um bandido próximo');
  step(g, { ...nada, feitico: 'barreira' }, DT); const hp = g.king.hp;
  ferirRei(g, 30, null); ok(g.king.hp === hp, 'Barreira: o rei não leva dano');
  g.magia.corrupcao = 80; g.magia.barreira = 0; g.king.hurtT = 0;
  ok(M.fatorDanoSofrido(g) > 1.15 && M.fatorFolego(g) < 0.7, 'corrupção alta: mais dano sofrido e menos fôlego');
}
{ const g = novo(); g.magia.corrupcao = 30; g.magia.essencia = 3; g.magia.aprendidos = ['cura']; g.magia.ruinas[1].usada = true;
  const s = toSave(g); const h = fromSave(JSON.parse(JSON.stringify(s)));
  ok(h.magia.corrupcao === 30 && h.magia.essencia === 3 && h.magia.ruinas[1].usada && !h.magia.ruinas[0].usada, 'save/load preserva a magia');
  g.t += 240 * 2; g.diaEco = 1; g.king.x = g.refugio ? g.king.x : g.king.x; for (let i = 0; i < 5; i++) step(g, nada, DT);
  ok(g.magia.corrupcao < 30, 'a corrupção baixa com os dias');
}
console.log(falhas ? falhas + ' FALHA(S)' : 'Todos os testes de magia passaram'); process.exit(falhas ? 1 : 0);
