// v4: masmorras. Cada uma é uma entrada escura numa região: 3 ondas de inimigos e um guardião com golpes próprios.
// Sair de perto no meio desiste (e tudo recomeça). Vencer dá tesouro épico/lendário, ouro, essência e muita xp.
import { REGIOES } from './world.js';

export const MASMORRAS = [
  { id: 'm_raizes', nome: 'Toca das Raízes', reg: 'floresta_corvina', dx: 12, dy: -10, nivel: 7, inimigos: ['lobo', 'bandido', 'lobo'], guardiao: 'g_raizes',
    entrada: 'Raízes se mexem no escuro. Alguma coisa vive debaixo da Floresta Corvina.' },
  { id: 'm_cripta', nome: 'Cripta do Rei Mineiro', reg: 'colinas_ferro', dx: -12, dy: 9, nivel: 11, inimigos: ['minerador', 'soldado', 'brutamontes'], guardiao: 'g_tumulo',
    entrada: 'Os mineiros enterraram o rei deles com o ouro todo. Ele não gostou de ser esquecido.' },
  { id: 'm_lodo', nome: 'Poço do Lodo', reg: 'pantano_cinza', dx: 11, dy: 11, nivel: 13, inimigos: ['cultista', 'nomade', 'cultista'], guardiao: 'g_lodo',
    entrada: 'O cheiro é de morte velha. O Clã do Pântano jogava aqui quem traía a bruxa.' },
  { id: 'm_claustro', nome: 'Claustro Profanado', reg: 'monte_mosteiro', dx: 12, dy: -8, nivel: 16, inimigos: ['cultista', 'soldado', 'cacador'], guardiao: 'g_abade',
    entrada: 'Os monges fugiram deste claustro há vinte anos. O abade ficou. Dizem que ainda reza.' },
  { id: 'm_gelo', nome: 'Salão do Jarl Congelado', reg: 'tundra_gelada', dx: -10, dy: 10, nivel: 24, inimigos: ['soldado', 'brutamontes', 'cacador'], guardiao: 'g_jarl',
    entrada: 'Um salão de guerra enterrado no gelo. Os mortos de Hrafnholm ainda esperam o chamado.' },
  { id: 'm_wyrm', nome: 'Garganta do Wyrm', reg: 'montanhas_nevadas', dx: 10, dy: 12, nivel: 28, inimigos: ['brutamontes', 'cacador', 'brutamontes'], guardiao: 'g_wyrm',
    entrada: 'O chão está quente. As pedras têm marcas de garras do tamanho de um homem.' },
];
const ONDAS = 3, RAIO_SAIR = 22;

function achaRegiao(id) { return REGIOES.find((r) => r.id === id) || REGIOES[0]; }
export function iniciar(g, achaChao) {
  g.masm = { feitas: [], ativa: null, rec: 0, lista: MASMORRAS.map((d) => { const r = achaRegiao(d.reg); const [x, y] = achaChao(g.world, r.x + d.dx, r.y + d.dy); return { id: d.id, x, y, vista: false }; }) };
  const p = achaRegiao(ABISMO.reg), [ax, ay] = achaChao(g.world, p.x + ABISMO.dx, p.y + ABISMO.dy); g.masm.lista.push({ id: 'abismo', x: ax, y: ay, vista: false, abismo: true });
}
// v4.1: o Abismo da Névoa — andares sem fim, cada um mais forte. Vale o recorde e o prêmio por andar.
export const ABISMO = { id: 'abismo', nome: 'Abismo da Névoa', reg: 'planicies_trigo', dx: 14, dy: 12, nivel: 10, minimo: 10,
  entrada: 'Uma fenda no chão por onde a Névoa respira. Os monges dizem que ela não tem fundo. Quanto mais você desce, mais a Névoa revida.' };
