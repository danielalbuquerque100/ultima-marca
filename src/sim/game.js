// Estado e regras do jogo (sem nada de tela: dá para rodar no Node).
import { generateWorld, REGIOES, walkable, speedAt, tileAt, regionAt, T, liberado, zonaAt } from './world.js';
import { mulberry32 } from './rng.js';
import * as R from './refugio.js';
import * as E from './economia.js';
import * as S from './soldados.js';
import * as B from './barao.js';
import * as M from './magia.js';
import * as Gu from './guerra.js';
import * as Ev from './eventos.js';
import * as Mi from './missoes.js';
import * as P from './povo.js';
import * as Re from './reinos.js';
import * as V from './vilas.js';
import * as Vi from './vida.js';
import * as Hb from './habilidades.js';
import * as Cq from './conquistas.js';
import * as An from './animais.js';
import * as Es from './escudeiro.js';
import * as Fe from './ferramentas.js';
import * as Ch from './chefes.js';
import * as Lt from './loot.js';
import * as Pe from './pedidos.js';
import * as Ca from './campanha.js';
import * as Ms from './masmorras.js';
import * as Su from './surpresas.js';
import * as Pt from './pet.js';
import * as Be from './bestiario.js';
const HK ={ msg: (g, t) => msg(g, t), fx: (...a) => fx(...a), xp: (g, x) => ganhaXp(g, x) };

export const DIA_SEG = 240;              // 1 dia de jogo = 240 s reais (a 1x)
export const DIAS_ESTACAO = 15;
export const ESTACOES = ['Primavera', 'Verão', 'Outono', 'Inverno'];
export const SAVE_KEY = 'ultima-marca-save-v5';   // v4 do jogo: mundo novo, save novo (o antigo fica guardado)

// Inimigos. Números "de verdade" serão balanceados na etapa 9.
export const TIPOS = {
  bandido: { nome: 'Bandido', hp: 30, dano: 8, vel: 2.4, alcance: 1.05, aggro: 7, wind: 0.5, cd: 1.2, xp: 10, r: 0.34, ouro: 3 },
  lobo: { nome: 'Lobo', hp: 16, dano: 6, vel: 4.0, alcance: 0.95, aggro: 9, wind: 0.3, cd: 0.9, xp: 6, r: 0.3, comida: 4 },
  // Chefes opcionais da ilha (um de cada; guardam equipamento único)
  ulfgar: { nome: 'Ulfgar, o Urso Corvino', hp: 260, dano: 17, vel: 2.8, alcance: 1.5, aggro: 10, wind: 0.6, cd: 1.3, xp: 140, r: 0.42, escala: 1.6, chefeIlha: 'ulfgar' },
  ironar: { nome: 'Ironar, Sentinela da Mina', hp: 380, dano: 24, vel: 1.9, alcance: 1.6, aggro: 9, wind: 0.85, cd: 1.9, xp: 210, r: 0.46, escala: 1.8, chefeIlha: 'ironar' },
  velkan: { nome: 'Velkan, o Devorado pela Cinza', hp: 320, dano: 19, vel: 3.2, alcance: 1.4, aggro: 11, wind: 0.45, cd: 1.0, xp: 230, r: 0.4, escala: 1.5, chefeIlha: 'velkan' },
  alvar: { nome: 'Alvar, o Capitão Afogado', hp: 300, dano: 21, vel: 3.3, alcance: 1.5, aggro: 10, wind: 0.5, cd: 1.15, xp: 230, r: 0.4, escala: 1.5, chefeIlha: 'alvar' },
  // Tropas do Barão
  saqueador: { nome: 'Saqueador', hp: 22, dano: 7, vel: 3.5, alcance: 1.0, aggro: 7, wind: 0.35, cd: 1.0, xp: 8, r: 0.32, ouro: 4, rouba: true },
  aldric: { nome: 'Aldric, Arauto da Névoa', hp: 1100, dano: 26, vel: 3.2, alcance: 1.8, aggro: 30, wind: 0.5, cd: 0.95, xp: 3000, r: 0.5, ouro: 500, escala: 2.0, capitao: true },
  barao: { nome: 'Barão Gaerik de Valmont', hp: 420, dano: 20, vel: 2.9, alcance: 1.4, aggro: 14, wind: 0.55, cd: 1.1, xp: 250, r: 0.4, ouro: 0, escala: 1.4, chefe: true },
  soldado: { nome: 'Soldado de Valmont', hp: 48, dano: 10, vel: 2.7, alcance: 1.15, aggro: 8, wind: 0.5, cd: 1.2, xp: 14, r: 0.34, ouro: 6 },
  brutamontes: { nome: 'Brutamontes', hp: 120, dano: 19, vel: 2.0, alcance: 1.3, aggro: 7, wind: 0.75, cd: 1.7, xp: 32, r: 0.42, ouro: 15, cerco: 2.2, escala: 1.35 },
  // Reinos rivais
  cultista: { nome: 'Cultista do Pântano', hp: 46, dano: 11, vel: 2.9, alcance: 1.1, aggro: 8, wind: 0.5, cd: 1.1, xp: 15, r: 0.33, ouro: 7 },
  nomade: { nome: 'Nômade do Deserto', hp: 34, dano: 9, vel: 4.0, alcance: 1.05, aggro: 9, wind: 0.35, cd: 0.9, xp: 12, r: 0.32, ouro: 6 },
  cacador: { nome: 'Caçador do Gelo', hp: 58, dano: 13, vel: 3.1, alcance: 1.15, aggro: 9, wind: 0.5, cd: 1.1, xp: 17, r: 0.34, ouro: 7 },
  minerador: { nome: 'Minerador Rebelde', hp: 64, dano: 12, vel: 2.6, alcance: 1.15, aggro: 7, wind: 0.6, cd: 1.2, xp: 16, r: 0.35, ouro: 8 },
  arauto: { nome: 'Arauto da Névoa', hp: 900, dano: 30, vel: 3.0, alcance: 1.6, aggro: 20, wind: 0.55, cd: 1.1, xp: 400, r: 0.5, ouro: 250, escala: 1.9, capitao: true },
  g_raizes: { nome: 'Guardião das Raízes', hp: 280, dano: 18, vel: 2.4, alcance: 1.6, aggro: 30, wind: 0.6, cd: 1.3, xp: 300, r: 0.5, ouro: 60, escala: 1.6, capitao: true, golpe: 'anel' },
  g_tumulo: { nome: 'Rei do Túmulo', hp: 340, dano: 22, vel: 2.2, alcance: 1.5, aggro: 30, wind: 0.7, cd: 1.4, xp: 420, r: 0.46, ouro: 120, escala: 1.6, capitao: true, golpe: 'chuva', chama: 'soldado' },
  g_lodo: { nome: 'Mãe do Lodo', hp: 360, dano: 20, vel: 2.0, alcance: 1.7, aggro: 30, wind: 0.6, cd: 1.3, xp: 480, r: 0.55, ouro: 90, escala: 1.6, capitao: true, golpe: 'nuvem', chama: 'cultista' },
  g_abade: { nome: 'O Abade que Ainda Reza', hp: 380, dano: 24, vel: 3.0, alcance: 1.6, aggro: 30, wind: 0.5, cd: 1.1, xp: 600, r: 0.44, ouro: 150, escala: 1.7, capitao: true, golpe: 'marca', some: true },
  g_jarl: { nome: 'Jarl Congelado de Hrafnholm', hp: 460, dano: 28, vel: 2.6, alcance: 1.7, aggro: 30, wind: 0.65, cd: 1.3, xp: 900, r: 0.5, ouro: 220, escala: 1.8, capitao: true, golpe: 'linha', chama: 'soldado' },
  g_wyrm: { nome: 'Wyrm de Pedra', hp: 700, dano: 32, vel: 2.2, alcance: 2.2, aggro: 30, wind: 0.8, cd: 1.6, xp: 1400, r: 0.7, ouro: 400, escala: 2.0, capitao: true, golpe: 'fogo' },
  capitao: { nome: 'Capitão do Cerco', hp: 300, dano: 22, vel: 2.8, alcance: 1.4, aggro: 16, wind: 0.6, cd: 1.2, xp: 120, r: 0.42, ouro: 70, escala: 1.5, capitao: true },
  karzano: { nome: 'Guerreiro de Karzan', hp: 40, dano: 10, vel: 3.7, alcance: 1.05, aggro: 8, wind: 0.4, cd: 1.0, xp: 13, r: 0.32, ouro: 6 },
  nordico: { nome: 'Guerreiro do Gelo', hp: 78, dano: 14, vel: 2.5, alcance: 1.2, aggro: 8, wind: 0.6, cd: 1.3, xp: 20, r: 0.36, ouro: 8 },
  morvano: { nome: 'Soldado de Morvane', hp: 52, dano: 12, vel: 3.0, alcance: 1.1, aggro: 8, wind: 0.5, cd: 1.1, xp: 16, r: 0.34, ouro: 7 },
  emir: { nome: 'Emir Jaffar al-Rashid', hp: 560, dano: 22, vel: 3.3, alcance: 1.4, aggro: 14, wind: 0.45, cd: 1.0, xp: 300, r: 0.4, escala: 1.4, senhor: 'karzan' },
  jarl: { nome: 'Jarl Svend Ossoferro', hp: 760, dano: 30, vel: 2.5, alcance: 1.6, aggro: 14, wind: 0.7, cd: 1.5, xp: 380, r: 0.44, escala: 1.5, senhor: 'gelo' },
  condessa: { nome: 'Condessa Isolde de Morvane', hp: 520, dano: 20, vel: 3.1, alcance: 1.4, aggro: 14, wind: 0.5, cd: 1.0, xp: 340, r: 0.4, escala: 1.4, senhor: 'morvane' },
  espiao: { nome: 'Espião', hp: 14, dano: 3, vel: 4.2, alcance: 1.0, aggro: 0, wind: 0.4, cd: 1.0, xp: 12, r: 0.28, ouro: 10, espiao: true },
};

