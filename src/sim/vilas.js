// Vilas do continente: neutras (dá para aliar-se), hostis (acampamentos de bandidos: liberte-as) e aliadas (rendem todo dia).
import { walkable, esc } from './world.js';

export const ALIAR_CUSTO = 30;
export const VILAS_DEF = [
  { id: 'v_riacho', nome: 'Vila do Riacho', x: 110, y: 232, tipo: 'neutra' },
  { id: 'v_trigal', nome: 'Trigal Alto', x: 150, y: 190, tipo: 'neutra' },
  { id: 'v_ponte', nome: 'Ponte Velha', x: 212, y: 205, tipo: 'neutra' },
  { id: 'v_pinheiro', nome: 'Acampamento do Pinheiro', x: 60, y: 120, tipo: 'hostil' },
  { id: 'v_corvos', nome: 'Ninho dos Corvos', x: 122, y: 128, tipo: 'hostil' },
  { id: 'v_forja', nome: 'Vila da Forja', x: 85, y: 70, tipo: 'neutra' },
  { id: 'v_neve', nome: 'Aldeia da Neve', x: 190, y: 62, tipo: 'neutra' },
  { id: 'v_gelo', nome: 'Fortim do Gelo', x: 108, y: 42, tipo: 'hostil' },
  { id: 'v_sal', nome: 'Poço do Sal', x: 285, y: 150, tipo: 'neutra' },
  { id: 'v_oasis', nome: 'Covil do Oásis', x: 300, y: 205, tipo: 'hostil' },
  { id: 'v_brejo', nome: 'Toca do Brejo', x: 225, y: 270, tipo: 'hostil' },
  { id: 'v_cinza', nome: 'Aldeia da Cinza', x: 205, y: 298, tipo: 'neutra' },
  { id: 'v_morvane', nome: 'Fortim da Charneca', x: 118, y: 292, tipo: 'hostil' },
].map((v) => ({ ...v, x: esc(v.x), y: esc(v.y) }));

function chao(world, x, y) {
  for (let r = 0; r < 18; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const px = Math.floor(x + dx) + 0.5, py = Math.floor(y + dy) + 0.5;
    if (walkable(world, px, py) && walkable(world, px + 2, py) && walkable(world, px - 2, py) && walkable(world, px, py + 2) && walkable(world, px, py - 2)) return [px, py];
  }
  return [x, y];
}

export function iniciarVilas(g) {
  let contaId = 100000;
  g.vilas = VILAS_DEF.map((d) => {
    const [x, y] = chao(g.world, d.x, d.y);
    const gente = []; for (let i = 0; i < 4; i++) gente.push({ id: contaId++, tipo: i % 3 === 2 ? 'aldeoa' : 'aldeao', civil: true, x: x + Math.cos(i * 1.6) * 2.5, y: y + 1 + Math.sin(i * 1.6) * 2, hp: 18, hpMax: 18, nivel: 1, face: 1, flash: 0, anda: 0, wind: 0, dest: null, idleT: 0 });
    return { id: d.id, nome: d.nome, x, y, tipo: d.tipo, estado: d.tipo, ativo: false, guardaN: null, gente };
  });
}

export const perto = (g, raio = 7) => g.vilas.find((v) => v.estado === 'neutra' && Math.hypot(g.king.x - v.x, g.king.y - v.y) < raio) || null;

export function aliar(g, id, msg) {
  const v = g.vilas.find((q) => q.id === id); if (!v || v.estado !== 'neutra') return 'Essa vila já tem dono.';
  if (g.estoque.ouro < ALIAR_CUSTO) return `Faltam ${ALIAR_CUSTO - g.estoque.ouro} de ouro para firmar a aliança.`;
  g.estoque.ouro -= ALIAR_CUSTO; v.estado = 'aliada'; g.fama = (g.fama || 0) + 3;
  msg(g, `${v.nome} é sua aliada! Ela vai enviar comida e ouro todo dia.`); return null;
}

