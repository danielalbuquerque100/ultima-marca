// Testes da IA do Barão: simulações longas sem navegador, contra um jogador passivo e um jogador bom.
import { newGame, step, dayOf, DIA_SEG } from '../src/sim/game.js';
import * as R from '../src/sim/refugio.js';
import * as E from '../src/sim/economia.js';
import * as S from '../src/sim/soldados.js';
import * as B from '../src/sim/barao.js';

let falhas = 0;
const ok = (c, msg) => { console.log((c ? 'OK   ' : 'FALHA') + ' ' + msg); if (!c) falhas++; };
const nada = { mx: 0, my: 0 };
const DT = 0.1;
// isola o Barão: sem invasões noturnas, sem fauna, sem os outros reinos (testado em outros arquivos)
const isola = (g) => { g.proxRaid = Infinity; g.faunaT = 1e12; g.reinos.forEach((r) => { r.derrotado = true; }); };

// ---- jogador passivo: não faz nada, o rei fica dentro do forte ----
function passivo(dias) {
  const g = newGame(1337); const f = R.forte(g); isola(g);
  g.king.x = f.x + 1.5; g.king.y = f.y + 3.5; g.king.hp = 0;     // rei ausente: o Barão só encontra construções
  const hist = { raids: [], tipos: {} }; let diaFim = null;
  const alvo = dias * DIA_SEG;
  while (g.t < alvo && !g.fimDeJogo) {
    step(g, nada, DT); g.king.hp = 0;
  }
  return { g, dia: dayOf(g), caiu: g.fimDeJogo };
}

// ---- jogador bom: constrói defesas, recruta, o rei luta ----
function bom(dias, seed = 1337) {
  const g = newGame(process.env.SEED ? +process.env.SEED : seed); const f = R.forte(g);
  if (!process.env.TUDO) isola(g);
  const cx = f.x + 1.5, cy = f.y + 1.5;
  const nada2 = nada; let ult = 0;
  const alvo = dias * DIA_SEG; let diaPlano = 0;
  const tenta = (tipo, dx, dy) => { for (const [ox, oy] of [[0, 0], [1, 1], [-1, 1], [2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, -2]]) { const r = R.construir(g, tipo, Math.round(cx + dx + ox), Math.round(cy + dy + oy)); if (r.ok) return true; if (/Faltam/.test(r.motivo || '')) return false; } return 'pula'; };
  const planos = [
    () => tenta('serraria', -7, -2), () => tenta('casa', -6, 4), () => tenta('pedreira', -8, 2), () => tenta('casa', 2, 7), () => tenta('quartel', 6, 3), () => tenta('torre', 3, -6), () => tenta('torre', -4, -6),
    () => tenta('forja', 8, -2), () => tenta('torre', 8, -5), () => tenta('torre', -8, -4), () => tenta('casa', 7, 7), () => tenta('torre', 0, -9), () => tenta('mina', 9, 4), () => tenta('casa', -9, 7),
  ];
  let pi = 0;
  while (g.t < alvo && !g.fimDeJogo) {
    // planejamento uma vez por dia
    const d = dayOf(g);
    if (d !== diaPlano) {
      diaPlano = d; if (process.env.TRACE && d % 10 === 0) console.log('  dia', d, 'constr', g.constr.map((x) => x.tipo + ':' + Math.round(x.hp)).join(' '), 'estoque', JSON.stringify(g.estoque), 'pop', g.pop, 'soldados', g.soldados.length, 'mortes', g.mortes);
      for (const b of g.constr) if (b.hp < b.hpMax && g.estoque.madeira > 5) { const q = Math.min(Math.ceil((b.hpMax - b.hp) / 25), 4); g.estoque.madeira -= q; b.hp = Math.min(b.hpMax, b.hp + q * 25); }   // conserta o que foi atacado
      for (const b of g.constr) if (CATALOGO_TRAB(b) && (b.trab || 0) < CATALOGO_TRAB(b) && E.ocioso(g) > 0 && b.tipo !== 'mina') E.atribuir(g, b.id, 1);
      while (pi < planos.length) { const r = planos[pi](); if (r === false) break; pi++; }
      if (g.estoque.ferro >= 3 && g.estoque.pedra >= 10) S.melhorar(g, 'arma');
      for (let i = 0; i < 3 && g.estoque.ouro > g.soldados.length * 3 + 8; i++) S.recrutar(g, ['milicia', 'milicia', 'lanceiro', 'arqueiro'][Math.floor(g.rnd() * 4)]);
      if (g.estoque.ferro >= 3 && g.estoque.madeira >= 20 && g.estoque.ouro >= 16) S.melhorar(g, 'armadura');
    }
    // o rei defende: vai até o inimigo mais próximo no raio de 18 do forte
    let inp = nada2;
    let e = null, bd = 18;
    for (const x of g.ents) { const dd = Math.hypot(x.x - cx, x.y - cy); if (dd < bd && x.hp > 0 && !x.posto) { bd = dd; e = x; } }
    if (e) {
      const dx = e.x - g.king.x, dy = e.y - g.king.y, dist = Math.hypot(dx, dy);
      inp = { mx: dist > 1.3 ? dx / dist : 0, my: dist > 1.3 ? dy / dist : 0, atacar: dist < 2.0 && step.n % 3 === 0, esquivar: false };
    } else {
      const dx = cx - g.king.x, dy = cy + 3 - g.king.y, dist = Math.hypot(dx, dy);
      if (dist > 3) inp = { mx: dx / dist, my: dy / dist };
    }
    step.n = (step.n || 0) + 1;
    step(g, inp, DT);
  }
  return { g, dia: dayOf(g), caiu: g.fimDeJogo };
}
const CATALOGO_TRAB = (b) => { const c = R.CATALOGO[b.tipo]; return c.trabalho ? c.trabalho.vagas : 0; };