export const xpParaNivel = (n) => 25 + n * 15 + 3 * n * n;   // v4: curva mais longa (nível 9 ~1 h de jogo, nível 24 no fim do ato IV)

function achaChao(world, x, y) {
  for (let r = 0; r < 12; r++) for (let a = 0; a < 16; a++) {
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (walkable(world, px, py)) return [px, py];
  }
  return [x, y];
}

export const nivelZona = (g, x, y) => (zonaAt(g.world, x, y).nivel || 1);
export const escalaZona = (n) => 1 + (n - 1) * 0.15;                 // vida do inimigo por nível da região
export const escalaDia = (g) => 1 + Math.min(1.6, (dayOf(g) - 1) * 0.018);   // inimigos ficam mais fortes com o tempo
function novoInimigo(g, tipo, x, y, extra = {}) {
  const temEsc = extra.escala !== undefined; let mult = extra.escala || 1; delete extra.escala; const bossK = Ch.ehChefe(TIPOS[tipo]) ? 1.6 : 1;
  const nv = extra.nivel || (temEsc || g.semBarao ? 0 : nivelZona(g, x, y)); delete extra.nivel; let dmN = mult, xpK = 1;   // v4: quem nasce numa região tem a força dela
  if (nv > 1) { mult = Math.max(mult, escalaZona(nv)); dmN = Math.max(dmN, 1 + (nv - 1) * 0.09); xpK = 1 + (nv - 1) * 0.12; }
  const e = { id: g.nextId++, tipo, x, y, nv: nv || 1, xpK, hp: Math.round(TIPOS[tipo].hp * mult * bossK), hpMax: Math.round(TIPOS[tipo].hp * mult * bossK), dm: dmN * (bossK > 1 ? 1.15 : 1), kb: 0, kx: 0, ky: 0, wind: 0, cd: 0, flash: 0, face: 0, ...extra };
  g.ents.push(e); return e;
}

const CHEFES = { ulfgar: { reg: 'floresta_corvina', dx: -4, dy: -6 }, ironar: { reg: 'colinas_ferro', dx: 3, dy: 2 }, velkan: { reg: 'pantano_cinza', dx: 0, dy: 3 }, alvar: { reg: 'costa_naufragos' } };
const casaChefe = {};
function lugarChefe(g, id) {
  if (casaChefe[g.seed + id]) return casaChefe[g.seed + id];
  const c = CHEFES[id], R0 = REGIOES.find((r) => r.id === c.reg); let x, y;
  if (R0.x >= 0) { x = R0.x + (c.dx || 0); y = R0.y + (c.dy || 0); }
  else { const idx = REGIOES.indexOf(R0); let sx = 0, sy = 0, n = 0; const { region, w, h } = g.world; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (region[j * w + i] === idx && walkable(g.world, i, j)) { sx += i; sy += j; n++; } x = n ? sx / n : 60; y = n ? sy / n : 20; }
  const [cx, cy] = achaChao(g.world, x, y); return (casaChefe[g.seed + id] = { x: cx, y: cy });
}
let chefeT = 0;
function chefesIlha(g, dt) {
  chefeT -= dt; if (chefeT > 0) return; chefeT = 2;
  const k = g.king, s = g.mi;
  for (const id of Object.keys(CHEFES)) {
    if (s.chefes && s.chefes[id]) continue;
    const l = lugarChefe(g, id), d = Math.hypot(k.x - l.x, k.y - l.y), vivo = g.ents.some((e) => e.tipo === id && e.hp > 0);
    if (!vivo && d < 45) novoInimigo(g, id, l.x, l.y, { ancora: { x: l.x, y: l.y } });
    if (d < 22 && !(s.avisos || (s.avisos = {}))[id]) { s.avisos[id] = true; const pf = Mi.personagem('chefe_' + id), fala = pf && pf.falas && pf.falas.primeiro_encontro && pf.falas.primeiro_encontro[0]; msg(g, `Você sente uma presença terrível por perto: ${TIPOS[id].nome}.${fala ? ' «' + fala + '»' : ''} Ele é bem mais forte que você. Volte com soldados e equipamento.`); }
  }
}

function spawnInicial(g) {
  const rnd = mulberry32(g.seed + 5);
  const Rg = (id) => REGIOES.find((r) => r.id === id);
  const m = Rg('marca'), f = Rg('floresta_corvina'), v = Rg('vale_dourado');
  const grupo = (cx, cy, tipo, n) => {
    for (let i = 0; i < n; i++) { const [x, y] = achaChao(g.world, cx + (rnd() - 0.5) * 4, cy + (rnd() - 0.5) * 4); novoInimigo(g, tipo, x, y); }
  };
  grupo(m.x + (f.x - m.x) * 0.5, m.y + (f.y - m.y) * 0.5, 'bandido', 3);
  grupo(m.x + (v.x - m.x) * 0.4, m.y + (v.y - m.y) * 0.4 - 6, 'lobo', 2);
}

export function newGame(seed = 1337, opts = {}) {
  const world = generateWorld(seed);
  const m = REGIOES[0];
  const g = {
    seed, world, t: DIA_SEG * 0.25,       // começa às 06:00 do dia 1
    king: { x: m.x + 2.6, y: m.y + 3.2, vx: 0, vy: 0, face: 1, hp: 100, hpMax: 100, stam: 100, stamMax: 100, atkT: 0, atkHit: true, dodgeT: 0, dodgeCd: 0, hurtT: 0, regenT: 0, nivel: 1, xp: 0, dano: 12, coleta: 0, coletando: false },
    ents: [], nextId: 1, fx: [], som: [], msgs: [], mortes: 0, dormindo: false, fimDeJogo: false, proxRaid: Infinity, raids: 0,
  };
  g.rnd = mulberry32(seed + 77);
  R.inicializarRefugio(g);
  Lt.iniciar(g); Pe.iniciar(g);
  g.ferram = opts.magro ? { machado: 0, picareta: 0 } : { machado: 1, picareta: 1 };
  if (opts.magro) g.estoque = { madeira: 0, pedra: 0, comida: 25, ferro: 0, ouro: 0 };
  E.iniciarEconomia(g); g.diaEco = 1; S.iniciarSoldados(g); B.iniciarBarao(g); M.iniciarMagia(g); Gu.iniciarGuerra(g); Ca.iniciar(g); Ms.iniciar(g, achaChao); Su.iniciar(g); iniciarExplor(g); Pt.iniciar(g); Be.iniciar(g); Ev.iniciarEventos(g); g.mi = Mi.novo(); P.iniciarPovo(g); Re.iniciarReinos(g); V.iniciarVilas(g); Vi.iniciarVida(g); An.iniciarAnimais(g); if (opts.magro) Es.iniciarEscudeiro(g, m.x + 2, m.y + 5); else { S.darSoldado(g, 'milicia', m.x + 1.8, m.y + 4.4); S.darSoldado(g, 'milicia', m.x + 3.4, m.y + 4.4); } g.proxRaid = 11; g.faunaT = 0;
  for (const p of g.barao.postos) { const [px, py] = achaChao(world, p.x, p.y); p.x = px; p.y = py; }
  spawnInicial(g);
  return g;
}

export { Ev, Mi };
export const dayOf = (g) => Math.floor(g.t / DIA_SEG) + 1;
export const hourOf = (g) => ((g.t % DIA_SEG) / DIA_SEG) * 24;
export { HKV };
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

function mover(world, o, dx, dy, raio, inimigo = false) {
  const ok = (x, y) => walkable(world, x - raio, y - raio, inimigo) && walkable(world, x + raio, y - raio, inimigo) && walkable(world, x - raio, y + raio, inimigo) && walkable(world, x + raio, y + raio, inimigo) && (inimigo || liberado(world, x, y));
  const x0 = o.x, y0 = o.y;
  if (ok(o.x + dx, o.y)) o.x += dx;
  if (ok(o.x, o.y + dy)) o.y += dy;
  return Math.hypot(o.x - x0, o.y - y0);
}

