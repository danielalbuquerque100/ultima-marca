// Escudeiro: um ajudante de verdade. Dê uma ordem e ele cumpre sozinho: cortar madeira, quebrar pedra,
// levantar uma paliçada em volta do forte, consertar o que foi quebrado, guardar um ponto ou seguir você.
// Ele também luta contra quem chegar perto.
import { walkable, tileAt, T } from './world.js';
import * as R from './refugio.js';

export const ORDENS = {
  seguir: { nome: 'Seguir', icone: '🚶', desc: 'Anda ao seu lado e ajuda na luta.' },
  madeira: { nome: 'Cortar madeira', icone: '🪓', desc: 'Vai à floresta mais próxima do forte, corta árvores e leva a madeira para o estoque.' },
  pedra: { nome: 'Quebrar pedra', icone: '⛏️', desc: 'Vai às colinas ou montanhas mais próximas e traz pedra para o estoque.' },
  palicada: { nome: 'Construir paliçada', icone: '🧱', desc: 'Levanta uma cerca em volta do forte, com um portão ao sul. Se faltar madeira, ele corta sozinho e volta.' },
  consertar: { nome: 'Consertar', icone: '🔧', desc: 'Repara construções danificadas usando madeira do estoque.' },
  guardar: { nome: 'Guardar aqui', icone: '🛡️', desc: 'Fica neste ponto e defende quem chegar perto.' },
};
export function iniciarEscudeiro(g, x, y) { g.escudeiro = { id: g.nextId++, tipo: 'aldeao', nome: 'Tomé', x, y, hp: 100, hpMax: 100, nivel: 1, face: 1, flash: 0, anda: 0, trabalhando: false, ordem: 'seguir', depois: null, t: 0, cd: 0, alvo: null, ponto: null, pulados: {}, fala: 0 }; return g.escudeiro; }
export function dar(g, ordem) { const e = g.escudeiro; if (!e || !ORDENS[ordem]) return 'Sem escudeiro.'; e.ordem = ordem; e.alvo = null; e.depois = null; e.pulados = {}; e.ponto = ordem === 'guardar' ? { x: g.king.x, y: g.king.y } : null; return null; }

