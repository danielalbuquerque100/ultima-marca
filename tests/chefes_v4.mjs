// Golpes próprios dos chefes da história (v4).
import { newGame, step } from '../src/sim/game.js';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA') + ' ' + m); if (!c) falhas++; };
const nada = { mx: 0, my: 0 };
function arena(tipo, hpFr = 1) {
  const g = newGame(1337); g.semCrit = true; g.soldados = []; g.ents = []; g.semBarao = true;
  const k = g.king; k.x = g.world.regioes[0].x + 2; k.y = g.world.regioes[0].y; k.hp = k.hpMax = 1e9;
  const e = { id: 900, tipo, x: k.x + 4, y: k.y, hp: 1000 * hpFr, hpMax: 1000, dm: 1, kb: 0, kx: 0, ky: 0, wind: 0, cd: 0, flash: 0, face: 0, ancora: { x: k.x + 4, y: k.y } };
  g.ents.push(e); return { g, e };
}
const rodar = (g, s) => { for (let i = 0; i < s * 10; i++) step(g, nada, 0.1); };
const viuPerigo = (g, s) => { for (let i = 0; i < s * 10; i++) { step(g, nada, 0.1); if (g.perigos && g.perigos.length) return true; } return false; };

{ const { g } = arena('ulfgar'); ok(viuPerigo(g, 4), 'Ulfgar avisa a investida no chão'); }
{ const { g } = arena('ulfgar', 0.55); rodar(g, 1); ok(g.ents.filter((x) => x.tipo === 'lobo').length >= 4, 'abaixo de 60% Ulfgar chama a matilha'); }
{ const { g } = arena('ironar'); ok(viuPerigo(g, 4), 'Ironar faz chover pedras avisadas'); }
{ const { g, e } = arena('ironar', 0.45); rodar(g, 3); ok(e.resist > 0 || e.cds.couraca > 0, 'ferido, Ironar se cobre de pedra (resiste ao dano)'); }
{ const { g, e } = arena('velkan'); const x0 = e.x; rodar(g, 3); ok(Math.abs(e.x - x0) > 0.5 || e.y !== g.king.y, 'Velkan some e reaparece perto do rei'); }
{ const { g } = arena('alvar'); ok(viuPerigo(g, 4), 'Alvar levanta as ondas da maré'); }
{ const { g, e } = arena('aldric', 0.3); rodar(g, 6); ok(e.fase === 3 && g.ents.some((x) => x.tipo === 'cultista'), 'Aldric na fase 3 chama sombras e a tempestade'); }
for (const t of ['g_raizes', 'g_tumulo', 'g_lodo', 'g_abade', 'g_jarl', 'g_wyrm']) { const { g } = arena(t); ok(viuPerigo(g, 7), `guardião ${t} usa o golpe próprio`); }
// zona de perigo machuca quem fica e poupa quem esquiva
{ const { g } = arena('ulfgar'); g.ents = []; const k = g.king; k.hp = k.hpMax = 500;
  g.perigos = [{ x: k.x, y: k.y, r: 1.5, t: 0.2, total: 0.2, dano: 50, cor: 'vermelho' }]; rodar(g, 0.5); ok(k.hp < 500, 'ficar dentro do círculo machuca');
  k.hp = 500; k.hurtT = 0; g.perigos = [{ x: k.x, y: k.y, r: 1.5, t: 0.2, total: 0.2, dano: 50, cor: 'vermelho' }]; k.dodgeT = 0.3; step(g, nada, 0.1); step(g, nada, 0.15); ok(k.hp === 500, 'esquivar na hora certa escapa do golpe'); }
console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTodos os testes dos chefes v4 passaram'); process.exit(falhas ? 1 : 0);