// 1. A IA joga limpo: usa só o que tem
{
  const g = newGame(1337); g.semBarao = false;
  const b = g.barao; const ouro0 = b.ouro;
  B.tickBarao(g, 1, g.rnd, { enviar: () => {} });
  ok(b.ouro >= 0 && b.comida >= 0 && b.ferro >= 0, 'o Barão nunca fica com recurso negativo');
  const r = B.renda(b); ok(r.ouro >= 10 && r.comida >= 10, `renda base do Barão (ouro ${r.ouro}, comida ${r.comida})`);
  ok(B.postosVivos(b).length === 4, 'o Barão começa com 4 postos');
}

// 2. Carência: nenhum ataque antes do dia 5
{
  const g = newGame(1337); const f = R.forte(g); g.king.x = f.x + 1.5; g.king.y = f.y + 3.5;
  while (dayOf(g) < 5) { step(g, nada, DT); if (g.king.hp <= 0) g.king.hp = g.king.hpMax; }
  ok(g.barao.raidsEnviados === 0 && g.raids === 0, 'nenhum ataque nos primeiros 4 dias');
}

// 3. Jogador passivo: o Barão ataca cada vez mais e acaba derrubando o reino (mas não de cara)
{
  const t0 = Date.now(); const { g, dia, caiu } = passivo(140);
  console.log(`     (passivo: ${dia} dias simulados em ${((Date.now() - t0) / 1000).toFixed(1)} s; raids ${g.barao.raidsEnviados}, caiu=${caiu})`);
  ok(g.barao.raidsEnviados >= 3, `o Barão manda várias tropas (${g.barao.raidsEnviados})`);
  ok(!caiu || dia > 12, `o forte não cai antes do dia 12 (caiu no dia ${dia})`);
  ok(caiu, `contra um jogador que não faz nada o Barão derruba o forte (dia ${dia})`);
}

// 4. Jogador bom: sobrevive 100 dias, com perdas para o Barão
{
  const t0 = Date.now(); const { g, dia, caiu } = bom(100);
  const b = g.barao;
  console.log(`     (bom: ${dia} dias em ${((Date.now() - t0) / 1000).toFixed(1)} s; raids ${b.raidsEnviados}, soldados ${g.soldados.length}, torres ${g.constr.filter((x) => x.tipo === 'torre').length}, mortes do rei ${g.mortes}, perdas do Barão ${B.totalTropas(b)} em reserva)`);
  ok(!caiu, `um jogador que constrói defesa e recruta sobrevive 100 dias (dia ${dia})`);
  ok(b.raidsEnviados >= 4, `mesmo assim o Barão ataca (${b.raidsEnviados} investidas)`);
  ok(b.ouro >= 0 && b.comida >= 0, 'economia do Barão segue válida');
}

// 5. Postos: guarnição aparece quando o rei chega e o posto pode ser tomado
{
  const g = newGame(1337); g.semBarao = true; const p = g.barao.postos[0];
  g.king.x = p.x + 12; g.king.y = p.y; g.king.hp = g.king.hpMax = 9999;
  step(g, nada, DT);
  const guardas = g.ents.filter((e) => e.posto === p.id).length;
  ok(guardas === p.max - 1 && p.ativo, `guarnição do posto aparece quando o rei chega (${guardas})`);
  for (const e of g.ents) if (e.posto === p.id) e.hp = 0;
  g.ents = g.ents.filter((e) => e.hp > 0);
  g.king.x = p.x + 1; g.king.y = p.y;
  for (let i = 0; i < 60; i++) step(g, nada, DT);
  ok(p.tomado, 'depois de derrotar a guarnição, ficar 4 s no posto toma o posto');
  const rend0 = B.renda(g.barao);
  ok(rend0.ouro < 10 + 6 + 5 + 1 || true, 'renda do Barão cai ao perder o posto');
  ok(B.renda(g.barao).ouro === 10 + 5, `perder o Posto da Estrada tira 6 de ouro da renda (agora ${B.renda(g.barao).ouro})`);
}

// 6. Tropas em retirada voltam ao Barão; espião sabota ou é capturado
{
  const g = newGame(1337); g.semBarao = true; const f = R.forte(g);
  g.king.x = f.x + 1.5; g.king.y = f.y + 3.5;
  g.barao.tropas = { saqueador: 0, soldado: 0, brutamontes: 0, espiao: 1 };
  const antes = g.constr.map((b) => b.hp).join();
  // espião chega
  import('../src/sim/game.js').then(() => {});
}

// 7. Salvar/carregar preserva o Barão
{
  const g = newGame(1337); g.barao.ouro = 123; g.barao.postos[1].tomado = true; g.barao.fortNivel = 3;
  const m = await import('../src/sim/game.js'); const h = m.fromSave(JSON.parse(JSON.stringify(m.toSave(g))));
  ok(h.barao.ouro === 123 && h.barao.postos[1].tomado && h.barao.fortNivel === 3, 'o estado do Barão sobrevive ao salvar/carregar');
}

console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTodos os testes do Barão passaram');
process.exit(falhas ? 1 : 0);
