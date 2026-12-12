import * as Hb from './habilidades.js';
// Soldados: recrutar, ordens, combate, níveis, equipamento e morte permanente.
import * as R from './refugio.js';
import * as E from './economia.js';

export const ALOJA_QUARTEL = 6;
export const ALOJA_FORTE_SOL = 4;               // o forte já aloja alguns soldados de milícia
export const COME_SOLDADO = 3;                 // comida por soldado por dia
export const MAX_NIVEL = 5;
export const ORDENS = ['seguir', 'manter', 'atacar', 'recuar'];
export const NOME_ORDEM = { seguir: 'Seguir', manter: 'Manter posição', atacar: 'Atacar', recuar: 'Recuar' };
export const DESC_ORDEM = {
  seguir: 'Anda com você e luta contra quem chegar perto.',
  manter: 'Fica parado onde você deu a ordem e só luta perto dali.',
  atacar: 'Corre atrás de qualquer inimigo que enxergar, mesmo longe de você.',
  recuar: 'Volta ao forte e não luta. Feridos se curam lá.',
};

export const TIPOS_SOL = {
  milicia: { nome: 'Milícia', hp: 40, dano: 6, vel: 3.4, alcance: 1.1, cd: 0.9, r: 0.32, custo: { ouro: 10, comida: 5 }, req: null, desc: 'Camponês armado. Barato, fraco.' },
  lanceiro: { nome: 'Lanceiro', hp: 55, dano: 9, vel: 3.2, alcance: 1.8, cd: 1.1, r: 0.32, custo: { ouro: 15, comida: 6, ferro: 2 }, req: 'forja', desc: 'Alcance maior; segura a linha.' },
  arqueiro: { nome: 'Arqueiro', hp: 30, dano: 7, vel: 3.4, alcance: 6.5, cd: 1.3, r: 0.3, ranged: true, custo: { ouro: 15, comida: 5, madeira: 6, ferro: 1 }, req: 'forja', desc: 'Atira de longe. Frágil de perto.' },
  cavaleiro: { nome: 'Cavaleiro', hp: 95, dano: 14, vel: 4.8, alcance: 1.3, cd: 1.0, r: 0.36, custo: { ouro: 45, comida: 12, ferro: 8 }, req: 'forja', desc: 'Pesado e rápido. Caro e raro.' },
};

export const EQUIP_MAX = 3;
export const custoEquip = (tipo, nivel) => tipo === 'arma' ? { ferro: 3 * (nivel + 1), pedra: 10 * (nivel + 1) } : { ferro: 2 * (nivel + 1), madeira: 10 * (nivel + 1), ouro: 8 * (nivel + 1) };
export const NOME_EQUIP = { arma: ['Armas de madeira', 'Armas de ferro', 'Armas temperadas', 'Armas de aço'], armadura: ['Sem armadura', 'Gibão de couro', 'Cota de malha', 'Armadura de placas'] };

const xpNivel = (n) => 15 + n * 15;
let H = null;                                    // ganchos que o game.js fornece
export function configurar(h) { H = h; }

export function iniciarSoldados(g) { g.soldados = []; g.equip = { arma: 0, armadura: 0 }; g.ordem = 'seguir'; g.pontoManter = null; }
export const quartelCap = (g) => g.constr.filter((b) => b.tipo === 'quartel').length * ALOJA_QUARTEL;
export const temForja = (g) => g.constr.some((b) => b.tipo === 'forja');

export const danoDe = (g, s) => TIPOS_SOL[s.tipo].dano * (1 + 0.15 * g.equip.arma + 0.1 * (s.nivel - 1)) * (s.danoK || 1) * (s.heroi ? 1 + g.king.nivel * 0.08 : 1);   // heróis crescem com o rei
export const hpMaxDe = (g, s) => Math.round(TIPOS_SOL[s.tipo].hp * (1 + 0.12 * g.equip.armadura + 0.08 * (s.nivel - 1)) * (s.hpK || 1) * (s.heroi ? 1 + g.king.nivel * 0.06 : 1));
function recalcula(g, s) { const novo = hpMaxDe(g, s); s.hp += Math.max(0, novo - s.hpMax); s.hpMax = novo; }

export function motivoNaoRecruta(g, tipo) {
  const t = TIPOS_SOL[tipo];
  if (tipo !== 'milicia' && !g.constr.some((b) => b.tipo === 'quartel')) return 'Construa um Quartel primeiro.';
  if (t.req === 'forja' && !temForja(g)) return 'Precisa de uma Forja.';
  if (g.soldados.length >= quartelCap(g) + ALOJA_FORTE_SOL) return 'Sem alojamento. Construa (mais) quartéis.';
  if (E.ocioso(g) < 1) return 'Nenhum camponês livre para virar soldado.';
  if (!R.podePagar(g, t.custo)) return 'Faltam recursos: ' + R.custoTexto(t.custo);
  return null;
}

