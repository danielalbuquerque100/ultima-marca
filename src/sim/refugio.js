// O Refúgio: sua vila e forte. Construir, guardar, defender e descansar.
import { W, H, T, tileAt, REGIOES } from './world.js';

export const RECURSOS = ['madeira', 'pedra', 'comida', 'ferro', 'ouro'];
export const NOMES_REC = { madeira: 'Madeira', pedra: 'Pedra', comida: 'Comida', ferro: 'Ferro', ouro: 'Ouro', essencia: 'Essência' };
export const RAIO_REFUGIO = 11;
export const raioRefugio = (g) => RAIO_REFUGIO + Math.min(13, Math.floor((g.constr ? g.constr.length : 0) / 3));   // o reino cresce com as construções            // dentro disto o que você carrega é guardado e você está "em casa"
export const CAP_BASE = 100;               // capacidade de cada recurso sem armazém
import * as An from './animais.js';
export const cargaMax = (g) => CARGA_MAX + An.cargaExtra(g) + 10 * ((g.king.hab && g.king.hab.carga) || 0);
export const CARGA_MAX = 30;               // quanto o rei carrega fora de casa

// solido: bloqueia todos. portao: o rei passa, inimigos não.
export const CATALOGO = {
  forte: { nome: 'Forte de Madeira', w: 3, h: 3, custo: {}, hp: 900, solido: true, unico: true, desc: 'Seu lar. Se ele cair, o reino cai. Aqui você dorme e guarda o que carrega.' },
  casa: { nome: 'Casa', w: 2, h: 2, custo: { madeira: 30 }, hp: 120, solido: true, desc: 'Abriga 4 camponeses. Mais gente, mais produção (etapa da economia).' },
  armazem: { nome: 'Armazém', w: 2, h: 2, custo: { madeira: 40, pedra: 10 }, hp: 200, solido: true, cap: 100, desc: 'Aumenta em +100 o limite de cada recurso guardado.' },
  palicada: { nome: 'Paliçada', w: 1, h: 1, custo: { madeira: 4 }, hp: 80, solido: true, desc: 'Cerca de madeira. Segura inimigos por um tempo.' },
  muralha: { nome: 'Muralha de Pedra', w: 1, h: 1, custo: { pedra: 8 }, hp: 320, solido: true, desc: 'Muito mais resistente que a paliçada.' },
  portao: { nome: 'Portão', w: 1, h: 1, custo: { madeira: 12, ferro: 2 }, hp: 160, solido: false, portao: true, desc: 'Você passa, inimigos não. Fecha o cerco do refúgio.' },
  torre: { nome: 'Torre de Vigia', w: 2, h: 2, custo: { madeira: 40, pedra: 25 }, hp: 260, solido: true, alcance: 7.5, dano: 7, cadencia: 1.4, desc: 'Atira flechas sozinha em quem chegar perto.' },
  fogueira: { nome: 'Fogueira', w: 1, h: 1, custo: { madeira: 8 }, hp: 40, solido: false, luz: true, desc: 'Ilumina a noite e cura devagar quem fica perto.' },
  // Produção (trabalho = camponeses que trabalham ali; taxa = unidades por trabalhador por dia, antes de estação e moral)
  fazenda: { nome: 'Fazenda', w: 3, h: 2, custo: { madeira: 30 }, hp: 100, solido: false, trabalho: { rec: 'comida', taxa: 6, vagas: 3 }, desc: 'Produz comida. No inverno quase nada cresce: guarde comida no outono.' },
  serraria: { nome: 'Serraria', w: 2, h: 2, custo: { madeira: 40, pedra: 5 }, hp: 160, solido: true, trabalho: { rec: 'madeira', taxa: 4, vagas: 3 }, desc: 'Camponeses cortam madeira para você todo dia.' },
  pedreira: { nome: 'Pedreira', w: 2, h: 2, custo: { madeira: 30, pedra: 10 }, hp: 200, solido: true, trabalho: { rec: 'pedra', taxa: 3, vagas: 3 }, desc: 'Camponeses quebram pedra todo dia.' },
  mina: { nome: 'Mina de Ferro', w: 2, h: 2, custo: { madeira: 50, pedra: 30 }, hp: 220, solido: true, trabalho: { rec: 'ferro', taxa: 1.5, vagas: 3 }, desc: 'Ferro é raro: dá armas e armaduras melhores.' },
  quartel: { nome: 'Quartel', w: 3, h: 2, custo: { madeira: 60, pedra: 25 }, hp: 260, solido: true, desc: 'Abriga 6 soldados e permite recrutar. Soldados comem 3 de comida por dia.' },
  forja: { nome: 'Forja', w: 2, h: 2, custo: { madeira: 40, pedra: 30 }, hp: 220, solido: true, desc: 'Melhora armas e armaduras e libera lanceiros, arqueiros e cavaleiros.' },
  taverna: { nome: 'Taverna', w: 3, h: 2, custo: { madeira: 50, pedra: 15 }, hp: 200, solido: true, taverna: true, desc: 'O povo se diverte: +3 de moral por dia (até 2 tavernas). Permite dar Festas.' },
  mercado: { nome: 'Mercado', w: 3, h: 2, custo: { madeira: 60, pedra: 20 }, hp: 180, solido: true, mercado: true, desc: 'Permite comprar e vender recursos por ouro. Os preços mudam todo dia.' },
};

