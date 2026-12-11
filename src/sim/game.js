// Estado e regras do jogo (sem nada de tela: dá para rodar no Node).
import { generateWorld, REGIOES, walkable, speedAt } from './world.js';

export const DIA_SEG = 240;              // 1 dia de jogo = 240 s reais (a 1x)
export const DIAS_ESTACAO = 15;
export const ESTACOES = ['Primavera', 'Verão', 'Outono', 'Inverno'];
export const SAVE_KEY = 'ultima-marca-save-v1';

export function newGame(seed = 1337) {
  const world = generateWorld(seed);
  const m = REGIOES[0];
  return {
    seed, world, t: DIA_SEG * 0.25,       // começa às 06:00 do dia 1
    king: { x: m.x + 2.5, y: m.y + 2.5, vx: 0, vy: 0, face: 1, hp: 100, hpMax: 100, stam: 100, stamMax: 100, atkT: 0, dodgeT: 0, dodgeCd: 0 },
  };
}

export const dayOf = (g) => Math.floor(g.t / DIA_SEG) + 1;
export const hourOf = (g) => ((g.t % DIA_SEG) / DIA_SEG) * 24;
export const seasonOf = (g) => ESTACOES[Math.floor((dayOf(g) - 1) / DIAS_ESTACAO) % 4];
export const fmtHora = (g) => { const h = hourOf(g); return String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0'); };
// 0 = dia pleno, 1 = noite profunda
export function noite(g) {
  const h = hourOf(g);
  if (h >= 8 && h <= 17) return 0;
  if (h > 17 && h < 21) return (h - 17) / 4;
  if (h >= 21 || h <= 4) return 1;
  return 1 - (h - 4) / 4;
}

const RAIO = 0.32;
function mover(world, k, dx, dy) {
  const ok = (x, y) => walkable(world, x - RAIO, y - RAIO) && walkable(world, x + RAIO, y - RAIO) && walkable(world, x - RAIO, y + RAIO) && walkable(world, x + RAIO, y + RAIO);
  if (ok(k.x + dx, k.y)) k.x += dx;
  if (ok(k.x, k.y + dy)) k.y += dy;
}

// input: { mx, my (-1..1), atacar, esquivar }
export function step(g, input, dt) {
  g.t += dt;
  const k = g.king;
  k.atkT = Math.max(0, k.atkT - dt);
  k.dodgeT = Math.max(0, k.dodgeT - dt);
  k.dodgeCd = Math.max(0, k.dodgeCd - dt);

  let mx = input.mx || 0, my = input.my || 0;
  const len = Math.hypot(mx, my);
  if (len > 1) { mx /= len; my /= len; }
  if (len > 0.05) k.face = Math.atan2(my, mx);

  if (input.esquivar && k.dodgeCd <= 0 && k.stam >= 25) {
    k.dodgeT = 0.22; k.dodgeCd = 0.6; k.stam -= 25;
    k.vx = Math.cos(k.face) * 11; k.vy = Math.sin(k.face) * 11;
  }
  if (input.atacar && k.atkT <= 0 && k.dodgeT <= 0) k.atkT = 0.3;

  let sx, sy;
  if (k.dodgeT > 0) { sx = k.vx; sy = k.vy; }
  else { const sp = 4.2 * speedAt(g.world, k.x, k.y) * (k.atkT > 0 ? 0.5 : 1); sx = mx * sp; sy = my * sp; }
  mover(g.world, k, sx * dt, sy * dt);
  k.stam = Math.min(k.stamMax, k.stam + 14 * dt);
}

export function toSave(g) { return { v: 1, seed: g.seed, t: g.t, king: g.king }; }
export function fromSave(s) {
  const g = newGame(s.seed);
  g.t = s.t; Object.assign(g.king, s.king);
  return g;
}