export function recrutar(g, tipo) {
  const m = motivoNaoRecruta(g, tipo); if (m) return m;
  const t = TIPOS_SOL[tipo];
  for (const [r, v] of Object.entries(t.custo)) g.estoque[r] -= v;
  g.pop--;
  const q = g.constr.find((b) => b.tipo === 'quartel') || R.forte(g); const c = R.CATALOGO[q.tipo];
  const s = { id: g.nextId++, tipo, x: q.x + c.w / 2 + (Math.random() - 0.5) * 0.6, y: q.y + c.h + 0.6, hp: 0, hpMax: 0, nivel: 1, xp: 0, cd: 0, wind: 0, flash: 0, face: 1, kb: 0, kx: 0, ky: 0, alvo: null, anda: 0 };
  s.hpMax = hpMaxDe(g, s); s.hp = s.hpMax; g.soldados.push(s);
  return null;
}

// companheiro de graça (não gasta recurso nem camponês): o rei começa acompanhado
export function darSoldado(g, tipo, x, y) {
  const s = { id: g.nextId++, tipo, x, y, hp: 0, hpMax: 0, nivel: 1, xp: 0, cd: 0, wind: 0, flash: 0, face: 1, kb: 0, kx: 0, ky: 0, alvo: null, anda: 0 };
  s.hpMax = hpMaxDe(g, s); s.hp = s.hpMax; g.soldados.push(s); return s;
}

export function melhorar(g, que) {
  const n = g.equip[que]; if (n >= EQUIP_MAX) return 'Já está no máximo.';
  if (!temForja(g)) return 'Precisa de uma Forja.';
  const c = custoEquip(que, n); if (!R.podePagar(g, c)) return 'Faltam recursos: ' + R.custoTexto(c);
  for (const [r, v] of Object.entries(c)) g.estoque[r] -= v;
  g.equip[que]++;
  if (que === 'arma') g.king.dano += 3; else { g.king.hpMax += 8; g.king.hp += 8; }
  for (const s of g.soldados) recalcula(g, s);
  return null;
}

export function darOrdem(g, ordem) {
  g.ordem = ordem; g.pontoManter = ordem === 'manter' ? { x: g.king.x, y: g.king.y } : null;
}

export function ferirSoldado(g, s, dano, de) {
  if (s.hp <= 0) return;
  s.hp -= dano; s.flash = 0.12;
  H.fx(g, s.x, s.y - 0.8, '-' + Math.round(dano), '#ff8a6a');
  if (de) { const a = Math.atan2(s.y - de.y, s.x - de.x); s.kb = 0.1; s.kx = Math.cos(a) * 4; s.ky = Math.sin(a) * 4; }
  if (s.hp <= 0 && s.heroi) { s.hp = Math.round(s.hpMax * 0.5); const f = g.constr.find((b) => b.tipo === 'forte'); if (f) { s.x = f.x + 1.5; s.y = f.y + 4; } s.ordem = 'manter'; H.msg(g, s.nomeHeroi + ' caiu e foi levado ao forte para se curar. Chame de volta no Exército.'); return; }
  if (s.hp <= 0) { H.msg(g, `${TIPOS_SOL[s.tipo].nome} nível ${s.nivel} caiu em combate. Não volta.`); }
}

function ganhaXp(g, s, xp) {
  s.xp += xp;
  while (s.nivel < MAX_NIVEL && s.xp >= xpNivel(s.nivel)) {
    s.xp -= xpNivel(s.nivel); s.nivel++; recalcula(g, s);
    H.fx(g, s.x, s.y - 1, 'NÍVEL ' + s.nivel, '#ffe27a');
    H.msg(g, `${TIPOS_SOL[s.tipo].nome} subiu para o nível ${s.nivel}.`);
  }
}

function inimigoMaisPerto(g, x, y, raio, tipoMax) {
  let b = null, bd = raio;
  for (const e of g.ents) { if (e.hp <= 0) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; b = e; } }
  return b ? { e: b, d: bd } : null;
}