export const custoTexto = (c) => Object.entries(c).map(([k, v]) => `${v} ${NOMES_REC[k].toLowerCase()}`).join(', ') || 'grátis';

export function capacidade(g) {
  let cap = CAP_BASE;
  for (const b of g.constr) if (b.tipo === 'armazem') cap += CATALOGO.armazem.cap;
  return cap;
}
export const cargaTotal = (g) => RECURSOS.reduce((s, r) => s + (g.carga[r] || 0), 0);
export const forte = (g) => g.constr.find((b) => b.tipo === 'forte');
export const dentroDoRefugio = (g, x, y) => { const f = forte(g); return !!f && Math.hypot(x - (f.x + 1.5), y - (f.y + 1.5)) <= raioRefugio(g); };

// ---- mapa de sólidos (não é salvo; reconstruído a partir da lista de construções) ----
export function reconstruirSolidos(g) {
  g.world.solidos = new Uint8Array(W * H);     // 1 = bloqueia todos, 2 = portão (bloqueia só inimigos)
  for (const b of g.constr) {
    const c = CATALOGO[b.tipo];
    for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++) {
      const v = c.solido ? 1 : (c.portao ? 2 : 0);
      if (v) g.world.solidos[(b.y + j) * W + b.x + i] = v;
    }
  }
}

export function inicializarRefugio(g) {
  const m = REGIOES[0];
  g.constr = []; g.nextConstrId = 1;
  g.estoque = { madeira: 60, pedra: 15, comida: 60, ferro: 0, ouro: 20 };
  g.carga = { madeira: 0, pedra: 0, comida: 0, ferro: 0, ouro: 0 };
  g.tiros = [];
  construirSem(g, 'forte', m.x - 1, m.y - 1);
  const fz = construirSem(g, 'fazenda', m.x - 1, m.y + 4); fz.trab = 3;   // começa com uma fazenda funcionando
}

function construirSem(g, tipo, x, y) {
  const c = CATALOGO[tipo];
  const b = { id: g.nextConstrId++, tipo, x, y, hp: c.hp, hpMax: c.hp, cd: 0 };
  g.constr.push(b); reconstruirSolidos(g); return b;
}

// Pode construir em (x,y)? Retorna null se sim, ou o motivo.
export function motivoNaoPode(g, tipo, x, y) {
  const c = CATALOGO[tipo];
  if (c.unico && g.constr.some((b) => b.tipo === tipo)) return 'Só pode haver um.';
  const f = forte(g); if (!f) return 'Sem forte.';
  for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++) {
    const tx = x + i, ty = y + j;
    if (tx < 0 || ty < 0 || tx >= W || ty >= H) return 'Fora do mapa.';
    const t = tileAt(g.world, tx, ty);
    if (t === T.DEEP || t === T.SHALLOW || t === T.MOUNTAIN || t === T.SWAMP) return 'Terreno ruim aqui.';
    if (Math.hypot(tx - (f.x + 1.5), ty - (f.y + 1.5)) > raioRefugio(g)) return 'Longe demais do forte.';
    for (const b of g.constr) {
      const bc = CATALOGO[b.tipo];
      if (tx >= b.x && tx < b.x + bc.w && ty >= b.y && ty < b.y + bc.h) return 'Já tem algo aqui.';
    }
    const k = g.king; if (c.solido && Math.floor(k.x) === tx && Math.floor(k.y) === ty) return 'Você está no caminho.';
    for (const e of g.ents) if (c.solido && Math.floor(e.x) === tx && Math.floor(e.y) === ty) return 'Tem inimigo no local.';
  }
  return null;
}

