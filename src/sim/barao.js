// O Barão Gaerik de Valmont: economia própria, planejador por utilidade e tropas físicas.
// Regras: ele NÃO trapaceia. Gasta o que tem, perde o que perde, só vê o que espionou.
import * as R from './refugio.js';
import * as Mi from './missoes.js';
import { walkable, esc } from './world.js';

export const CUSTO_TROPA = {
  saqueador: { ouro: 8, comida: 3 },
  soldado: { ouro: 14, comida: 5, ferro: 1 },
  brutamontes: { ouro: 34, comida: 10, ferro: 4 },
  espiao: { ouro: 18, comida: 2 },
};
export const PODER = { saqueador: 1, soldado: 2.2, brutamontes: 5, espiao: 0.3 };
export const NOME_TROPA = { saqueador: 'saqueadores', soldado: 'soldados', brutamontes: 'brutamontes', espiao: 'espiões' };
const CAP = 400;

export const POSTOS_DEF = [
  { id: 'estrada', nome: 'Posto da Estrada', x: 161, y: 214, renda: { ouro: 6 }, max: 3, desc: 'Cobra pedágio da estrada. Rende ouro ao Barão.' },
  { id: 'mina', nome: 'Mina Cativa', x: 116, y: 98, renda: { ferro: 3 }, max: 4, desc: 'Mineiros forçados cavam ferro para as armas dele.' },
  { id: 'celeiro', nome: 'Celeiro de Valmont', x: 219, y: 166, renda: { comida: 10 }, max: 3, desc: 'Alimenta o exército do Barão.' },
  { id: 'pantano', nome: 'Torre do Pântano', x: 256, y: 224, renda: { ouro: 5 }, max: 4, desc: 'Controla o comércio do sul da ilha.' },
].map((p) => ({ ...p, x: esc(p.x), y: esc(p.y) }));

export const DIAS_CARENCIA = 8;             // nenhum ataque antes do dia 8
const rr = (rnd, a, b) => a + rnd() * (b - a);

export function iniciarBarao(g) {
  g.barao = {
    ouro: 70, comida: 60, ferro: 8, rendaBonus: 0, fortNivel: 1,
    tropas: { saqueador: 3, soldado: 1, brutamontes: 0, espiao: 0 },
    postos: POSTOS_DEF.map((p) => ({ id: p.id, nome: p.nome, x: p.x, y: p.y, renda: p.renda, max: p.max, guarda: p.max - 1, tomado: false, vivos: 0, ativo: false, desc: p.desc })),
    conhecimento: { dia: -99, poder: 0, torres: 0, soldados: 0, muros: 0, rei: 1 },
    ultimoRaid: 0, perdasRecentes: 0, retiradaAte: 0, partidas: [], noticias: [], raidsEnviados: 0, espioesPegos: 0, agressao: 1, ultimaAcao: '',
    nextPartida: 1,
  };
  g.inteligencia = { dia: -99, tropas: null };
}

export const poderTropas = (b) => Object.entries(b.tropas).reduce((s, [t, n]) => s + PODER[t] * n, 0);
export const totalTropas = (b) => Object.values(b.tropas).reduce((s, n) => s + n, 0);
export const postosVivos = (b) => b.postos.filter((p) => !p.tomado);
export function renda(b) {
  const r = { ouro: 10 + b.rendaBonus, comida: 10, ferro: 1 };
  for (const p of postosVivos(b)) for (const [k, v] of Object.entries(p.renda)) r[k] += v;
  return r;
}
const noticia = (g, dia, txt) => { g.barao.noticias.unshift({ dia, txt }); if (g.barao.noticias.length > 25) g.barao.noticias.pop(); };
export { noticia as noticiaBarao };

// ---- o que ele sabe sobre o jogador (só o que espionou) ----
export function medeJogador(g) {
  let torres = 0, muros = 0;
  for (const b of g.constr) { if (b.tipo === 'torre') torres++; if (b.tipo === 'muralha' || b.tipo === 'palicada' || b.tipo === 'portao') muros++; }
  const sold = g.soldados.reduce((s, x) => s + (x.tipo === 'cavaleiro' ? 3 : x.tipo === 'milicia' ? 1.3 : 2) * (1 + 0.15 * (x.nivel - 1)), 0);
  return { torres, muros, soldados: sold, rei: g.king.nivel, equip: g.equip ? g.equip.arma + g.equip.armadura : 0 };
}
export const poderDefesa = (m) => 5 + m.torres * 4.5 + m.soldados * 1.5 + m.muros * 0.12 + m.rei * 1.8 + m.equip * 1.2;
function defesaEstimada(g, dia) {
  const c = g.barao.conhecimento, idade = dia - c.dia;
  if (idade > 14) return 8 + dia * 0.55;                        // sem informação: supõe que você cresceu
  return poderDefesa({ torres: c.torres, muros: c.muros, soldados: c.soldados, rei: c.rei, equip: 0 }) * (1 + idade * 0.03);
}

