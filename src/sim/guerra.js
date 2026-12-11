// Sala de Guerra e invasão: provisões para a marcha, e a batalha final no Porto Grilhão.
import { REGIOES, walkable } from './world.js';

export const MIN_SOLDADOS = 4;
export const DIAS_MARCHA = [4, 6, 8];       // opções de provisão (dias de comida para o exército)

function chao(world, x, y) {
  for (let r = 0; r < 16; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const px = Math.floor(x + dx) + 0.5, py = Math.floor(y + dy) + 0.5;
    if (walkable(world, px, py) && walkable(world, px + 1, py) && walkable(world, px, py + 1) && walkable(world, px - 1, py)) return [px, py];
  }
  return [x, y];
}

export function iniciarGuerra(g) {
  const pg = REGIOES.find((r) => r.id === 'porto_grilhao'); const [x, y] = chao(g.world, pg.x, pg.y + 2);
  g.invasao = null;
  g.porto = { x, y, ativo: false, guardaN: null, chefeHp: null, derrotado: false };
  g.vitoria = false;
}

export const emMarcha = (g) => !!g.invasao && g.invasao.fase === 'marcha';

export function podeMarchar(g, dias) {
  if (g.invasao) return 'A marcha já começou.';
  if (g.soldados.length < MIN_SOLDADOS) return `Você precisa de pelo menos ${MIN_SOLDADOS} soldados (tem ${g.soldados.length}).`;
  const custo = g.soldados.length * 3 * dias;
  if (g.estoque.comida < custo) return `Faltam ${custo - g.estoque.comida} de comida para ${dias} dias de marcha (${custo} no total).`;
  return null;
}

export function marchar(g, dias, hooks) {
  const erro = podeMarchar(g, dias); if (erro) return erro;
  const custo = g.soldados.length * 3 * dias;
  g.estoque.comida -= custo;
  g.invasao = { fase: 'marcha', comida: custo, diasIniciais: dias, fome: 0 };
  for (const s of g.soldados) s.hp = s.hpMax;
  hooks.darOrdem(g, 'seguir');
  hooks.msg(g, `A marcha começou! O exército leva ${custo} de comida (${dias} dias). O Porto Grilhão fica ao nordeste.`);
  return null;
}

export function recolher(g, hooks) {
  if (!g.invasao) return;
  g.estoque.comida = Math.min(hooks.capacidade(g), g.estoque.comida + Math.max(0, g.invasao.comida));
  g.invasao = null; hooks.msg(g, 'Você recolheu o exército e as provisões que sobraram.');
}

// a cada dia: o exército em campo consome as provisões; sem comida, enfraquece
export function tickDia(g, hooks) {
  const inv = g.invasao; if (!inv || inv.fase !== 'marcha') return;
  const come = g.soldados.length * 3;
  if (inv.comida >= come) { inv.comida -= come; inv.fome = 0; }
  else {
    inv.comida = 0; inv.fome++;
    for (const s of g.soldados) s.hp = Math.max(1, s.hp - s.hpMax * 0.25);
    hooks.msg(g, 'As provisões acabaram! Os soldados estão famintos e enfraquecendo. Recolha o exército ou vença logo.');
  }
}

// ---- Porto Grilhão ----
export function guarnicaoDoPorto(g) {
  const b = g.barao;
  const sold = Math.min(9, 3 + b.fortNivel * 1 + Math.round(b.tropas.soldado * 0.5));
  const brut = Math.min(3, Math.round(b.tropas.brutamontes) + (b.fortNivel >= 4 ? 1 : 0));
  return { sold, brut };
}

export function passoPorto(g, dt, hooks) {
  const p = g.porto, k = g.king; if (p.derrotado) return;
  const d = Math.hypot(k.x - p.x, k.y - p.y);
  const vivos = g.ents.filter((e) => e.porto && e.hp > 0);
  if (!p.ativo && d < 24) {
    p.ativo = true;
    const { sold, brut } = guarnicaoDoPorto(g);
    const ancora = { x: p.x, y: p.y };
    if (p.guardaN == null) {                                       // primeira vez: monta a guarnição inteira
      for (let i = 0; i < sold; i++) hooks.spawn(g, 'soldado', p.x + Math.cos(i * 1.3) * 4, p.y + Math.sin(i * 1.3) * 4 + 1, { porto: true, ancora });
      for (let i = 0; i < brut; i++) hooks.spawn(g, 'brutamontes', p.x + Math.cos(i * 2.4 + 1) * 2.5, p.y + Math.sin(i * 2.4 + 1) * 2.5, { porto: true, ancora });
      p.chefe = hooks.spawn(g, 'barao', p.x, p.y - 1, { porto: true, ancora, chefe: true }).id;
      hooks.msg(g, 'Você chegou ao Porto Grilhão. O Barão Gaerik de Valmont espera com a guarda dele!');
      const fala = hooks.fala && hooks.fala(g); if (fala) hooks.msg(g, 'Barão Gaerik: «' + fala + '»');
    } else {                                                        // voltou: os sobreviventes reaparecem
      for (let i = 0; i < p.guardaN; i++) hooks.spawn(g, 'soldado', p.x + Math.cos(i * 1.3) * 4, p.y + Math.sin(i * 1.3) * 4 + 1, { porto: true, ancora });
      if (p.chefeHp > 0) { const c = hooks.spawn(g, 'barao', p.x, p.y - 1, { porto: true, ancora, chefe: true }); c.hp = p.chefeHp; p.chefe = c.id; }
    }
  } else if (p.ativo && d > 46) {                                   // o rei se afastou: guarda volta ao posto
    p.ativo = false; p.guardaN = vivos.filter((e) => !e.chefe).length;
    const c = vivos.find((e) => e.chefe); p.chefeHp = c ? c.hp : 0;
    for (const e of vivos) { e.hp = 0; e.sumiu = true; }
  }
}

export function aoMorrer(g, e, hooks) {
  if (!e.chefe) return;
  g.porto.derrotado = true;
  const faltam = (g.reinos || []).filter((r) => !r.derrotado).length;
  if (!faltam) { g.vitoria = true; hooks.msg(g, 'O Barão Gaerik de Valmont caiu! O farol do Porto Grilhão é seu. A Névoa começa a se abrir…'); }
  else hooks.msg(g, `O Barão Gaerik de Valmont caiu! Mas ainda restam ${faltam} reino(s) rival(is): Karzan, Hrafnholm e Morvane. Derrube todos para dominar Aldermar.`);
}

export const serialize = (g) => ({ invasao: g.invasao, porto: { ativo: false, guardaN: g.porto.guardaN ?? (g.porto.ativo ? null : g.porto.guardaN), chefeHp: g.porto.chefeHp, derrotado: g.porto.derrotado }, vitoria: g.vitoria });
export function restaurar(g, s) {
  if (!s) return;
  g.invasao = s.invasao || null; g.vitoria = !!s.vitoria;
  if (s.porto) { g.porto.guardaN = s.porto.guardaN; g.porto.chefeHp = s.porto.chefeHp; g.porto.derrotado = !!s.porto.derrotado; }
}