export function passoSoldados(g, dt, TIPOS_INIMIGO) {
  if (!g.soldados.length) return;
  const k = g.king, f = R.forte(g), w = g.world;
  const casa = f ? { x: f.x + 1.5, y: f.y + 4.2 } : { x: k.x, y: k.y };
  const n = g.soldados.length;
  g.soldados.forEach((s, i) => {
    const t = TIPOS_SOL[s.tipo];
    s.flash = Math.max(0, s.flash - dt); if (s.cd > 0) s.cd -= dt;
    if (s.kb > 0) { s.kb -= dt; H.mover(w, s, s.kx * dt, s.ky * dt, t.r); return; }
    // cura dentro do refúgio, longe de perigo
    if (R.dentroDoRefugio(g, s.x, s.y) && s.hp < s.hpMax && !inimigoMaisPerto(g, s.x, s.y, 9)) s.hp = Math.min(s.hpMax, s.hp + 1.6 * dt);
    // ataque em andamento
    if (s.wind > 0) {
      s.wind -= dt;
      if (s.wind <= 0) golpe(g, s, t, TIPOS_INIMIGO);
      return;
    }
    // escolha do alvo
    let aggro = 8, centro = k;
    if (g.ordem === 'atacar') aggro = 14;
    if (g.ordem === 'manter' && g.pontoManter) { aggro = 5; centro = g.pontoManter; }
    let alvo = null;
    if (g.ordem !== 'recuar') {
      const perto = inimigoMaisPerto(g, s.x, s.y, aggro);
      if (perto && (g.ordem === 'atacar' || Math.hypot(perto.e.x - centro.x, perto.e.y - centro.y) < aggro + 3)) alvo = perto;
    }
    let dx = 0, dy = 0, vel = t.vel, parar = 0.3;
    if (alvo) {
      s.alvo = alvo.e; s.face = Math.atan2(alvo.e.y - s.y, alvo.e.x - s.x);
      const alc = t.alcance;
      if (alvo.d <= alc) { if (s.cd <= 0) { s.wind = t.ranged ? 0.25 : 0.3; } return; }
      // arqueiro mantém distância: recua se o inimigo estiver colado
      if (t.ranged && alvo.d < 2.2) { dx = s.x - alvo.e.x; dy = s.y - alvo.e.y; }
      else { dx = alvo.e.x - s.x; dy = alvo.e.y - s.y; }
      parar = 0;
    } else {
      s.alvo = null;
      let px, py;
      if (g.ordem === 'recuar') { px = casa.x + ((i % 4) - 1.5) * 0.9; py = casa.y + Math.floor(i / 4) * 0.9; }
      else if (g.ordem === 'manter' && g.pontoManter) { const a = (i / n) * Math.PI * 2; px = g.pontoManter.x + Math.cos(a) * 1.4; py = g.pontoManter.y + Math.sin(a) * 1.4; }
      else { const a = (i / n) * Math.PI * 2 + 0.6; px = k.x + Math.cos(a) * 2.2; py = k.y + Math.sin(a) * 2.2; }
      dx = px - s.x; dy = py - s.y;
      const d = Math.hypot(dx, dy);
      if (d > 7) vel *= 1.5;                       // alcança o rei
      parar = 0.35;
    }
    const d = Math.hypot(dx, dy);
    if (d > parar) {
      const base = Math.atan2(dy, dx); let andou = 0;
      const ordemDesvio = s.lado === -1 ? [0, -0.8, 0.8, -1.5, 1.5, -2.3, 2.3] : [0, 0.8, -0.8, 1.5, -1.5, 2.3, -2.3];
      for (const off of ordemDesvio) {                 // se um prédio atrapalha, contorna
        const a = base + off; andou = H.mover(w, s, Math.cos(a) * vel * dt, Math.sin(a) * vel * dt, t.r);
        if (andou > vel * dt * 0.35) { if (off !== 0) s.lado = off > 0 ? 1 : -1; break; }
      }
      s.face = base; s.anda = andou > 0 ? (s.anda || 0) + dt : 0;
      // separação entre soldados
      for (const o of g.soldados) { if (o === s) continue; const ox = s.x - o.x, oy = s.y - o.y, od = Math.hypot(ox, oy); if (od < 0.6 && od > 0.001) H.mover(w, s, ox / od * 1.2 * dt, oy / od * 1.2 * dt, t.r); }
    } else s.anda = 0;
  });
  g.soldados = g.soldados.filter((s) => s.hp > 0);
}

function golpe(g, s, t, TIPOS_INIMIGO) {
  const e = s.alvo; if (!e || e.hp <= 0) return;
  const d = Math.hypot(e.x - s.x, e.y - s.y);
  if (d > t.alcance + 0.6) return;
  s.cd = t.cd;
  const dano = Math.round(danoDe(g, s) * Hb.bonusLider(g));
  if (t.ranged) g.tiros.push({ x0: s.x, y0: s.y - 0.6, x1: e.x, y1: e.y - 0.3, t: 0 });
  const a = Math.atan2(e.y - s.y, e.x - s.x);
  e.kb = 0.1; e.kx = Math.cos(a) * 4; e.ky = Math.sin(a) * 4; e.wind = Math.max(0, e.wind - 0.05);
  H.danoInimigo(g, e, dano, false);
  if (e.hp <= 0) ganhaXp(g, s, TIPOS_INIMIGO[e.tipo].xp);
}

export function serialize(g) { return { soldados: g.soldados, equip: g.equip, ordem: g.ordem, pontoManter: g.pontoManter }; }
export function restaurar(g, s) { if (!s) return; g.soldados = (s.soldados || []).map((x) => ({ ...x, alvo: null })); g.equip = s.equip || g.equip; g.ordem = s.ordem || 'seguir'; g.pontoManter = s.pontoManter || null; }