function podePagar(b, c) { return Object.entries(c).every(([k, v]) => b[k] >= v); }
function paga(b, c) { for (const [k, v] of Object.entries(c)) b[k] -= v; }
function treina(b, tipo, n = 1) { let k = 0; while (k < n && podePagar(b, CUSTO_TROPA[tipo])) { paga(b, CUSTO_TROPA[tipo]); b.tropas[tipo]++; k++; } return k; }

// ---- o dia do Barão ----
export function tickBarao(g, dia, rnd = Math.random, hooks = {}) {
  const b = g.barao; const log = [];
  // economia
  const rd = renda(b);
  b.ouro = Math.min(CAP, b.ouro + rd.ouro); b.comida = Math.min(CAP, b.comida + rd.comida); b.ferro = Math.min(CAP, b.ferro + rd.ferro);
  const bocas = totalTropas(b) + postosVivos(b).reduce((s, p) => s + p.guarda, 0);
  b.comida -= bocas * 0.45;
  if (b.comida < 0) { b.comida = 0; const t = ['saqueador', 'soldado', 'brutamontes'].find((x) => b.tropas[x] > 0); if (t && rnd() < 0.5) { b.tropas[t]--; log.push('desertor'); } }
  // guarnições se reabastecem (custam ouro)
  for (const p of postosVivos(b)) if (p.guarda < p.max && !p.ativo && b.ouro >= 10) { p.guarda++; b.ouro -= 10; }
  b.perdasRecentes = Math.max(0, b.perdasRecentes - 0.4);

  // um espião treinado volta com informações (e às vezes é pego)
  if (b.tropas.espiao > 0 && dia - b.conhecimento.dia > 7) {
    espionou(g, dia); log.push('espionou');
    if (rnd() < 0.3) { b.tropas.espiao--; b.espioesPegos++; g.inteligencia.dia = dia; g.inteligencia.tropas = { ...b.tropas }; hooks.aviso && hooks.aviso(g, 'Você capturou um espião do Barão! Agora sabe a força dele.'); noticia(g, dia, 'Um espião do Barão foi capturado.'); }
  }
  const defEst = defesaEstimada(g, dia);
  const meu = poderTropas(b);
  const fase = dia < 12 ? 1 : dia < 30 ? 2 : dia < 55 ? 3 : 4;
  const perdeuPosto = b.postos.filter((p) => p.tomado).length;
  const m = medeJogador(g);                       // usado só para decidir composição quando ele tem informação
  const conhece = dia - b.conhecimento.dia <= 10;
  const k = b.conhecimento;

  const opcoes = [];
  // espionar
  if (b.ouro >= CUSTO_TROPA.espiao.ouro + 8 && b.tropas.espiao < 2) opcoes.push({ a: 'espionar', s: (dia - b.conhecimento.dia > 7 ? 0.75 : 0.25) * (dia >= 3 ? 1 : 0.3) + rnd() * 0.1 });
  // crescer economia
  const custoEco = 45 + 35 * b.rendaBonus;
  if (b.ouro >= custoEco + 10 && b.rendaBonus < 14) opcoes.push({ a: 'crescer', s: 0.55 + (fase <= 2 ? 0.15 : 0) + rnd() * 0.1 - (perdeuPosto ? 0.1 : 0) });
  // treinar
  // fortificar
  const custoFort = { ouro: 50 * b.fortNivel, ferro: 4 * b.fortNivel };
  if (b.fortNivel < 6 && podePagar(b, custoFort)) opcoes.push({ a: 'fortificar', s: 0.25 + perdeuPosto * 0.3 + (b.perdasRecentes > 3 ? 0.3 : 0) + (fase >= 3 ? 0.15 : 0) + rnd() * 0.1 });
  // assediar (ataques pequenos, de saque)
  const leves = b.tropas.saqueador + b.tropas.soldado;
  if (dia >= DIAS_CARENCIA && dia >= b.retiradaAte && dia - (b.ult_saque || 0) >= Math.max(2, 7 - fase) && leves >= 2) opcoes.push({ a: 'assediar', s: 0.8 + rnd() * 0.15 });
  // sabotar
  if (dia >= DIAS_CARENCIA + 3 && b.tropas.espiao > 0 && dia >= b.retiradaAte && dia - (b.ult_sabotagem || 0) >= 4) opcoes.push({ a: 'sabotar', s: 0.85 + rnd() * 0.1 });
  // cercar (só quando acha vantagem)
  if (dia >= 24 && dia >= b.retiradaAte && dia - (b.ult_cerco || 0) >= 6 && meu >= 18 && meu >= defEst * 1.25) opcoes.push({ a: 'cercar', s: 1.2 + rnd() * 0.1 });

  opcoes.sort((a, c) => c.s - a.s);
  opcoes.push({ a: 'treinar', s: 0 });                     // gestão do exército: acontece todo dia, fora do limite de ações
  let acoes = 0;
  for (const o of opcoes) {
    if (acoes >= 2 && o.a !== 'treinar') continue;
    if (o.a === 'espionar') { if (!podePagar(b, CUSTO_TROPA.espiao)) continue; paga(b, CUSTO_TROPA.espiao); b.tropas.espiao++; log.push('espiao-treinado'); acoes++; }
    else if (o.a === 'crescer') { if (b.ouro < custoEco) continue; b.ouro -= custoEco; b.rendaBonus += 2; log.push('economia'); acoes++; }
    else if (o.a === 'fortificar') { if (!podePagar(b, custoFort)) continue; paga(b, custoFort); b.fortNivel++; log.push('fortificou'); acoes++; }
    else if (o.a === 'treinar') {
      // composição adaptativa: muita muralha -> brutamontes; torres/soldados -> soldados e brutamontes; pouca defesa -> saqueadores
      const ref = conhece ? { torres: k.torres, muros: k.muros, soldados: k.soldados } : { torres: 1, muros: 10, soldados: 0 };
      const n = fase >= 3 ? 3 : 2;
      let treinou = 0;
      if (ref.muros > 25 || ref.torres >= 3) treinou += treina(b, 'brutamontes', 1);
      treinou += treina(b, ref.soldados > 3 || ref.torres >= 2 ? 'soldado' : 'saqueador', n);
      if (!treinou) treinou += treina(b, 'saqueador', 1);
      if (treinou) { log.push('treinou'); acoes++; }
    }
    else if (o.a === 'assediar') { if (hooks.enviar) { const n = Math.min(leves, fase >= 3 ? 6 : fase === 2 ? 4 : 3); const comp = { saqueador: Math.min(b.tropas.saqueador, n), soldado: 0 }; comp.soldado = Math.min(b.tropas.soldado, n - comp.saqueador); hooks.enviar(g, comp, 'saque', dia); log.push('assediou'); acoes++; } }
    else if (o.a === 'sabotar') { if (hooks.enviar) { hooks.enviar(g, { espiao: 1 }, 'sabotagem', dia); log.push('sabotou'); acoes++; } }
    else if (o.a === 'cercar') { if (hooks.enviar) { const comp = { brutamontes: b.tropas.brutamontes, soldado: b.tropas.soldado, saqueador: Math.floor(b.tropas.saqueador * 0.6) }; hooks.enviar(g, comp, 'cerco', dia); log.push('cercou'); acoes++; } }
  }
  b.ultimaAcao = log.join(', ');
  return log;
}