const ganhaOuro = (g, n) => { g.estoque.ouro = Math.min(R.capacidade(g), g.estoque.ouro + n); };
const dirNome4 = (a, b) => { const dx = b[0] - a.x, dy = b[1] - a.y; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'leste' : 'oeste') : (dy > 0 ? 'sul' : 'norte'); };
// ---- v4: campanha "A Coroa e a Névoa"
const HEROIS = { roderick: { tipo: 'cavaleiro', nome: 'Roderick', hpK: 2.2, danoK: 1.8 }, morana: { tipo: 'arqueiro', nome: 'Morana', hpK: 2.4, danoK: 2.4 } };
function companheiro(g, id) {
  const h = HEROIS[id]; if (!h || g.soldados.some((s) => s.heroi === id)) return;
  const s = S.darSoldado(g, h.tipo, g.king.x + 1.2, g.king.y + 0.8);
  s.heroi = id; s.nomeHeroi = h.nome; s.hpK = h.hpK; s.danoK = h.danoK; s.hpMax = Math.round(s.hpMax * h.hpK); s.hp = s.hpMax;
  msg(g, `${h.nome} entrou para o seu grupo! Ele luta ao seu lado e não morre: se cair, volta ao forte para se curar.`);
}
function gaerik(g, valor) {
  const b = g.ents.find((e) => e.tipo === 'barao' && e.hp > 0);
  if (valor === 'executado') { if (b) { b.rendido = false; danoNoInimigo(g, b, b.hp + 1, true, true); } else g.porto.derrotado = true; }
  else { if (b) { b.hp = 0; b.sumiu = true; } for (const e of g.ents) if (e.porto && e.hp > 0) { e.hp = 0; e.sumiu = true; } g.porto.derrotado = true; ganhaXp(g, 800); msg(g, 'O Barão Gaerik se rendeu e jurou lealdade. A guarda dele baixa as armas. O farol continua aceso.'); }
}
const CAH = { enfileira: (g, c) => Mi.enfileira(g, c), msg: (g, t) => msg(g, t), capacidade: (g) => R.capacidade(g), ganhaXp: (g, x) => ganhaXp(g, x), companheiro, gaerik, lugarChefe: (g, id) => lugarChefe(g, id) };
// v4: o forte cresce com a história. Cada estágio: mais vida para o forte, povo mais animado e uma cena.
const CASTELO = [null, null,
  { nome: 'Forte de Pedra', texto: 'Pedreiros do Vale trocaram a base podre por pedra. Pela primeira vez em anos, o forte parece que vai durar.' },
  { nome: 'Castelo da Marca', texto: 'Duas torres de pedra sobem dos lados do portão. Os viajantes já chamam o seu forte de castelo.' },
  { nome: 'Castelo de Aldermar', texto: 'A torre de menagem está pronta, alta o bastante para ver o mar. Daqui de cima, a ilha parece sua.' },
  { nome: 'Cidadela Real', texto: 'O estandarte dourado sobe ao topo. Não é mais um forte de madeira com doze famílias: é a sede de um reino.' }];
// v4: os companheiros falam durante a jornada (lutando, explorando, no perigo)
const FALAS = {
  roderick: { luta: ['Fique atrás do meu escudo, majestade!', 'Já vi homens piores que esses. Não muitos.', 'Pela Marca!', 'Isso é tudo que eles têm?'],
    perigo: ['Esse lugar é forte demais para nós, majestade. Pense bem.', 'Sinto cheiro de emboscada.'],
    anda: ['Seu pai andava por essa estrada sozinho. Dizia que pensava melhor assim.', 'Um dia vou contar ao senhor por que larguei os Corvos. Hoje não.', 'Quando isso acabar, quero uma cerveja e uma semana de sono.', 'O Conselheiro Aldric... nunca gostei dos olhos dele.'] },
  morana: { luta: ['Queimem!', 'A Névoa ensina coisas, menino. Olha só.', 'Mais um para o pântano.', 'Sangue velho, magia velha.'],
    perigo: ['Aqui a Névoa respira perto demais.', 'Volte, menino. Esse lugar ainda não é para você.'],
    anda: ['Sua mãe tinha esse mesmo jeito de andar, sabia?', 'As árvores daqui cochicham o seu nome.', 'Toda magia cobra. Lembre disso quando a marca doer.', 'Eu vi o farol apagar em sonho. Três vezes.'] } };
