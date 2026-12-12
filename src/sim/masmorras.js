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
  g.masm = { feitas: [], ativa: null, lista: MASMORRAS.map((d) => { const r = achaRegiao(d.reg); const [x, y] = achaChao(g.world, r.x + d.dx, r.y + d.dy); return { id: d.id, x, y, vista: false }; }) };
}
export const def = (id) => MASMORRAS.find((d) => d.id === id);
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
  for (const l of m.lista) if (!l.vista && Math.hypot(l.x - k.x, l.y - k.y) < 18) { l.vista = true; h.msg(g, `Você achou uma masmorra: ${def(l.id).nome}. Nível ${def(l.id).nivel}. Chegue na entrada para descer.`); }
  tick -= dt; if (tick > 0) return; tick = 0.4;
  const a = m.ativa;
  if (!a) {
    if (k.hp <= 0) return;
    const l = m.lista.find((x) => !feita(g, x.id) && Math.hypot(x.x - k.x, x.y - k.y) < 2.2);
    if (!l) return;
    m.ativa = { id: l.id, x: l.x, y: l.y, onda: 1, pausa: 0, guardiao: false };
    const d = def(l.id); h.enfileira(g, { titulo: d.nome, texto: d.entrada + ` (Nível ${d.nivel}. ${ONDAS} ondas e um guardião. Se você se afastar, desiste.)` });
    onda(g, m.ativa, h); return;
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
  h.enfileira(g, { titulo: d.nome + ' — LIMPA', texto: `O guardião caiu. No fundo da masmorra: 2 itens raros (veja a aba Itens), ${ouro} de ouro, 1 essência e ${xp} de experiência. ${g.masm.feitas.length}/${MASMORRAS.length} masmorras limpas.` });
  h.som(g, 'nivel');
}

export const serialize = (g) => ({ feitas: g.masm ? g.masm.feitas : [], vistas: g.masm ? g.masm.lista.filter((l) => l.vista).map((l) => l.id) : [] });
export function restaurar(g, s) { if (!s || !g.masm) return; g.masm.feitas = s.feitas || []; for (const l of g.masm.lista) l.vista = (s.vistas || []).includes(l.id); }