export function podePagar(g, custo) { return Object.entries(custo).every(([r, v]) => (g.estoque[r] || 0) >= v); }

export function construir(g, tipo, x, y) {
  const c = CATALOGO[tipo];
  const m = motivoNaoPode(g, tipo, x, y); if (m) return { ok: false, motivo: m };
  if (!podePagar(g, c.custo)) return { ok: false, motivo: 'Faltam recursos: ' + custoTexto(c.custo) };
  for (const [r, v] of Object.entries(c.custo)) g.estoque[r] -= v;
  const b = construirSem(g, tipo, x, y);
  return { ok: true, b };
}

export function demolir(g, id) {
  const i = g.constr.findIndex((b) => b.id === id); if (i < 0) return false;
  const b = g.constr[i]; if (b.tipo === 'forte') return false;
  const c = CATALOGO[b.tipo];
  for (const [r, v] of Object.entries(c.custo)) g.estoque[r] = Math.min(capacidade(g), (g.estoque[r] || 0) + Math.floor(v * 0.5 * b.hp / b.hpMax));
  g.constr.splice(i, 1); reconstruirSolidos(g); return true;
}

// Guarda o que o rei carrega (respeita capacidade; o excesso fica com ele).
export function guardarCarga(g) {
  const cap = capacidade(g); let guardou = 0;
  for (const r of RECURSOS) {
    const livre = cap - g.estoque[r]; const q = Math.min(g.carga[r] || 0, Math.max(0, livre));
    if (q > 0) { g.estoque[r] += q; g.carga[r] -= q; guardou += q; }
  }
  return guardou;
}

export function construcaoEm(g, tx, ty) {
  for (const b of g.constr) { const c = CATALOGO[b.tipo]; if (tx >= b.x && tx < b.x + c.w && ty >= b.y && ty < b.y + c.h) return b; }
  return null;
}

export function danificar(g, b, dano) {
  b.hp -= dano;
  if (b.hp <= 0) {
    const i = g.constr.indexOf(b); if (i >= 0) g.constr.splice(i, 1);
    reconstruirSolidos(g);
    if (b.tipo === 'forte') g.fimDeJogo = true;
    else if (typeof g.moral === 'number') { g.moral = Math.max(0, g.moral - 3); g.perdasCerco = (g.perdasCerco || 0) + 1; }   // ver a base cair assusta o povo
    return true;
  }
  return false;
}

// Torres: atiram sozinhas.
export function passoTorres(g, dt, danoEmInimigo) {
  for (const b of g.constr) {
    if (b.tipo !== 'torre') continue;
    const c = CATALOGO.torre;
    b.cd = Math.max(0, b.cd - dt); if (b.cd > 0) continue;
    const cx = b.x + 1, cy = b.y + 1; let alvo = null, md = c.alcance;
    for (const e of g.ents) { const d = Math.hypot(e.x - cx, e.y - cy); if (d < md) { md = d; alvo = e; } }
    if (!alvo) continue;
    b.cd = c.cadencia;
    g.tiros.push({ x0: cx, y0: cy - 0.8, x1: alvo.x, y1: alvo.y - 0.3, t: 0 });
    danoEmInimigo(alvo, c.dano);
  }
  for (const t of g.tiros) t.t += dt;
  if (g.tiros.length) g.tiros = g.tiros.filter((t) => t.t < 0.2);
}

export function serialize(g) { return { constr: g.constr, nextConstrId: g.nextConstrId, estoque: g.estoque, carga: g.carga }; }
export function restaurar(g, s) {
  if (!s || !Array.isArray(s.constr)) return;
  g.constr = s.constr; g.nextConstrId = s.nextConstrId; g.estoque = s.estoque; g.carga = s.carga; reconstruirSolidos(g);
}