// ---- espionagem: aprende o estado do jogador ----
export function espionou(g, dia) {
  const m = medeJogador(g), c = g.barao.conhecimento;
  c.dia = dia; c.torres = m.torres; c.muros = m.muros; c.soldados = m.soldados; c.rei = m.rei;
}

// ---- partidas em campo: retirada e retorno ----
export function novaPartida(g, comp, obj, dia) {
  const b = g.barao; const id = b.nextPartida++;
  const n = Object.values(comp).reduce((s, v) => s + v, 0);
  b.partidas.push({ id, inicial: n, obj, dia, fuga: false, t: 0 });
  for (const [t, v] of Object.entries(comp)) b.tropas[t] -= v;
  b.ultimoRaid = dia; b['ult_' + obj] = dia; b.raidsEnviados++;
  return id;
}

export function passoPartidas(g, dt, hooks) {
  const b = g.barao; if (!b.partidas.length) return;
  const dia = hooks.dia(g); const f = R.forte(g); if (!f) return; const fx = f.x + 1.5, fy = f.y + 1.5;
  for (const p of b.partidas) {
    p.t += dt;
    const meus = g.ents.filter((e) => e.partida === p.id && e.hp > 0);
    // retirada coletiva: poucos sobreviventes recuam em vez de morrer
    if (!p.fuga && p.inicial >= 3 && meus.length > 0 && meus.length <= Math.ceil(p.inicial * 0.34)) {
      p.fuga = true; for (const e of meus) { e.fuga = true; e.tFuga = p.t; e.wind = 0; }
      hooks.aviso && hooks.aviso(g, 'A tropa do Barão está recuando!');
      b.retiradaAte = dia + 3; b.perdasRecentes += 2;
    }
    // quem foge (em grupo ou sozinho com butim) some longe e volta para o Barão
    for (const e of meus) {
      if (!e.fuga) continue;
      if (e.tFuga === undefined) e.tFuga = p.t;
      if (Math.hypot(e.x - fx, e.y - fy) > 46 || (e.origem && Math.hypot(e.x - e.origem.x, e.y - e.origem.y) < 3) || p.t - e.tFuga > 45) {
        e.hp = 0; e.sumiu = true; p.voltaram = (p.voltaram || 0) + 1; b.tropas[e.tipo] = (b.tropas[e.tipo] || 0) + 1;
        if (e.roubo) for (const [r, v] of Object.entries(e.roubo)) b[r] = Math.min(CAP, b[r] + v);
      }
    }
  }
  b.partidas = b.partidas.filter((p) => {
    if (p.t < 3 || g.ents.some((e) => e.partida === p.id && e.hp > 0)) return true;
    const perdas = p.inicial - (p.voltaram || 0);
    if (perdas > 0) { b.perdasRecentes += perdas * 0.5; if (perdas >= p.inicial && p.inicial >= 2) b.retiradaAte = Math.max(b.retiradaAte, dia + 3); }
    return false;
  });
}
// ---- postos: guarnição, captura ----
export function passoPostos(g, dt, hooks) {
  const b = g.barao, k = g.king;
  for (const p of b.postos) {
    if (p.tomado) continue;
    const d = Math.hypot(k.x - p.x, k.y - p.y);
    const vivos = g.ents.filter((e) => e.posto === p.id && e.hp > 0);
    p.vivos = vivos.length;
    if (!p.ativo && d < 22 && p.guarda > 0) {            // o rei chegou perto: a guarnição aparece
      p.ativo = true;
      for (let i = 0; i < p.guarda; i++) hooks.spawn(g, 'soldado', p.x + Math.cos(i * 2.1) * 2.6, p.y + Math.sin(i * 2.1) * 2.6, { posto: p.id, ancora: { x: p.x, y: p.y } });
      p.guarda = 0;
    } else if (p.ativo && d > 38) {                          // saiu de perto: guarnição volta ao posto (some da tela)
      p.ativo = false; p.guarda = vivos.length;
      for (const e of vivos) { e.hp = 0; e.sumiu = true; }
    }
    if (p.ativo) {
      p.guarda = 0;
      if (!vivos.length) {                                    // guarnição derrotada: dá para tomar o posto
        if (d < 3.2) { p.captura = (p.captura || 0) + dt; if (p.captura >= 4) { p.tomado = true; p.ativo = false; hooks.tomou(g, p); } }
        else p.captura = 0;
      }
    }
  }
}