export const def = (id) => id === 'abismo' ? ABISMO : MASMORRAS.find((d) => d.id === id);
const POOL_ABISMO = [['bandido', 'lobo', 'nomade'], ['cultista', 'minerador', 'nomade'], ['soldado', 'cultista', 'cacador'], ['soldado', 'brutamontes', 'cacador']];
const GUARDIOES = ['g_raizes', 'g_tumulo', 'g_lodo', 'g_abade', 'g_jarl', 'g_wyrm'];
function andar(g, a, h) {
  const n = 4 + Math.min(8, a.andar), nv = 8 + a.andar * 2, pool = POOL_ABISMO[Math.min(3, Math.floor(a.andar / 4))];
  for (let i = 0; i < n; i++) { const ang = (i / n) * 6.283 + g.rnd(), r = 5 + g.rnd() * 2, [x, y] = h.achaChao(g.world, a.x + Math.cos(ang) * r, a.y + Math.sin(ang) * r); h.spawn(g, pool[i % pool.length], x, y, { masm: 'abismo', furia: 60, nivel: nv }); }
  if (a.andar % 5 === 0) { const [x, y] = h.achaChao(g.world, a.x, a.y - 4); h.spawn(g, GUARDIOES[(a.andar / 5 - 1) % GUARDIOES.length], x, y, { masm: 'abismo', furia: 60, nivel: nv + 2 }); h.msg(g, `ANDAR ${a.andar} DO ABISMO: um guardião sobe da Névoa!`); g.tremor = 1; }
  else h.msg(g, `Abismo da Névoa: andar ${a.andar}. ${n} inimigos (nível ${nv}). Recorde: ${g.masm.rec}.`);
  h.som(g, 'alerta');
}
function fimAbismo(g, a, h, motivo) {
  const f = a.andar - 1; g.ents = g.ents.filter((e) => e.masm !== 'abismo'); g.masm.ativa = null; g.perigos = [];
  const novo = f > g.masm.rec; if (novo) g.masm.rec = f;
  const ouro = 15 * f * (f + 1) / 2 | 0, xp = 40 * f * f;
  if (f > 0) { g.estoque.ouro = Math.min(h.capacidade(g), g.estoque.ouro + ouro); h.ganhaXp(g, xp); }
  h.enfileira(g, { titulo: 'Abismo da Névoa', texto: `${motivo} Você venceu ${f} andar(es).${novo && f > 0 ? ' NOVO RECORDE!' : ` Recorde: ${g.masm.rec}.`}${f > 0 ? ` Prêmio: ${ouro} ouro e ${xp} de experiência.` : ''}` });
}
export const feita = (g, id) => g.masm.feitas.includes(id);

function onda(g, a, h) {
  const d = def(a.id), n = 3 + a.onda * 2;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * 6.283 + g.rnd(), r = 5 + g.rnd() * 2, [x, y] = h.achaChao(g.world, a.x + Math.cos(ang) * r, a.y + Math.sin(ang) * r);
    h.spawn(g, d.inimigos[(i + a.onda) % d.inimigos.length], x, y, { masm: a.id, furia: 60, nivel: d.nivel + a.onda });
  }
  h.msg(g, `${d.nome}: onda ${a.onda}/${ONDAS}. ${n} inimigos saem do escuro!`); h.som(g, 'alerta');
}