function anda(g, e, tx, ty, vel, dt) {
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy); if (d < 0.15) return true;
  const s = Math.min(d, vel * dt); const nx = e.x + dx / d * s, ny = e.y + dy / d * s;
  if (walkable(g.world, nx, e.y)) e.x = nx; if (walkable(g.world, e.x, ny)) e.y = ny;
  e.face = Math.atan2(dy, dx); e.anda += dt; return false;
}
function acharRecurso(g, e, tipos) {
  const f = R.forte(g), cx = Math.floor(f.x + 1), cy = Math.floor(f.y + 1);
  for (let r = 3; r < 42; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const tx = cx + dx, ty = cy + dy; if (!tipos.includes(tileAt(g.world, tx, ty))) continue; if (e.pulados[tx + ',' + ty]) continue;
    for (const [ox, oy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (walkable(g.world, tx + ox + 0.5, ty + oy + 0.5) && !R.construcaoEm(g, tx + ox, ty + oy)) return { tx, ty, px: tx + ox + 0.5, py: ty + oy + 0.5 };
  }
  return null;
}
function proximaPalicada(g, e) {
  const f = R.forte(g), c = R.CATALOGO.forte, cx = Math.floor(f.x + c.w / 2), cy = Math.floor(f.y + c.h / 2), r = 8;
  const lista = [];
  for (let i = -r; i <= r; i++) { lista.push([cx + i, cy - r]); lista.push([cx + i, cy + r]); if (Math.abs(i) !== r) { lista.push([cx - r, cy + i]); lista.push([cx + r, cy + i]); } }
  lista.sort((a, b) => Math.hypot(a[0] - e.x, a[1] - e.y) - Math.hypot(b[0] - e.x, b[1] - e.y));
  for (const [x, y] of lista) { if (e.pulados[x + ',' + y]) continue; const tipo = (x === cx && y === cy + r) ? 'portao' : 'palicada'; if (R.construcaoEm(g, x, y)) continue; return { x, y, tipo }; }
  return null;
}

export function passoEscudeiro(g, dt, hooks) {
  const e = g.escudeiro; if (!e) return; const k = g.king; e.trabalhando = false; if (e.flash > 0) e.flash -= dt; e.cd -= dt; e.t += dt;
  if (e.caido > 0) { e.caido -= dt; e.anda = 0; if (e.caido <= 0) { e.hp = e.hpMax; e.x = k.x - 1.5; e.y = k.y + 1; hooks.msg(g, `${e.nome} se recuperou e voltou ao trabalho.`); } return; }
  if (e.hp < e.hpMax) e.hp = Math.min(e.hpMax, e.hp + 0.6 * dt);
  for (const en of g.ents) { if (en.hp <= 0 || Math.hypot(en.x - e.x, en.y - e.y) > 1.5) continue; en.sofreE = (en.sofreE || 0) - dt; if (en.sofreE <= 0) { en.sofreE = 1.1; e.hp -= 5 * (en.dm || 1); e.flash = 0.1; } }
  if (e.hp <= 0) { e.caido = 45; e.hp = 0; hooks.msg(g, `${e.nome} caiu em combate! Volta em 45 segundos.`); hooks.fx(g, e.x, e.y - 1.2, 'caiu', '#ff5a4a'); return; }
  if (Math.hypot(e.x - k.x, e.y - k.y) > 60 && e.ordem === 'seguir') { e.x = k.x - 1.5; e.y = k.y + 1; }
  // luta: ataca o inimigo mais perto (defende o rei e o reino)
  let alvo = null, md = e.ordem === 'guardar' ? 6 : 5;
  for (const en of g.ents) { if (en.hp <= 0) continue; const d = Math.hypot(en.x - e.x, en.y - e.y); if (d < md) { md = d; alvo = en; } }
  if (alvo) {
    if (md > 1.2) anda(g, e, alvo.x, alvo.y, 4.2, dt);
    else if (e.cd <= 0) { e.cd = 0.9; e.face = Math.atan2(alvo.y - e.y, alvo.x - e.x); hooks.dano(g, alvo, 8 + 2 * e.nivel + Math.floor(k.nivel / 2), false); e.flash = 0.1; if (alvo.hp <= 0) { e.xp = (e.xp || 0) + 6; if (e.xp >= 25 * e.nivel) { e.xp = 0; e.nivel++; e.hpMax += 20; e.hp = e.hpMax; hooks.msg(g, e.nome + ' subiu para o nível ' + e.nivel + '!'); hooks.fx(g, e.x, e.y - 1.4, 'NÍVEL ' + e.nivel, '#ffd24a'); } } }
    return;
  }
  if (e.ordem === 'seguir') { const alvoX = k.x - Math.cos(k.face) * 1.8, alvoY = k.y - Math.sin(k.face) * 1.8 + 0.8; if (Math.hypot(alvoX - e.x, alvoY - e.y) > 0.8) anda(g, e, alvoX, alvoY, 4.4, dt); return; }
  if (e.ordem === 'guardar') {
    let ferida = null, fd = 7; for (const c of g.constr) { if (c.hp >= c.hpMax) continue; const d = Math.hypot(c.x - e.x, c.y - e.y); if (d < fd) { fd = d; ferida = c; } }   // guarda também conserta o que quebrou perto dele
    if (ferida && g.estoque.madeira >= 1) { if (fd > 2.4) anda(g, e, ferida.x + 0.5, ferida.y + 1.8, 3.8, dt); else { e.trabalhando = true; e.coleta = (e.coleta || 0) + dt; if (e.coleta >= 0.6) { e.coleta = 0; g.estoque.madeira--; ferida.hp = Math.min(ferida.hpMax, ferida.hp + 25); hooks.fx(g, ferida.x + 0.5, ferida.y, '+25', '#8fe08f'); } } return; }
    if (e.ponto && Math.hypot(e.ponto.x - e.x, e.ponto.y - e.y) > 0.8) anda(g, e, e.ponto.x, e.ponto.y, 3.5, dt); return; }
  if (e.ordem === 'madeira' || e.ordem === 'pedra') {
    const tipos = e.ordem === 'madeira' ? [T.FOREST] : [T.HILL, T.MOUNTAIN]; const rec = e.ordem === 'madeira' ? 'madeira' : 'pedra';
    if (g.estoque[rec] >= R.capacidade(g)) { if (e.depois) { e.ordem = e.depois; e.depois = null; return; } hooks.msg(g, `${e.nome}: o estoque de ${rec} está cheio. Voltei a seguir você.`); e.ordem = 'seguir'; return; }
    if (e.depois === 'palicada' && g.estoque.madeira >= 24) { e.ordem = 'palicada'; e.depois = null; e.alvo = null; return; }
    if (!e.alvo || e.alvo.rec !== rec) { const a = acharRecurso(g, e, tipos); if (!a) { hooks.msg(g, `${e.nome}: não achei ${rec} por perto.`); e.ordem = 'seguir'; return; } e.alvo = { ...a, rec }; }
    if (anda(g, e, e.alvo.px, e.alvo.py, 3.6, dt)) {
      e.trabalhando = true; e.face = Math.atan2(e.alvo.ty + 0.5 - e.y, e.alvo.tx + 0.5 - e.x); e.coleta = (e.coleta || 0) + dt;
      if (e.coleta >= (e.ordem === 'madeira' ? 1.6 : 2.2)) { e.coleta = 0; g.estoque[rec] = Math.min(R.capacidade(g), g.estoque[rec] + 1); hooks.fx(g, e.alvo.tx + 0.5, e.alvo.ty, `+1 ${rec}`, '#e8d9a0'); }
    }
    return;
  }
  if (e.ordem === 'palicada') {
    if (!e.alvo || e.alvo.rec) e.alvo = proximaPalicada(g, e);
    if (!e.alvo) { hooks.msg(g, `${e.nome}: a paliçada em volta do forte está completa!`); e.ordem = 'seguir'; return; }
    if (anda(g, e, e.alvo.x + 0.5, e.alvo.y + 2.2, 4, dt) || Math.hypot(e.alvo.x + 0.5 - e.x, e.alvo.y + 0.5 - e.y) < 3.2) {
      e.trabalhando = true; e.coleta = (e.coleta || 0) + dt;
      if (e.coleta >= 0.7) {
        e.coleta = 0; const r = R.construir(g, e.alvo.tipo, e.alvo.x, e.alvo.y);
        if (r.ok) { hooks.fx(g, e.alvo.x + 0.5, e.alvo.y, 'construído', '#8fe08f'); hooks.som(g, 'construir'); e.alvo = null; }
        else if (/Faltam|falta/i.test(r.motivo || '')) { hooks.msg(g, `${e.nome}: faltou material. Vou buscar madeira e já volto para terminar a paliçada.`); e.depois = 'palicada'; e.ordem = 'madeira'; e.alvo = null; }
        else { e.pulados[e.alvo.x + ',' + e.alvo.y] = true; e.alvo = null; }
      }
    }
    return;
  }
  if (e.ordem === 'consertar') {
    let b = e.alvo && e.alvo.hp < e.alvo.hpMax && g.constr.includes(e.alvo) ? e.alvo : null;
    if (!b) { let bd = 1e9; for (const c of g.constr) { if (c.hp >= c.hpMax) continue; const d = Math.hypot(c.x - e.x, c.y - e.y); if (d < bd) { bd = d; b = c; } } e.alvo = b; }
    if (!b) { hooks.msg(g, `${e.nome}: está tudo consertado.`); e.ordem = 'seguir'; return; }
    if (anda(g, e, b.x + 0.5, b.y + 1.8, 4, dt) || Math.hypot(b.x - e.x, b.y - e.y) < 2.8) {
      e.trabalhando = true; e.coleta = (e.coleta || 0) + dt;
      if (e.coleta >= 0.6) { e.coleta = 0; if (g.estoque.madeira >= 1) { g.estoque.madeira--; b.hp = Math.min(b.hpMax, b.hp + 25); hooks.fx(g, b.x + 0.5, b.y, '+25', '#8fe08f'); } else { hooks.msg(g, `${e.nome}: sem madeira para consertar.`); e.ordem = 'seguir'; } }
    }
  }
}
export const serialize = (g) => (g.escudeiro ? { x: g.escudeiro.x, y: g.escudeiro.y, ordem: g.escudeiro.ordem, nome: g.escudeiro.nome, nivel: g.escudeiro.nivel, hpMax: g.escudeiro.hpMax, xp: g.escudeiro.xp || 0 } : null);
export function restaurar(g, s, fx, fy) { const e = iniciarEscudeiro(g, s ? s.x : fx, s ? s.y : fy); if (s) { e.ordem = s.ordem; e.nome = s.nome || e.nome; e.nivel = s.nivel || 1; e.hpMax = s.hpMax || 100; e.hp = e.hpMax; e.xp = s.xp || 0; } }
