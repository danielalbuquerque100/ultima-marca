// Reinos rivais (além do Barão): cada um tem capital, senhor, poder que cresce e ataques que escalam.
// Todos querem a sua cabeça. Derrubar o senhor na capital derrota o reino.
import { REGIOES, walkable } from './world.js';
import { medeJogador } from './barao.js';

export const REINOS_DEF = [
  { id: 'karzan', nome: 'Emirado de Karzan', senhor: 'Emir Jaffar al-Rashid', tipoSenhor: 'emir', tropa: 'karzano', regiao: 'salinas', inicio: 12, cor: '#e0a82e', dir: 'leste' },
  { id: 'gelo', nome: 'Jarlado de Hrafnholm', senhor: 'Jarl Svend Ossoferro', tipoSenhor: 'jarl', tropa: 'nordico', regiao: 'tundra_gelada', inicio: 18, cor: '#8ec4f0', dir: 'norte' },
  { id: 'morvane', nome: 'Condado de Morvane', senhor: 'Condessa Isolde de Morvane', tipoSenhor: 'condessa', tropa: 'morvano', regiao: 'charneca_sombria', inicio: 26, cor: '#b078e0', dir: 'sul' },
];
export const def = (id) => REINOS_DEF.find((d) => d.id === id);

function chao(world, x, y) {
  for (let r = 0; r < 18; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const px = Math.floor(x + dx) + 0.5, py = Math.floor(y + dy) + 0.5;
    if (walkable(world, px, py) && walkable(world, px + 1, py) && walkable(world, px, py + 1) && walkable(world, px - 1, py)) return [px, py];
  }
  return [x, y];
}

export function iniciarReinos(g) {
  g.reinos = REINOS_DEF.map((d) => {
    const r = REGIOES.find((q) => q.id === d.regiao); const [x, y] = chao(g.world, r.x, r.y + 3);
    return { id: d.id, nome: d.nome, senhor: d.senhor, x, y, poder: 1, proximo: d.inicio, raids: 0, ativo: false, guardaN: null, chefeHp: null, derrotado: false };
  });
}
export const todosDerrotados = (g) => g.reinos.every((r) => r.derrotado) && !!g.porto && g.porto.derrotado;

// poder do reino cresce todo dia; a cada intervalo ele manda uma tropa proporcional
export function tickDia(g, dia, hooks) {
  for (const r of g.reinos) {
    if (r.derrotado) continue;
    const d = def(r.id);
    r.poder += 0.55 + dia * 0.03;
    if (dia < r.proximo) continue;
    const n = Math.max(2, Math.min(14, Math.round(r.poder * 0.38)));
    const m = medeJogador(g);
    const brut = (m.muros > 18 || dia >= 28) ? Math.min(4, 1 + Math.floor(dia / 30)) : 0;
    const comp = { [d.tropa]: Math.max(1, n - brut * 2) }; if (brut) comp.brutamontes = brut;
    if (hooks.enviar(g, r, comp, dia)) {
      r.poder = Math.max(3, r.poder - n * 0.8); r.raids++;
      r.proximo = dia + Math.max(3, 8 - Math.floor(dia / 12));
    } else r.proximo = dia + 1;
  }
}

// capital: a guarnição só aparece quando o rei chega perto
export function passoReinos(g, dt, hooks) {
  const k = g.king, dia = hooks.dia(g);
  for (const r of g.reinos) {
    if (r.derrotado) continue;
    const d = Math.hypot(k.x - r.x, k.y - r.y), df = def(r.id);
    const vivos = g.ents.filter((e) => e.cap === r.id && e.hp > 0);
    if (!r.ativo && d < 26) {
      r.ativo = true; const ancora = { x: r.x, y: r.y }; const esc = hooks.escala(g);
      if (r.guardaN == null) {
        const n = 4 + Math.min(8, Math.floor(dia / 8)), brut = (dia >= 15 ? 1 : 0) + Math.floor(dia / 30);
        for (let i = 0; i < n; i++) hooks.spawn(g, df.tropa, r.x + Math.cos(i * 1.3) * 4.5, r.y + Math.sin(i * 1.3) * 4.5 + 1, { cap: r.id, ancora, escala: esc });
        for (let i = 0; i < brut; i++) hooks.spawn(g, 'brutamontes', r.x + Math.cos(i * 2.4 + 1) * 3, r.y + Math.sin(i * 2.4 + 1) * 3, { cap: r.id, ancora, escala: esc });
        hooks.spawn(g, df.tipoSenhor, r.x, r.y - 1, { cap: r.id, ancora, escala: Math.max(1, esc * 0.8) });
        hooks.msg(g, `Você chegou à capital do ${r.nome}. ${r.senhor} espera com a guarda dele!`);
      } else {
        for (let i = 0; i < r.guardaN; i++) hooks.spawn(g, df.tropa, r.x + Math.cos(i * 1.3) * 4.5, r.y + Math.sin(i * 1.3) * 4.5 + 1, { cap: r.id, ancora, escala: esc });
        if (r.chefeHp > 0) { const c = hooks.spawn(g, df.tipoSenhor, r.x, r.y - 1, { cap: r.id, ancora, escala: Math.max(1, esc * 0.8) }); c.hp = r.chefeHp; }
      }
    } else if (r.ativo && d > 52) {
      r.ativo = false; r.guardaN = vivos.filter((e) => e.tipo !== df.tipoSenhor).length;
      const c = vivos.find((e) => e.tipo === df.tipoSenhor); r.chefeHp = c ? c.hp : 0;
      for (const e of vivos) { e.hp = 0; e.sumiu = true; }
    }
  }
}

export function aoMorrerSenhor(g, e, hooks) {
  const r = g.reinos.find((q) => q.id === e.cap); if (!r || r.derrotado) return;
  r.derrotado = true; r.ativo = false; g.fama = (g.fama || 0) + 8;
  for (const x of g.ents) if (x.cap === r.id && x.hp > 0) { x.hp = 0; x.sumiu = true; }
  hooks.premio(g, r);
  const falta = g.reinos.filter((q) => !q.derrotado).length + (g.porto.derrotado ? 0 : 1);
  hooks.msg(g, `${r.senhor} caiu! O ${r.nome} está derrotado. ${falta ? `Faltam ${falta} reino(s) para dominar Aldermar.` : ''}`);
  if (todosDerrotados(g)) { g.vitoria = true; hooks.msg(g, 'Todos os reinos rivais caíram! Aldermar é sua.'); }
}

export const serialize = (g) => g.reinos.map((r) => {
  let guardaN = r.guardaN, chefeHp = r.chefeHp;
  if (r.ativo) { const vivos = g.ents.filter((e) => e.cap === r.id && e.hp > 0); const df = def(r.id); guardaN = vivos.filter((e) => e.tipo !== df.tipoSenhor).length; const c = vivos.find((e) => e.tipo === df.tipoSenhor); chefeHp = c ? c.hp : 0; }
  return { id: r.id, poder: r.poder, proximo: r.proximo, raids: r.raids, guardaN, chefeHp, derrotado: r.derrotado };
});
export function restaurar(g, s) {
  if (!Array.isArray(s)) return;
  for (const x of s) { const r = g.reinos.find((q) => q.id === x.id); if (r) { r.poder = x.poder; r.proximo = x.proximo; r.raids = x.raids; r.guardaN = x.guardaN; r.chefeHp = x.chefeHp; r.derrotado = !!x.derrotado; r.ativo = false; } }
}