export function tickDia(g, L) {
  let com = 0, ou = 0;
  for (const v of g.vilas) if (v.estado === 'aliada' || v.estado === 'liberta') { const k = v.estado === 'liberta' ? 1.6 : 1; com += Math.round(4 * k); ou += Math.round(2 * k); }
  const fa = (g.fama || 0) <= -20 ? 0.25 : (g.fama || 0) <= -8 ? 0.6 : (g.fama || 0) >= 20 ? 1.4 : 1; com = Math.round(com * fa); ou = Math.round(ou * fa);
  if (com || ou) { g.estoque.comida += com; g.estoque.ouro += ou; L.push(`+${com} comida e +${ou} ouro das vilas aliadas`); }
}

// acampamentos hostis: guarnição aparece quando o rei chega perto; derrotada, a vila é libertada
export function passo(g, dt, hooks) {
  const k = g.king, dia = hooks.dia(g);
  for (const v of g.vilas) {
    const d = Math.hypot(k.x - v.x, k.y - v.y);
    if (v.estado === 'hostil') {
      const vivos = g.ents.filter((e) => e.vila === v.id && e.hp > 0);
      if (!v.ativo && d < 24) {
        v.ativo = true; const n = v.guardaN != null ? v.guardaN : 4 + Math.min(6, Math.floor(dia / 10)); const esc = hooks.escala(g);
        for (let i = 0; i < n; i++) hooks.spawn(g, i === 0 && dia >= 12 ? 'soldado' : 'bandido', v.x + Math.cos(i * 1.9) * 3.2, v.y + Math.sin(i * 1.9) * 3.2, { vila: v.id, ancora: { x: v.x, y: v.y }, escala: esc });
        if (v.guardaN == null) hooks.msg(g, `Você achou o ${v.nome}. Bandidos mantêm o povo refém!`);
      } else if (v.ativo && d > 44) { v.ativo = false; v.guardaN = vivos.length; for (const e of vivos) { e.hp = 0; e.sumiu = true; } }
      else if (v.ativo && !vivos.length) {
        v.estado = 'liberta'; g.fama = (g.fama || 0) + 6; v.ativo = false; v.guardaN = 0; g.estoque.ouro += 25; g.estoque.comida += 20; hooks.xp(g, 50);
        hooks.msg(g, `${v.nome} foi libertada! Eles agradecem com 25 de ouro e 20 de comida, e vão te enviar suprimentos todo dia.`);
      }
    }
    // gente da vila (só se mexe quando o rei está por perto)
    if (d < 50 && v.estado !== 'hostil') for (const a of v.gente) {
      a.idleT -= dt; if (!a.dest || a.idleT <= 0) { a.dest = { x: v.x + (Math.random() - 0.5) * 8, y: v.y + 1 + (Math.random() - 0.5) * 6 }; a.idleT = 3 + Math.random() * 5; }
      const dx = a.dest.x - a.x, dy = a.dest.y - a.y, dd = Math.hypot(dx, dy);
      if (dd > 0.4) { const nx = a.x + dx / dd * 1.2 * dt, ny = a.y + dy / dd * 1.2 * dt; if (walkable(g.world, nx, ny)) { a.x = nx; a.y = ny; a.anda = (a.anda || 0) + dt; a.face = Math.atan2(dy, dx); } else a.idleT = 0; } else a.anda = 0;
    }
  }
}

export const serialize = (g) => g.vilas.map((v) => ({ id: v.id, estado: v.estado, guardaN: v.ativo ? g.ents.filter((e) => e.vila === v.id && e.hp > 0).length : v.guardaN }));
export function restaurar(g, s) { if (!Array.isArray(s)) return; for (const x of s) { const v = g.vilas.find((q) => q.id === x.id); if (v) { v.estado = x.estado; v.guardaN = x.guardaN; v.ativo = false; } } }