function falasHerois(g, dt) {
  g.falaT = (g.falaT === undefined ? 40 : g.falaT) - dt; if (g.falaT > 0) return;
  const k = g.king, hs = g.soldados.filter((s) => s.heroi && s.hp > 0 && Math.hypot(s.x - k.x, s.y - k.y) < 10 && FALAS[s.heroi]); if (!hs.length) { g.falaT = 20; return; }
  const h = hs[Math.floor(g.rnd() * hs.length)], F = FALAS[h.heroi];
  const luta = g.ents.some((e) => e.hp > 0 && !e.cap && Math.hypot(e.x - k.x, e.y - k.y) < 8), perigo = nivelZona(g, k.x, k.y) - k.nivel >= 4;
  const L = luta ? F.luta : perigo ? F.perigo : F.anda; if (!L || R.dentroDoRefugio(g, k.x, k.y)) { g.falaT = 15; return; }
  fx(g, h.x, h.y - 1.6, '«' + L[Math.floor(g.rnd() * L.length)] + '»', h.heroi === 'morana' ? '#c9a8ff' : '#9fd0ff');
  g.falaT = luta ? 25 + g.rnd() * 20 : 70 + g.rnd() * 60;
}
// v4: exploração. O mapa é dividido em células de 5x5 tiles; o rei revela as que vê (raio 16).
export const EXC = 5;
function iniciarExplor(g) { const w = Math.ceil(g.world.w / EXC), h = Math.ceil(g.world.h / EXC); g.explor = { w, h, d: new Uint8Array(w * h), v: 1, t: 0 }; revelar(g, g.king.x, g.king.y, 22); }
export function revelar(g, x, y, r) {
  const E = g.explor; if (!E) return; const rc = r / EXC, cx = x / EXC, cy = y / EXC; let mudou = false;
  for (let j = Math.max(0, Math.floor(cy - rc)); j <= Math.min(E.h - 1, Math.ceil(cy + rc)); j++) for (let i = Math.max(0, Math.floor(cx - rc)); i <= Math.min(E.w - 1, Math.ceil(cx + rc)); i++) {
    if ((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2 > rc * rc) continue; if (!E.d[j * E.w + i]) { E.d[j * E.w + i] = 1; mudou = true; } }
  if (mudou) E.v++;
}
export const explorado = (g, x, y) => !g.explor || !!g.explor.d[Math.floor(y / EXC) * g.explor.w + Math.floor(x / EXC)];
function explorar(g, dt) { const E = g.explor; if (!E) return; E.t -= dt; if (E.t > 0) return; E.t = 0.4; revelar(g, g.king.x, g.king.y, 16); }
function packExplor(g) { const E = g.explor; if (!E) return null; let s = ''; for (let i = 0; i < E.d.length; i += 8) { let b = 0; for (let k = 0; k < 8; k++) if (E.d[i + k]) b |= 1 << k; s += String.fromCharCode(b); } return btoa(s); }
function unpackExplor(g, p) { const E = g.explor; if (!E || !p) return; try { const s = atob(p); for (let i = 0; i < s.length; i++) { const b = s.charCodeAt(i); for (let k = 0; k < 8; k++) if (b & (1 << k) && i * 8 + k < E.d.length) E.d[i * 8 + k] = 1; } E.v++; } catch { /* save antigo sem exploração */ } }
export function castelo(g) {
  if (!g.camp) return; const n = Math.min(5, Ca.ato(g)); if (n <= (g.castelo || 1)) return;
  g.castelo = n; const f = R.forte(g); if (f) { f.hpMax = 900 + (n - 1) * 450; f.hp = f.hpMax; }
  if (typeof g.moral === 'number') g.moral = Math.min(100, g.moral + 8);
  const c = CASTELO[n]; Mi.enfileira(g, { titulo: `🏰 ${c.nome}`, texto: c.texto + ` (O forte agora aguenta ${900 + (n - 1) * 450} de dano.)` }); som(g, 'construir');
}
const HMS = { spawn: (...a) => novoInimigo(...a), achaChao: (...a) => achaChao(...a), msg: (...a) => msg(...a), som: (g, n) => som(g, n), enfileira: (g, c) => Mi.enfileira(g, c), nome: (t) => TIPOS[t].nome,
  drop: (g, t, c) => Lt.dropa(g, t, HKV, c), capacidade: (g) => R.capacidade(g), ganhaXp: (g, x) => ganhaXp(g, x) };
const HSU = { ...HMS, nivelZona: (g, x, y) => nivelZona(g, x, y), emCasa: (g) => R.dentroDoRefugio(g, g.king.x, g.king.y), perigo: (...a) => Ch.perigo(...a), darSoldado: (g, t, x, y) => S.darSoldado(g, t, x, y) };
CAH.surpresa = (g, chave, i) => Su.escolher(g, chave, i, HSU);
const HPT = { andavel: (g, x, y) => walkable(g.world, x, y, true), dano: (g, e, d, r) => danoNoInimigo(g, e, d, r), fx: (...a) => fx(...a), ganhaXp: (g, x) => ganhaXp(g, x), msg: (...a) => msg(...a), som: (g, n) => som(g, n), danoInimigo: (e) => TIPOS[e.tipo].dano * (e.dm || 1) };
export { CAH, lugarChefe };
// o chefe final aparece no farol quando chega a hora
function arautoFinal(g) {
  if (!g.camp || !g.porto || g.camp.aldricMorto) return; const p = Ca.atual(g); if (!p || p.id !== 'final') return;
  const k = g.king, d = Math.hypot(k.x - g.porto.x, k.y - g.porto.y);
  const vivo = g.ents.some((e) => e.tipo === 'aldric' && e.hp > 0);
  if (!vivo && d < 26) {
    novoInimigo(g, 'aldric', g.porto.x, g.porto.y - 2, { ancora: { x: g.porto.x, y: g.porto.y }, nivel: 30 });
    for (let i = 0; i < 6; i++) novoInimigo(g, i % 3 ? 'soldado' : 'brutamontes', g.porto.x + Math.cos(i) * 5, g.porto.y + Math.sin(i) * 5, { ancora: { x: g.porto.x, y: g.porto.y }, nivel: 26 });
    msg(g, 'ALDRIC: «Venha, majestade. Venha ver o que a Névoa fez com duzentos anos de paciência.»'); g.tremor = 0.8; som(g, 'alerta');
  }
}
const HKV = { aoBau: (...a) => Pe.aoBau(...a), drop: (...a) => Lt.dropa(...a), ferir: (...a) => ferirRei(...a), dano: (...a) => danoNoInimigo(...a), som: (g, n) => som(g, n), refugio: (g, x, y) => R.dentroDoRefugio(g, x, y), dir: dirNome4, spawn: (...a) => novoInimigo(...a), msg: (...a) => msg(...a), escala: (g) => escalaDia(g), ganhaOuro, ganhaXp: (...a) => ganhaXp(...a), fx: (...a) => fx(...a), cap: (g) => R.capacidade(g), contaBaus: () => {}, andavel: (g, x, y) => walkable(g.world, x, y, true) };
export const som = (g, n) => { if (g.som.length < 14) g.som.push(n); };
const fx = (g, x, y, txt, cor) => {
  g.fx.push({ x, y, txt, cor, t: 0 }); if (g.fx.length > 40) g.fx.shift();
  if (cor === '#ff5a4a') som(g, 'dor'); else if (cor === '#ffffff') som(g, 'acerto'); else if (cor === '#e8d9a0' || cor === '#8fe08f') som(g, 'coleta'); else if (/NÍVEL/.test(txt)) som(g, 'nivel'); else if (cor === '#ffd24a') som(g, 'moeda'); else if (/COMBO/.test(txt)) som(g, 'combo');
};
export const msg = (g, texto) => {
  g.msgs.push(texto); if (g.msgs.length > 10) g.msgs.shift();
  if (/ALERTA|Invasores|marcha contra|cerco/i.test(texto)) som(g, 'alerta'); else if (/foi libertada|é sua aliada|está derrotado|caiu! O/.test(texto)) som(g, 'vitoria'); else if (/O forte caiu/.test(texto)) som(g, 'queda');
};


function ganhaXp(g, xp) {
  const k = g.king; k.xp += xp;
  while (k.xp >= xpParaNivel(k.nivel)) {
    k.xp -= xpParaNivel(k.nivel); k.nivel++;
    k.hpMax += 10; k.hp = Math.min(k.hpMax, k.hp + 20); k.dano += 2; k.stamMax += 5;
    msg(g, `Você subiu para o nível ${k.nivel}! Mais vida, força e fôlego. +1 ponto de habilidade (☰ → Habilidades).`);
    fx(g, k.x, k.y - 1, 'NÍVEL ' + k.nivel, '#ffe27a');
  }
}

export function ferirRei(g, dano, de) {
  const k = g.king;
  if (k.dodgeT > 0 || k.hurtT > 0 || k.hp <= 0) return false;
  dano = Math.max(1, Math.round(dano * M.fatorDanoSofrido(g) * Mi.fatorDefesa(g)));
  k.hp -= dano; k.hurtT = 0.45;
  fx(g, k.x, k.y - 0.8, '-' + Math.round(dano), '#ff5a4a');
  if (de) { const a = Math.atan2(k.y - de.y, k.x - de.x); k.vx = Math.cos(a) * 5; k.vy = Math.sin(a) * 5; k.kbT = 0.12; }
  if (k.hp <= 0) morrer(g);
  return true;
}

// Morte do rei: castigo pesado, mas não é o fim (o fim é cair o forte).
export function morrer(g) {
  const k = g.king, f = R.forte(g) || { x: REGIOES[0].x - 1, y: REGIOES[0].y - 1 };
  g.mortes++; Mi.aoMorrer(g); if (g.msgPend) { msg(g, g.msgPend); g.msgPend = null; }
  const dia = dayOf(g);
  g.t = dia * DIA_SEG + DIA_SEG * 0.25;          // acorda às 06:00 do dia seguinte
  k.x = f.x + 1.6; k.y = f.y + 3.6; k.hp = Math.ceil(k.hpMax * 0.4); k.stam = k.stamMax; k.hurtT = 0; k.dodgeT = 0; k.atkT = 0;
  k.xp = Math.floor(k.xp * 0.5);                  // perde metade da experiência do nível atual
  const perdeu = R.cargaTotal(g);
  for (const r of R.RECURSOS) g.carga[r] = 0;      // o que carregava fica no chão, perdido
  g.dormindo = false;
  msg(g, 'Você caiu em combate. Acordou no refúgio no dia seguinte, ferido, perdeu metade da experiência' + (perdeu ? ` e ${perdeu} itens que carregava.` : '.'));
  g.morreu = true;
}

function danoNoInimigo(g, e, dano, porRei, crit) {
  const tp = TIPOS[e.tipo];
  if (e.hp <= 0 || e.rendido) return;
  if (e.resist) dano = Math.max(1, Math.round(dano * (1 - e.resist)));   // couraça de pedra e afins
  if (porRei && g.best) dano = Math.round(dano * Be.bonusContra(g, e.tipo));   // v4.1: bestiário
  e.hp -= dano; e.flash = 0.12; if (porRei) e.furia = 14;       // quem apanha persegue sem limite
  if (e.tipo === 'barao' && g.camp && !g.camp.escolhas.gaerik && e.hp < e.hpMax * 0.3) {   // v4: o Barão se rende e o rei decide
    e.hp = Math.max(1, e.hp); e.rendido = true; e.wind = 0; fx(g, e.x, e.y - 1.4, 'RENDIDO', '#ffe27a'); Ca.rendeGaerik(g, CAH); return;
  }
  fx(g, e.x, e.y - 0.8, crit ? dano + '!' : String(dano), crit ? '#ffcc33' : '#ffffff');
  if (porRei) { const rb = Lt.bonus(g).roubo; if (rb) g.king.hp = Math.min(g.king.hpMax, g.king.hp + dano * rb / 100); }
  if (porRei) { g.parada = Math.max(g.parada || 0, crit ? 0.08 : 0.04); g.tremor = Math.max(g.tremor || 0, crit ? 0.35 : 0.12); }
  if (e.hp <= 0) {
    som(g, 'morte'); if (porRei) { g.tremor = Math.max(g.tremor || 0, Ch.ehChefe(tp) ? 0.9 : 0.3); g.parada = Math.max(g.parada || 0, Ch.ehChefe(tp) ? 0.2 : 0.07); } Gu.aoMorrer(g, e, { msg }); if (tp.chefe) B.carta(g, 'derrota_barao', dayOf(g), true);
    if (e.tipo === 'aldric' && g.camp) { g.camp.aldricMorto = true; msg(g, 'Aldric, o Arauto da Névoa, caiu! A luz do farol explode em branco sobre o mar.'); }
    Be.aoAbate(g, e, HSU); if (e.branco) Pt.ganhar(g, 'neve', HSU);
    Mi.aoAbate(g, e, porRei, HK); if (tp.chefeIlha) Mi.aoChefe(g, tp.chefeIlha, HK); if (tp.senhor) Re.aoMorrerSenhor(g, e, { msg, premio: premioReino });
    if (porRei) { const xg = Math.round(tp.xp * (e.xpK || 1)); fx(g, e.x, e.y - 1.1, `+${xg} xp`, '#ffe27a'); ganhaXp(g, xg); Vi.abate(g, HKV); Pe.aoAbate(g, HKV); Lt.dropa(g, Ch.ehChefe(tp) ? 'chefe' : 'mob', HKV, Ch.ehChefe(tp) ? 1 : 0.04); }
    // butim (vai direto para o estoque quando o inimigo é do Barão; o rei só carrega o que cabe)
    if (tp.ouro) { if (e.partida || e.posto) g.estoque.ouro = Math.min(R.capacidade(g), g.estoque.ouro + tp.ouro); else if (R.cargaTotal(g) < R.cargaMax(g)) g.carga.ouro += tp.ouro; }
    if (tp.comida && R.cargaTotal(g) < R.cargaMax(g)) g.carga.comida += tp.comida;
    if (e.roubo) { for (const [r, v] of Object.entries(e.roubo)) g.estoque[r] = Math.min(R.capacidade(g), g.estoque[r] + v); msg(g, 'Você recuperou o que o saqueador levou.'); }
    if (tp.espiao) { B.carta(g, 'espiao_capturado', dayOf(g)); g.barao.espioesPegos++; g.inteligencia.dia = dayOf(g); g.inteligencia.tropas = { ...g.barao.tropas }; B.noticiaBarao(g, dayOf(g), 'Um espião do Barão foi capturado.'); msg(g, 'Espião do Barão capturado! Você descobriu a força dele.'); }
  }
}

function golpeDoRei(g) {
  const k = g.king;
  for (const e of g.ents) {
    if (e.hp <= 0) continue;
    const tp = TIPOS[e.tipo];
    const dx = e.x - k.x, dy = e.y - k.y, d = Math.hypot(dx, dy);
    if (d > 1.7 + tp.r) continue;
    const a = Math.atan2(dy, dx);
    let da = Math.abs(a - k.face); if (da > Math.PI) da = 2 * Math.PI - da;
    if (da > 1.15) continue;                     // fora do arco (~66° para cada lado)
    e.kb = 0.14; e.kx = Math.cos(a) * 7; e.ky = Math.sin(a) * 7; e.wind = 0;
    const crit = !g.semCrit && g.rnd() < 0.16 + Lt.bonus(g).crit / 100; danoNoInimigo(g, e, Math.round((k.dano + Mi.bonusDano(g) + Lt.bonus(g).dano) * M.fatorDanoCausado(g) * Vi.danoCavalo(g) * (crit ? 1.8 : 1)), true, crit);
  }
  Vi.golpeViajantes(g, Math.round((k.dano + Mi.bonusDano(g)) * M.fatorDanoCausado(g)), HKV);
  g.ents = g.ents.filter((e) => e.hp > 0);
}

const PREF_SAQUE = ['armazem', 'fazenda', 'mercado', 'serraria', 'pedreira', 'mina'];
function alvoConstrucao(g, e) {
  let best = null, bd = 90, bs = 1e9;
  for (const b of g.constr) {
    const c = R.CATALOGO[b.tipo]; const cx = b.x + c.w / 2, cy = b.y + c.h / 2;
    const d = Math.hypot(cx - e.x, cy - e.y) - Math.max(c.w, c.h) / 2;
    let score = d;
    if (e.obj === 'saque' && PREF_SAQUE.includes(b.tipo)) score -= 14;       // saqueadores vão atrás de comida e ferro
    if (e.obj === 'sabotagem') { if (PREF_SAQUE.includes(b.tipo) || b.tipo === 'quartel' || b.tipo === 'forja') score -= 30; else score += 20; }
    if (e.obj === 'cerco' && (b.tipo === 'forte' || b.tipo === 'torre')) score -= 6;
    if (score < bs && d < bd) { bs = score; best = { b, cx, cy, d }; }
  }
  return best;
}

// roubo: saqueador que acerta armazém/fazenda leva um pouco e foge quando está carregado
function roubar(g, e, b) {
  if (!['armazem', 'forte', 'fazenda', 'mercado'].includes(b.tipo)) return;
  const rs = ['comida', 'ouro', 'ferro', 'madeira', 'pedra'].filter((r) => g.estoque[r] > 0);
  if (!rs.length) return;
  const r = rs[Math.floor(g.rnd() * rs.length)]; const q = Math.min(g.estoque[r], 3 + Math.floor(g.rnd() * 4));
  g.estoque[r] -= q; e.roubo = e.roubo || {}; e.roubo[r] = (e.roubo[r] || 0) + q;
  fx(g, b.x + 1, b.y, `-${q} ${R.NOMES_REC[r].toLowerCase()}`, '#ff9a6a');
  if (Object.values(e.roubo).reduce((s, v) => s + v, 0) >= 20) { e.fuga = true; msg(g, 'Um saqueador está fugindo com o seu estoque! Mate-o antes que escape.'); }
}

function sabotar(g, e, b) {
  B.carta(g, 'sabotagem', dayOf(g));
  const c = R.CATALOGO[b.tipo];
  b.hp = Math.max(1, b.hp - b.hpMax * 0.4);
  for (const r of ['madeira', 'comida']) g.estoque[r] = Math.floor(g.estoque[r] * 0.8);
  msg(g, `Um espião do Barão incendiou ${c.nome.toLowerCase()}! Perdeu madeira e comida.`);
  B.noticiaBarao(g, dayOf(g), `Sabotagem: ${c.nome} incendiado.`);
  e.hp = 0; e.sumiu = true;
}

function passoInimigo(g, e, dt) {
  const k = g.king, tp = TIPOS[e.tipo], w = g.world;
  e.flash = Math.max(0, e.flash - dt);
  if (e.rendido) { e.wind = 0; return; }                         // ajoelhado esperando a decisão do rei
  if (e.kb > 0) { e.kb -= dt; mover(w, e, e.kx * dt, e.ky * dt, tp.r, true); return; }
  if (e.fuga) { // recuando do ataque (ou fugindo com o butim)
    const f = R.forte(g); let ax = e.x - (f.x + 1.5), ay = e.y - (f.y + 1.5);
    if (e.origem) { ax = e.origem.x - e.x; ay = e.origem.y - e.y; }          // foge de volta pelo caminho de onde veio
    const ad = Math.hypot(ax, ay) || 1;
    const sp = tp.vel * 1.15 * speedAt(w, e.x, e.y); mover(w, e, ax / ad * sp * dt, ay / ad * sp * dt, tp.r, true); e.face = Math.atan2(ay, ax); e.wind = 0; return;
  }
  if (tp.espiao) { // espião: vai direto a uma construção importante e a incendeia
    const a = alvoConstrucao(g, e); if (!a) return;
    e.face = Math.atan2(a.cy - e.y, a.cx - e.x);
    if (a.d <= 1.3) { sabotar(g, e, a.b); return; }
    const sp = tp.vel * speedAt(w, e.x, e.y);
    const andou = mover(w, e, Math.cos(e.face) * sp * dt, Math.sin(e.face) * sp * dt, tp.r, true);
    if (andou < sp * dt * 0.25) { const b = R.construcaoEm(g, Math.floor(e.x + Math.cos(e.face) * 0.8), Math.floor(e.y + Math.sin(e.face) * 0.8)); if (b) sabotar(g, e, b); }
    return;
  }
  // alvo: o rei ou um soldado, o que estiver mais perto dentro do alcance de visão
  if (Ch.passo(g, e, dt, tp, HKV)) return;
  if (e.furia > 0) e.furia -= dt;
  if ((tp.chefeIlha || tp.senhor) && e.cd <= 0 && !e.wind) { const dd = Math.hypot(k.x - e.x, k.y - e.y); if (e.dashT > 0) { e.dashT -= dt; const a = Math.atan2(k.y - e.y, k.x - e.x); mover(w, e, Math.cos(a) * tp.vel * 3.2 * dt, Math.sin(a) * tp.vel * 3.2 * dt, tp.r, true); e.face = a; return; } if (dd > tp.alcance + 1.2 && dd < 9 && k.hp > 0 && (e.dashCd = (e.dashCd || 0) - dt) <= 0) { e.dashT = 0.45; e.dashCd = 4 + g.rnd() * 2; return; } }
  const aggro = e.furia > 0 ? tp.aggro * 2.5 : tp.aggro;
  let al = k.hp > 0 && Math.hypot(k.x - e.x, k.y - e.y) <= aggro ? { x: k.x, y: k.y, s: null, d: Math.hypot(k.x - e.x, k.y - e.y) } : null;
  for (const s of g.soldados) { const sd = Math.hypot(s.x - e.x, s.y - e.y); if (s.hp > 0 && sd <= aggro && (!al || sd < al.d - 0.5)) al = { x: s.x, y: s.y, s, d: sd }; }
  for (const a of g.aldeoes) { const sd = Math.hypot(a.x - e.x, a.y - e.y); if (a.hp > 0 && sd <= aggro && (!al || sd + 1.5 < al.d)) al = { x: a.x, y: a.y, s: a, d: sd }; }
  if (e.ancora && !(e.furia > 0) && Math.hypot(e.x - e.ancora.x, e.y - e.ancora.y) > (tp.chefeIlha || tp.senhor ? 40 : 14)) al = null;   // guarnição não persegue longe do posto
  const dx = (al ? al.x : k.x) - e.x, dy = (al ? al.y : k.y) - e.y, d = Math.hypot(dx, dy) || 0.001;
  if (e.cd > 0) e.cd -= dt;
  if (e.wind > 0) {
    e.wind -= dt;
    if (e.wind <= 0) { // golpe
      const dmg = tp.dano * (e.dm || 1);
      if (e.alvoB && g.constr.includes(e.alvoB)) { R.danificar(g, e.alvoB, dmg * 1.2 * (tp.cerco || 1)); if (tp.rouba) roubar(g, e, e.alvoB); }
      else if (e.alvoS && e.alvoS.hp > 0) { if (Math.hypot(e.alvoS.x - e.x, e.alvoS.y - e.y) <= tp.alcance + 0.45) (e.alvoS.civil ? P.ferirAldeao : S.ferirSoldado)(g, e.alvoS, dmg, e); }
      else if (Math.hypot(k.x - e.x, k.y - e.y) <= tp.alcance + 0.45) ferirRei(g, dmg, e);
      e.cd = tp.cd; e.alvoB = null; e.alvoS = null;
    }
    return;
  }
  const reiPerto = !!al;
  if (reiPerto) {
    e.face = Math.atan2(dy, dx);
    if (d > tp.alcance) {
      const sp = tp.vel * speedAt(w, e.x, e.y);
      let sx = dx / d * sp, sy = dy / d * sp;
      for (const o of g.ents) {
        if (o === e) continue;
        const ox = e.x - o.x, oy = e.y - o.y, od = Math.hypot(ox, oy);
        if (od < 0.7 && od > 0.001) { sx += ox / od * 1.5; sy += oy / od * 1.5; }
      }
      const andou = mover(w, e, sx * dt, sy * dt, tp.r, true);
      if (andou < sp * dt * 0.25 && e.cd <= 0) { // preso em parede: bate nela
        const b = R.construcaoEm(g, Math.floor(e.x + Math.cos(e.face) * 0.8), Math.floor(e.y + Math.sin(e.face) * 0.8));
        if (b) { e.alvoB = b; e.wind = tp.wind; }
      }
    } else if (e.cd <= 0) { e.wind = tp.wind; e.alvoS = al.s; }
    return;
  }
  if (e.ancora) { // guarnição de posto: volta ao seu lugar
    const da = Math.hypot(e.x - e.ancora.x, e.y - e.ancora.y);
    if (da > 2.2) { const ang = Math.atan2(e.ancora.y - e.y, e.ancora.x - e.x); e.face = ang; mover(w, e, Math.cos(ang) * tp.vel * 0.7 * dt, Math.sin(ang) * tp.vel * 0.7 * dt, tp.r, true); }
    return;
  }
  if (e.raid) { // invasores vão atrás das construções
    const a = alvoConstrucao(g, e);
    if (!a) return;
    e.face = Math.atan2(a.cy - e.y, a.cx - e.x);
    const c = R.CATALOGO[a.b.tipo];
    if (a.d > tp.alcance - 0.2) {
      const sp = tp.vel * speedAt(w, e.x, e.y);
      const andou = mover(w, e, Math.cos(e.face) * sp * dt, Math.sin(e.face) * sp * dt, tp.r, true);
      if (andou < sp * dt * 0.25 && e.cd <= 0) {
        const b = R.construcaoEm(g, Math.floor(e.x + Math.cos(e.face) * 0.8), Math.floor(e.y + Math.sin(e.face) * 0.8)) || a.b;
        e.alvoB = b; e.wind = tp.wind;
      }
    } else if (e.cd <= 0) { e.alvoB = a.b; e.wind = tp.wind; }
    return;
  }
}

// ---- o Barão manda tropas de verdade: elas chegam por terra, de um ponto onde o caminho é livre ----
function pontoDeChegada(g, alvoX, alvoY) {
  const f = R.forte(g); const cx = f.x + 1.5, cy = f.y + 1.5;
  const fv = REGIOES.find((r) => r.id === 'feudo_valmont'); const base = Math.atan2((alvoY ?? fv.y) - cy, (alvoX ?? fv.x) - cx);
  const offs = [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.1, -1.1, 1.5, -1.5, 2, -2];
  for (const dist of [44, 36, 28]) for (const o of offs) {
    const a = base + o, x = cx + Math.cos(a) * dist, y = cy + Math.sin(a) * dist;
    if (!walkable(g.world, x, y, true)) continue;
    let ok = true;
    for (let t = 0; t <= 0.86; t += 0.02) if (!walkable(g.world, x + (cx - x) * t, y + (cy - y) * t, true)) { ok = false; break; }
    if (ok) return { x, y, ang: a };
  }
  return null;
}
const dirNome = (dx, dy) => { const a = Math.atan2(dy, dx) * 180 / Math.PI; const n = ['leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste', 'norte', 'nordeste']; return n[Math.round(((a + 360) % 360) / 45) % 8]; };

export function enviarTropa(g, comp, obj, dia) {
  if (obj === 'saque' && !g.barao.cartasUsadas?.length) B.carta(g, 'primeiro_saque', dia, true); else if (obj === 'cerco') B.carta(g, 'cerco', dia);
  const f = R.forte(g); const pt = pontoDeChegada(g); if (!pt) return false;
  const id = B.novaPartida(g, comp, obj, dia);
  const lista = []; for (const [t, n] of Object.entries(comp)) for (let j = 0; j < n; j++) lista.push(t);
  lista.forEach((t, i) => { const [x, y] = achaChao(g.world, pt.x + (i % 4) * 1.2, pt.y + Math.floor(i / 4) * 1.2); novoInimigo(g, t, x, y, { raid: true, obj, partida: id, origem: { x: pt.x, y: pt.y } }); });
  g.raids++;
  const dir = dirNome(pt.x - (f.x + 1.5), pt.y - (f.y + 1.5)), n = lista.length;
  if (obj === 'saque') { const t = `Batedores: ${n} homens do Barão vêm do ${dir}, atrás de comida e ferro. Protejam o armazém!`; msg(g, t); B.noticiaBarao(g, dia, `Saqueadores (${n}) vindos do ${dir}.`); }
  else if (obj === 'cerco') { const t = `ALERTA: o exército do Barão marcha contra o forte! ${n} homens vindos do ${dir}.`; msg(g, t); B.noticiaBarao(g, dia, `CERCO: ${n} homens vindos do ${dir}.`); }
  return true;
}

function tomouPosto(g, p) {
  const r = Object.keys(p.renda)[0], cap = R.capacidade(g);
  g.estoque.ouro = Math.min(cap, g.estoque.ouro + 40); g.estoque[r] = Math.min(cap, g.estoque[r] + 25);
  ganhaXp(g, 60); g.barao.agressao++; B.carta(g, 'jogador_forte', dayOf(g));
  msg(g, `Você tomou ${p.nome}! O Barão perde a renda dele. Saque: 40 ouro e 25 de ${R.NOMES_REC[r].toLowerCase()}.`);
  B.noticiaBarao(g, dayOf(g), `Você tomou ${p.nome}.`);
}

// Invasão simples (usada nos testes de estresse).
export function invasao(g, n, tipos = ['bandido'], grande = false) {
  const f = R.forte(g); if (!f) return;
  const ang = g.rnd() * 6.283;                              // vêm de qualquer direção (todo mundo quer você)
  const cx = f.x + 1.5 + Math.cos(ang) * 26, cy = f.y + 1.5 + Math.sin(ang) * 26;
  for (let i = 0; i < n; i++) {
    const [x, y] = achaChao(g.world, cx + (i % 3) * 1.2, cy + Math.floor(i / 3) * 1.2);
    novoInimigo(g, tipos[i % tipos.length], x, y, { raid: true, escala: escalaDia(g) });
  }
  g.raids++;
  if (grande) { const [x, y] = achaChao(g.world, cx - 1.5, cy - 1.5); novoInimigo(g, 'capitao', x, y, { raid: true, escala: escalaDia(g) }); msg(g, `GRANDE CERCO! ${n} invasores e um Capitão marcham para o refúgio. Reforce muralhas e torres!`); g.tremor = 0.5; som(g, 'alerta'); return; }
  msg(g, `Invasores se aproximam do refúgio (${n})! Prepare a defesa.`);
}
// reino rival manda tropa de verdade: chega por terra, vinda da direção da capital dele
export function enviarReino(g, r, comp, dia) {
  const pt = pontoDeChegada(g, r.x, r.y); if (!pt) return false;
  const f = R.forte(g); const lista = []; for (const [t, n] of Object.entries(comp)) for (let j = 0; j < n; j++) lista.push(t);
  const obj = comp.brutamontes ? 'cerco' : 'saque'; const esc = escalaDia(g);
  lista.forEach((t, i) => { const [x, y] = achaChao(g.world, pt.x + (i % 4) * 1.2, pt.y + Math.floor(i / 4) * 1.2); novoInimigo(g, t, x, y, { raid: true, obj, reino: r.id, origem: { x: pt.x, y: pt.y }, escala: esc }); });
  g.raids++;
  const dir = dirNome(pt.x - (f.x + 1.5), pt.y - (f.y + 1.5));
  msg(g, `ALERTA: ${lista.length} guerreiros do ${r.nome} vêm do ${dir}${obj === 'cerco' ? ' com brutamontes para derrubar muros' : ''}!`);
  return true;
}
function premioReino(g, r) {
  g.estoque.ouro = Math.min(R.capacidade(g), g.estoque.ouro + 150); ganhaXp(g, 300);
}
// bichos e bandidos selvagens: o mundo é perigoso, em todo lugar, e piora com os dias e com a distância de casa
function faunaSelvagem(g, dt) {
  if (g.semBarao) return;
  g.faunaT -= dt; if (g.faunaT > 0) return; g.faunaT = 4;
  const k = g.king, f = R.forte(g); const selv = g.ents.filter((e) => e.selv);
  for (const e of selv) if (Math.hypot(e.x - k.x, e.y - k.y) > 75) { e.hp = 0; e.sumiu = true; }
  const emCasa = R.dentroDoRefugio(g, k.x, k.y); const dia = dayOf(g);
  const cap = emCasa ? 0 : Math.min(9, 3 + Math.floor(nivelZona(g, k.x, k.y) / 4));
  if (selv.filter((e) => e.hp > 0).length >= cap) return;
  for (let tentativa = 0; tentativa < 6; tentativa++) {
    const a = g.rnd() * 6.283, d = 24 + g.rnd() * 14; const x = k.x + Math.cos(a) * d, y = k.y + Math.sin(a) * d;
    if (!walkable(g.world, x, y) || (f && Math.hypot(x - f.x, y - f.y) < R.raioRefugio(g) + 6)) continue;
    const reg = regionAt(g.world, x, y).id; const gelo = reg === 'tundra_gelada' || reg === 'montanhas_nevadas';
    const r = g.rnd(); const REG = { pantano_cinza: 'cultista', charneca_sombria: 'cultista', salinas: 'nomade', tundra_gelada: 'cacador', montanhas_nevadas: 'cacador', colinas_ferro: 'minerador' }; const tipo = r < 0.3 ? 'lobo' : (REG[reg] && r < 0.8 ? REG[reg] : (dia >= 14 && r > 0.85 ? 'soldado' : 'bandido'));
    const n = tipo === 'lobo' ? 2 + Math.floor(g.rnd() * 2) : 1 + Math.floor(g.rnd() * 2);
    const nvz = nivelZona(g, x, y); for (let i = 0; i < n; i++) novoInimigo(g, tipo, x + i * 0.8, y, { selv: true, nivel: nvz });
    break;
  }
}

function coletar(g, dt) {
  const k = g.king;
  const tx = Math.floor(k.x + Math.cos(k.face) * 1.1), ty = Math.floor(k.y + Math.sin(k.face) * 1.1);
  const b = R.construcaoEm(g, tx, ty);
  k.coletando = false;
  if (b && b.hp < b.hpMax) { // reparar
    k.coletando = true; k.coleta += dt;
    if (k.coleta >= 0.5) { k.coleta = 0; if (g.estoque.madeira >= 1) { g.estoque.madeira -= 1; b.hp = Math.min(b.hpMax, b.hp + 25); fx(g, tx + 0.5, ty, '+25', '#8fe08f'); } else msg(g, 'Falta madeira no estoque para consertar.'); }
    return;
  }
  const t = tileAt(g.world, tx, ty);
  let rec = null, tempo = 0.7;
  const fe = g.ferram || { machado: 1, picareta: 1 };
  if (t === T.FOREST) { rec = 'madeira'; tempo = [1.7, 0.75, 0.45][fe.machado] || 0.45; }
  else if (t === T.HILL) { rec = 'pedra'; tempo = [2.4, 1.0, 0.6][fe.picareta] || 0.6; }
  else if (t === T.MOUNTAIN) { if (!fe.picareta) { if (!g.avisoPic || g.t - g.avisoPic > 10) { g.avisoPic = g.t; msg(g, 'Precisa de uma picareta para minerar a montanha. Faça uma em ☰ → Ajudantes e ferramentas.'); } k.coleta = 0; return; } rec = Math.random() < 0.25 ? 'ferro' : 'pedra'; tempo = [0, 1.5, 0.9][fe.picareta] || 0.9; }
  if (!rec) { k.coleta = 0; return; }
  k.coletando = true; k.coleta += dt;
  if (k.coleta >= tempo) {
    k.coleta = 0;
    if (R.cargaTotal(g) >= R.cargaMax(g)) { fx(g, k.x, k.y - 1, 'Carga cheia', '#ffb04a'); msg(g, 'Carga cheia. Volte ao refúgio para guardar.'); return; }
    g.carga[rec]++; fx(g, tx + 0.5, ty, '+1 ' + R.NOMES_REC[rec].toLowerCase(), '#e8d9a0');
  }
}

export function dormir(g) {
  const k = g.king, h = hourOf(g);
  if (!R.dentroDoRefugio(g, k.x, k.y)) return 'Só dá para dormir dentro do refúgio.';
  if (!(h >= 18 || h < 5)) return 'Ainda não é noite. Só dá para dormir a partir das 18h.';
  const f = R.forte(g);
  for (const e of g.ents) if (Math.hypot(e.x - (f.x + 1.5), e.y - (f.y + 1.5)) < 18) return 'Há inimigos por perto. Não dá para dormir.';
  g.dormindo = true; return null;
}

// input: { mx, my (-1..1), atacar, esquivar, coletar }
export function step(g, input, dt) {
  if (g.fimDeJogo) return;
  g.t += dt;
  const k = g.king;
  g.morreu = false;

  if (g.dormindo) {
    k.hp = Math.min(k.hpMax, k.hp + k.hpMax * 0.012 * dt); k.stam = k.stamMax;
    const f = R.forte(g); let perigo = false;
    for (const e of g.ents) if (f && Math.hypot(e.x - (f.x + 1.5), e.y - (f.y + 1.5)) < 16) perigo = true;
    const h = hourOf(g);
    if (perigo) { g.dormindo = false; msg(g, 'Algo se aproxima do refúgio. Você acordou!'); }
    else if (h >= 6 && h < 12) { g.dormindo = false; k.hp = k.hpMax; msg(g, 'Você acordou descansado. Vida recuperada.'); }
  }

  k.atkT = Math.max(0, k.atkT - dt);
  k.dodgeT = Math.max(0, k.dodgeT - dt);
  k.dodgeCd = Math.max(0, k.dodgeCd - dt);
  k.hurtT = Math.max(0, k.hurtT - dt);
  k.regenT = Math.max(0, k.regenT - dt);
  if (k.kbT > 0) k.kbT -= dt;

  let mx = input.mx || 0, my = input.my || 0;
  if (g.dormindo) { mx = my = 0; }
  const len = Math.hypot(mx, my);
  if (len > 1) { mx /= len; my /= len; }
  if (len > 0.05 && k.atkT <= 0.12) k.face = Math.atan2(my, mx);

  if (input.esquivar && k.dodgeCd <= 0 && k.stam >= 16 && !(k.kbT > 0)) {
    som(g, 'esquiva'); k.dodgeT = 0.3; k.dodgeCd = 0.4; k.stam -= 16; k.regenT = 0.6;
    k.vx = Math.cos(k.face) * 15; k.vy = Math.sin(k.face) * 15;
  }
  if (input.atacar && k.atkT <= 0 && k.dodgeT <= 0 && k.stam >= 10) {
    som(g, 'golpe'); k.atkT = (g.combo && g.combo.n >= 5) ? 0.25 : 0.32; k.atkHit = false; k.stam -= 10; k.regenT = 0.7; k.coleta = 0;
    let alvo = null, md = 2.6;
    for (const e of g.ents) { const d = Math.hypot(e.x - k.x, e.y - k.y); if (d < md) { md = d; alvo = e; } }
    if (alvo) k.face = Math.atan2(alvo.y - k.y, alvo.x - k.x);
  }
  if (input.montar) { const er = Vi.alternaCavalo(g, msg); if (er) msg(g, er); }
  if (input.feitico) { const er = M.lancar(g, input.feitico, { fx, msg }); if (er) msg(g, er); }
  if (k.atkT > 0 && !k.atkHit && k.atkT <= (g.combo && g.combo.n >= 5 ? 0.12 : 0.16)) { k.atkHit = true; golpeDoRei(g); }

  const coletando = input.coletar && k.atkT <= 0 && k.dodgeT <= 0 && k.hp > 0 && !g.dormindo;
  if (coletando) { if (M.colher(g, dt, { fx, msg })) k.coletando = true; else coletar(g, dt); } else { k.coletando = false; k.coleta = 0; }

  if (k.hp > 0) {
    if (k.kbT > 0 || k.dodgeT > 0) mover(g.world, k, k.vx * dt, k.vy * dt, 0.32);
    else { const sp = 4.7 * (1 + Lt.bonus(g).vel / 100) * Vi.velCavalo(g) * speedAt(g.world, k.x, k.y) * (k.atkT > 0 ? 0.45 : 1) * (coletando && k.coletando ? 0.2 : 1); mover(g.world, k, mx * sp * dt, my * sp * dt, 0.32); }
  }
  if (k.regenT <= 0) k.stam = Math.min(k.stamMax, k.stam + 22 * M.fatorFolego(g) * dt);

  // refúgio: guardar carga e curar perto da fogueira
  if (R.dentroDoRefugio(g, k.x, k.y)) {
    const guardou = R.guardarCarga(g);
    if (guardou > 0) { fx(g, k.x, k.y - 1, `guardou ${guardou}`, '#9fd0ff'); }
    for (const b of g.constr) if (b.tipo === 'fogueira' && Math.hypot(b.x + 0.5 - k.x, b.y + 0.5 - k.y) < 3 && k.hp < k.hpMax) k.hp = Math.min(k.hpMax, k.hp + 1.5 * dt);
  }

  // economia: relatório do dia às 06:00
  if (g.diaEco < dayOf(g) && hourOf(g) >= 6) {
    g.diaEco = dayOf(g);
    Gu.tickDia(g, { msg });
    if (g.diaEco % 9 === 0) B.carta(g, 'ameaca', g.diaEco);
    else if (g.diaEco % 14 === 0) B.carta(g, 'oferta_paz', g.diaEco);
    { const ev = Ev.sortear(g, { dia: g.diaEco, estacao: seasonOf(g) }, g.rnd); if (ev) msg(g, 'Algo aconteceu no reino: ' + ev.titulo); }
    const limpou = M.tickDia(g, R.dentroDoRefugio(g, k.x, k.y)); if (limpou > 0) msg(g, 'A corrupção em você diminuiu.');
    const est = ESTACOES.indexOf(seasonOf(g));
    const L = E.tickDia(g, g.diaEco, est < 0 ? 0 : est);
    V.tickDia(g, L);
    if (g.soldados.length) {                                           // soldo: soldado sem pagamento deserta
      const soldo = g.soldados.length; const paga = Math.min(soldo, g.estoque.ouro); g.estoque.ouro -= paga; L.push(`-${paga} ouro de soldo`);
      let fugiu = 0; for (let i = soldo - paga; i > 0; i--) if (g.rnd() < 0.4 && g.soldados.length) { g.soldados.pop(); fugiu++; }
      if (soldo > paga) msg(g, `Faltou ouro para o soldo!${fugiu ? ` ${fugiu} soldado(s) desertaram.` : ' Os soldados estão descontentes.'}`);
    }
    if (!g.semBarao) Re.tickDia(g, g.diaEco, { enviar: enviarReino });
    msg(g, `Dia ${g.diaEco}: ${L.slice(0, 2).join(' · ')}`);
    if (!g.semBarao) B.tickBarao(g, g.diaEco, g.rnd, { enviar: enviarTropa, aviso: msg });
  }

  // depois da vitória: a Névoa abre e os Arautos do continente vêm testar o reino (a cada 6 dias, ao entardecer)
  if ((g.vitoria || g.vitoriaVista) && !g.semBarao && dayOf(g) >= (g.proxArauto ?? 0) && hourOf(g) >= 18 && hourOf(g) < 20) {
    g.proxArauto = dayOf(g) + 6; g.araN = (g.araN || 0) + 1; const f = R.forte(g);
    if (f) { const ang = g.rnd() * 6.283; const [x, y] = achaChao(g.world, f.x + 1.5 + Math.cos(ang) * 24, f.y + 1.5 + Math.sin(ang) * 24);
      novoInimigo(g, 'arauto', x, y, { raid: true, escala: escalaDia(g) * (1 + 0.25 * g.araN) });
      for (let i = 0; i < 2 + g.araN; i++) { const [a, b] = achaChao(g.world, x + i, y + 1); novoInimigo(g, 'soldado', a, b, { raid: true, escala: escalaDia(g) }); }
      msg(g, `A NÉVOA SE ABRE! O Arauto nº ${g.araN} vem do continente com sua guarda. Cada Arauto é mais forte que o anterior.`); g.tremor = 0.6; som(g, 'alerta'); }
  }
  // invasão de teste: a cada dia, à noite
  if (dayOf(g) >= g.proxRaid && hourOf(g) >= 21 && hourOf(g) < 23) {
    const dia = dayOf(g); g.proxRaid = dia + Math.max(1, 3 - Math.floor(dia / 20));
    const tipos = ['bandido', 'bandido', 'lobo']; if (dia >= 16) tipos.push('soldado'); if (dia >= 30) tipos.push('brutamontes');
    g.cercoN = (g.cercoN || 0) + 1; const grande = !g.semBarao && g.cercoN % 5 === 0 && dia >= 10; if (grande && dia >= 12) tipos.push('brutamontes');
    invasao(g, grande ? Math.min(22, Math.ceil((1 + Math.floor(dia / 4)) * 1.8)) : Math.min(14, 1 + Math.floor(dia / 4)), tipos, grande);
  }

  { const vivos = g.ents.filter((e) => e.raid && e.hp > 0).length;   // defender a base com sucesso levanta o moral
    if (g.raidViva > 0 && vivos === 0) { g.moral = Math.min(100, g.moral + 5); msg(g, 'O povo comemora: a invasão foi repelida! (+5 de moral)'); }
    g.raidViva = vivos; }
  for (const e of g.ents) passoInimigo(g, e, dt);
  S.passoSoldados(g, dt, TIPOS); P.passoPovo(g, dt, noite(g));
  B.passoPartidas(g, dt, { aviso: msg, dia: dayOf });
  B.passoPostos(g, dt, { spawn: novoInimigo, tomou: tomouPosto });
  Gu.passoPorto(g, dt, { spawn: novoInimigo, msg, fala: B.falaBatalha, podeBarao: (gg) => !gg.camp || Ca.ato(gg) >= 3 && (Ca.passoFeito(gg, 'postos') || !Ca.atual(gg)) });
  Ca.passo(g, dt, CAH); arautoFinal(g); Ch.passoPerigos(g, dt, HKV); Ms.passo(g, dt, HMS); castelo(g); if (!g.semBarao) Su.passo(g, dt, HSU); falasHerois(g, dt); explorar(g, dt); Pt.passo(g, dt, HPT); Be.passo(g, dayOf(g), HSU);
  Mi.passo(g, dt, HK); chefesIlha(g, dt); faunaSelvagem(g, dt); Vi.passoVida(g, dt, HKV); Cq.checa(g, HKV); An.passoAnimais(g, dt); Es.passoEscudeiro(g, dt, HKV); if (!g.semBarao) { Vi.passoEventos(g, dt, HKV); Vi.passoSocorro(g, HKV); }
  Re.passoReinos(g, dt, { spawn: novoInimigo, msg, dia: dayOf, escala: escalaDia });
  V.passo(g, dt, { spawn: novoInimigo, msg, dia: dayOf, escala: escalaDia, xp: ganhaXp });
  M.passoMagia(g, dt, { dano: (gg, e, d) => danoNoInimigo(gg, e, d, true) });
  R.passoTorres(g, dt, (e, d) => danoNoInimigo(g, e, d, false));
  g.ents = g.ents.filter((e) => e.hp > 0);
  for (const f of g.fx) f.t += dt;
  if (g.fx.length) g.fx = g.fx.filter((f) => f.t < 0.9);
  if (g.fimDeJogo && !g.cartaFim) { g.cartaFim = true; B.carta(g, 'vitoria_barao', dayOf(g), true); msg(g, 'O forte caiu. O reino acabou.'); }
}

export function toSave(g) {
  return { fim: !!g.fimDeJogo, v: 5, seed: g.seed, camp: Ca.serialize(g), masm: Ms.serialize(g), sur: Su.serialize(g), explor: packExplor(g), pet: Pt.serialize(g), best: Be.serialize(g), castelo: g.castelo || 1, t: g.t, king: g.king, ents: g.ents.filter((e) => !e.cap && !e.vila && !e.masm), reinos: Re.serialize(g), vida: Vi.serialize(g), cercoN: g.cercoN || 0, proxArauto: g.proxArauto, araN: g.araN || 0, festaDia: g.festaDia, cavalo: g.cavalo || null, loot: Lt.serialize(g), pedidos: Pe.serialize(g), ferram: g.ferram, animais: An.serialize(g), escudeiro: Es.serialize(g), conq: Cq.serialize(g), abates: g.abates || 0, salvos: g.salvos || 0, vilas: V.serialize(g), nextId: g.nextId, mortes: g.mortes, proxRaid: g.proxRaid, raids: g.raids, refugio: R.serialize(g), economia: E.serialize(g), exercito: S.serialize(g), barao: B.serialize(g), magia: M.serialize(g), guerra: Gu.serialize(g), eventos: Ev.serialize(g), mi: Mi.serialize(g) };
}
export function fromSave(s) {
  if (!s || s.v < 5) throw new Error('save de versão antiga');   // v4 (save v5): mundo novo e maior, save velho não serve
  const g = newGame(s.seed); Ca.restaurar(g, s.camp); Ms.restaurar(g, s.masm); Su.restaurar(g, s.sur); unpackExplor(g, s.explor); Pt.restaurar(g, s.pet); Be.restaurar(g, s.best); g.castelo = s.castelo || 1;
  g.t = s.t; Object.assign(g.king, s.king); g.fimDeJogo = !!s.fim;
  if (!walkable(g.world, g.king.x, g.king.y)) { const f = R.forte(g); [g.king.x, g.king.y] = achaChao(g.world, f.x + 1.5, f.y + 4); }
  if (Array.isArray(s.ents)) g.ents = s.ents;
  g.nextId = s.nextId || g.nextId; g.mortes = s.mortes || 0; g.proxRaid = s.proxRaid ?? Infinity; g.raids = s.raids || 0;
  R.restaurar(g, s.refugio);
  E.restaurar(g, s.economia);
  S.restaurar(g, s.exercito);
  B.restaurar(g, s.barao);
  M.restaurar(g, s.magia);
  Gu.restaurar(g, s.guerra);
  Ev.restaurar(g, s.eventos); Mi.restaurar(g, s.mi); Re.restaurar(g, s.reinos); Vi.restaurar(g, s.vida); if (s.cavalo) g.cavalo = s.cavalo; Cq.restaurar(g, s.conq); g.cercoN = s.cercoN || 0; g.proxArauto = s.proxArauto; g.araN = s.araN || 0; g.festaDia = s.festaDia; Lt.restaurar(g, s.loot); Pe.restaurar(g, s.pedidos); g.ferram = s.ferram || { machado: 1, picareta: 1 }; An.restaurar(g, s.animais); Es.restaurar(g, s.escudeiro, g.king.x - 1.5, g.king.y + 1); g.abates = s.abates || 0; g.salvos = s.salvos || 0;
  if (!s.vida && !g.soldados.length) { const f0 = R.forte(g); S.darSoldado(g, 'milicia', f0.x + 1.8, f0.y + 4.4); S.darSoldado(g, 'milicia', f0.x + 3.4, f0.y + 4.4); msg(g, 'Dois milicianos leais se juntaram a você.'); } V.restaurar(g, s.vilas);
  return g;
}

S.configurar({ mover, danoInimigo: danoNoInimigo, fx, msg }); P.configurar({ fx, msg });