let tick = 0;
export function passo(g, dt, h) {
  if (!g.masm) return;
  const m = g.masm, k = g.king;
  for (const l of m.lista) if (!l.vista && Math.hypot(l.x - k.x, l.y - k.y) < 18) { l.vista = true; h.msg(g, l.abismo ? 'Você achou o Abismo da Névoa: andares sem fim. A partir do nível 10.' : 'Você achou uma masmorra: ' + def(l.id).nome + '. Nível ' + def(l.id).nivel + '. Chegue na entrada para descer.'); }
  tick -= dt; if (tick > 0) return; tick = 0.4;
  const a = m.ativa;
  if (!a) {
    if (k.hp <= 0) return;
    const l = m.lista.find((x) => (x.abismo || !feita(g, x.id)) && Math.hypot(x.x - k.x, x.y - k.y) < 2.2);
    if (!l) { m.avisoAb = false; return; }
    if (l.abismo) {
      if (k.nivel < ABISMO.minimo) { if (!m.avisoAb) { m.avisoAb = true; h.msg(g, 'A Névoa do Abismo empurra você de volta. Volte no nível ' + ABISMO.minimo + '.'); } return; }
      m.ativa = { id: 'abismo', abismo: true, x: l.x, y: l.y, andar: 1, pausa: 0 };
      h.enfileira(g, { titulo: ABISMO.nome, texto: ABISMO.entrada + ' (Cada andar é mais forte. A cada 5 andares, um guardião e um item raro. Saia de perto para parar e receber o prêmio.)' });
      andar(g, m.ativa, h); return;
    }
    m.ativa = { id: l.id, x: l.x, y: l.y, onda: 1, pausa: 0, guardiao: false };
    const d = def(l.id); h.enfileira(g, { titulo: d.nome, texto: d.entrada + ` (Nível ${d.nivel}. ${ONDAS} ondas e um guardião. Se você se afastar, desiste.)` });
    onda(g, m.ativa, h); return;
  }
  if (a.abismo) {
    if (k.hp <= 0) { fimAbismo(g, a, h, 'Você caiu no Abismo.'); return; }
    if (Math.hypot(a.x - k.x, a.y - k.y) > RAIO_SAIR) { fimAbismo(g, a, h, 'Você subiu do Abismo.'); return; }
    if (g.ents.some((e) => e.masm === 'abismo' && e.hp > 0)) return;
    a.pausa += 0.4; if (a.pausa < 2.8) return; a.pausa = 0;
    if (a.andar % 5 === 0) { h.drop(g, 'chefe', 1); h.msg(g, 'Andar ' + a.andar + ' vencido! Um item raro ficou no chão do Abismo (aba Equipamento).'); }
    a.andar++; andar(g, a, h); return;
  }
  if (Math.hypot(a.x - k.x, a.y - k.y) > RAIO_SAIR || k.hp <= 0) {      // desistiu ou caiu: a masmorra se fecha e recomeça
    g.ents = g.ents.filter((e) => e.masm !== a.id); m.ativa = null; g.perigos = [];
    h.msg(g, `Você saiu de ${def(a.id).nome}. Os mortos voltam para o escuro: da próxima vez, recomeça do início.`); return;
  }
  const vivos = g.ents.some((e) => e.masm === a.id && e.hp > 0);
  if (vivos) return;
  if (a.guardiao) { vencer(g, a, h); return; }
  a.pausa += 0.4; if (a.pausa < 2.4) return; a.pausa = 0;
  if (a.onda < ONDAS) { a.onda++; onda(g, a, h); return; }
  const d = def(a.id), [x, y] = h.achaChao(g.world, a.x, a.y - 4);
  h.spawn(g, d.guardiao, x, y, { masm: a.id, furia: 60, nivel: d.nivel + 2 }); a.guardiao = true;
  h.msg(g, `O guardião acordou: ${h.nome(d.guardiao)}!`); g.tremor = 1; h.som(g, 'alerta');
}

function vencer(g, a, h) {
  const d = def(a.id); g.masm.feitas.push(a.id); g.masm.ativa = null;
  const ouro = 60 + d.nivel * 12, xp = 80 + d.nivel * 30;
  h.drop(g, 'chefe', 1); h.drop(g, 'chefe', 1);
  g.estoque.ouro = Math.min(h.capacidade(g), g.estoque.ouro + ouro); if (g.magia) g.magia.essencia += 1; h.ganhaXp(g, xp);
  h.enfileira(g, { titulo: d.nome + ' — LIMPA', texto: `O guardião caiu. No fundo da masmorra: 2 itens raros (veja a aba Equipamento), ${ouro} de ouro, 1 essência e ${xp} de experiência. ${g.masm.feitas.length}/${MASMORRAS.length} masmorras limpas.` });
  h.som(g, 'nivel');
}

export const serialize = (g) => ({ rec: g.masm ? g.masm.rec : 0, feitas: g.masm ? g.masm.feitas : [], vistas: g.masm ? g.masm.lista.filter((l) => l.vista).map((l) => l.id) : [] });
export function restaurar(g, s) { if (!s || !g.masm) return; g.masm.rec = s.rec || 0; g.masm.feitas = s.feitas || []; for (const l of g.masm.lista) l.vista = (s.vistas || []).includes(l.id); }