export function serialize(g) { return { barao: g.barao, inteligencia: g.inteligencia }; }
export function restaurar(g, s) { if (!s) return; if (s.barao) g.barao = s.barao; if (s.inteligencia) g.inteligencia = s.inteligencia; }

// ---- cartas e falas do Barão (conteúdo do ChatGPT) ----
let FALAS = [];
export const definirFalas = (l) => { FALAS = Array.isArray(l) ? l.filter((f) => f && f.id && f.texto) : []; };
export function carta(g, quando, dia, forcar = false) {
  const b = g.barao; if (!FALAS.length) return false;
  if (!forcar && dia - (b.ultimaCarta ?? -99) < 3) return false;
  const usadas = b.cartasUsadas = b.cartasUsadas || [];
  const todas = FALAS.filter((f) => f.quando === quando && f.tipo !== 'fala_em_batalha'); if (!todas.length) return false;
  const novas = todas.filter((f) => !usadas.includes(f.id)); const pool = novas.length ? novas : todas;
  const m = pool[Math.floor(g.rnd() * pool.length)]; usadas.push(m.id); b.ultimaCarta = dia;
  Mi.enfileira(g, { texto: m.texto, tipo: m.tipo, quando });
  noticia(g, dia, m.tipo === 'arauto' ? 'Um arauto do Barão trouxe uma mensagem.' : 'Você recebeu uma carta do Barão.');
  return true;
}
export function falaBatalha(g) {
  const f = FALAS.filter((x) => x.tipo === 'fala_em_batalha'); if (!f.length) return null;
  return f[Math.floor(g.rnd() * f.length)].texto;
}
