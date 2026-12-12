// v4: surpresas pelo mundo. Fora do refúgio, de tempos em tempos, alguma coisa acontece perto do rei:
// emboscada, mercador encapuzado, viajante ferido, estrela caída, mercenários, caçada ao lobo branco, tempestade de Névoa.
export const ESCOLHAS = {};   // respostas das cartas com escolha (chave 'sur_...')

const pertoDe = (g, raio) => { const k = g.king, a = g.rnd() * 6.283; return [k.x + Math.cos(a) * raio, k.y + Math.sin(a) * raio]; };

const LISTA = [
  { id: 'emboscada', peso: 4, roda(g, h) {
      const nv = h.nivelZona(g, g.king.x, g.king.y) + 1, n = 4 + Math.floor(g.rnd() * 3), tipos = nv >= 10 ? ['soldado', 'cacador', 'brutamontes'] : ['bandido', 'nomade', 'bandido'];
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, [x, y] = h.achaChao(g.world, g.king.x + Math.cos(a) * 6, g.king.y + Math.sin(a) * 6); h.spawn(g, tipos[i % 3], x, y, { furia: 25, nivel: nv }); }
      h.msg(g, `EMBOSCADA! ${n} homens saem do mato e cercam você!`); h.som(g, 'alerta'); g.tremor = 0.5; } },
  { id: 'mercador', peso: 2, roda(g, h) {
      const preco = 40 + h.nivelZona(g, g.king.x, g.king.y) * 8; g.sur.preco = preco;
      h.enfileira(g, { titulo: 'Um mercador encapuzado', texto: `Um homem de capuz sai da beira da estrada com um baú pequeno e trancado. "Não pergunte de onde veio, majestade. ${preco} de ouro e é seu. Pode ser uma joia... pode ser outra coisa."`,
        escolhas: [{ texto: `Comprar o baú (${preco} ouro)` }, { texto: 'Mandar ele embora' }], chave: 'sur_mercador' }); } },
  { id: 'ferido', peso: 2, roda(g, h) {
      h.enfileira(g, { titulo: 'Um viajante ferido', texto: 'Um homem sangrando está encostado numa árvore. "Bandidos... levaram tudo. Tenho fome, senhor. Se me ajudar, conto um segredo desta ilha."',
        escolhas: [{ texto: 'Dar 10 de comida' }, { texto: 'Seguir viagem' }], chave: 'sur_ferido' }); } },
  { id: 'estrela', peso: 2, roda(g, h) {
      const [x0, y0] = pertoDe(g, 16 + g.rnd() * 8), [x, y] = h.achaChao(g.world, x0, y0); const id = 5000 + (g.sur.n++);
      g.baus.push({ id, x, y, raridade: 'epico', aberto: false, guarda: false, guardaNasceu: true, estrela: true, revelado: true });
      g.sur.alvo = { x, y, nome: 'Estrela caída', ate: g.t + 240 };
      h.msg(g, 'Uma estrela riscou o céu e caiu perto daqui! Siga a seta branca: o que cai do céu vale ouro.'); h.som(g, 'magia'); } },
  { id: 'mercenarios', peso: 1, roda(g, h) {
      h.enfileira(g, { titulo: 'Mercenários sem patrão', texto: 'Três homens armados param na sua frente. "A Companhia dos Corvos não paga faz meses. Por 60 de ouro, a gente luta pelo senhor. Lealdade até o próximo inverno, pelo menos."',
        escolhas: [{ texto: 'Contratar (60 ouro)' }, { texto: 'Recusar' }], chave: 'sur_mercenarios' }); } },
  { id: 'lobo_branco', peso: 1, roda(g, h) {
      const [x0, y0] = pertoDe(g, 9), [x, y] = h.achaChao(g.world, x0, y0); const nv = h.nivelZona(g, x, y) + 3;
      const e = h.spawn(g, 'lobo', x, y, { furia: 40, nivel: nv, branco: true }); e.hp = e.hpMax = e.hpMax * 6; e.dm *= 1.6;
      for (let i = 0; i < 3; i++) h.spawn(g, 'lobo', x + Math.cos(i * 2) * 2, y + Math.sin(i * 2) * 2, { furia: 40, nivel: nv - 2 });
      h.msg(g, 'Um uivo gela o sangue: o LOBO BRANCO de Aldermar caça você, com a matilha dele. Quem o mata vira lenda.'); h.som(g, 'alerta'); } },
  { id: 'nevoa', peso: 1, roda(g, h) {
      const nv = h.nivelZona(g, g.king.x, g.king.y) + 2;
      for (let i = 0; i < 3; i++) { const [x, y] = h.achaChao(g.world, ...pertoDe(g, 7)); h.spawn(g, 'cultista', x, y, { furia: 30, nivel: nv, nevoa: true }); }
      for (let i = 0; i < 6; i++) { const [x, y] = pertoDe(g, 1 + g.rnd() * 6); h.perigo(g, x, y, 1.5, 1.4 + g.rnd(), 10 + nv * 2, 'cinza'); }
      h.msg(g, 'A Névoa sobe do chão sem aviso. Vultos andam dentro dela. Isso não devia acontecer tão longe do mar...'); h.som(g, 'alerta'); } },
];

export function iniciar(g) { g.sur = { t: 150, n: 0, alvo: null, contagem: {} }; }

export function passo(g, dt, h) {
  if (!g.sur) return; const s = g.sur, k = g.king;
  if (s.alvo && (g.t > s.alvo.ate || Math.hypot(s.alvo.x - k.x, s.alvo.y - k.y) < 1.5)) s.alvo = null;
  if (k.hp <= 0 || g.carta || h.emCasa(g) || (g.masm && g.masm.ativa)) return;
  if (g.camp && g.camp.i < 1) return;                 // o tutorial (primeira missão) fica em paz
  s.t -= dt; if (s.t > 0) return;
  s.t = 110 + g.rnd() * 80;
  const ok = LISTA.filter((x) => !(x.id === 'estrela' && s.alvo) && !(x.id === 'lobo_branco' && (s.contagem.lobo_branco || 0) >= 3));
  const tot = ok.reduce((a, x) => a + x.peso, 0); let r = g.rnd() * tot, esc = ok[0];
  for (const x of ok) { r -= x.peso; if (r <= 0) { esc = x; break; } }
  s.contagem[esc.id] = (s.contagem[esc.id] || 0) + 1; s.ultima = esc.id; esc.roda(g, h);
}

// respostas das escolhas (chamadas por Ca.escolher quando a chave começa com sur_)
export function escolher(g, chave, i, h) {
  if (chave === 'sur_mercador') {
    if (i !== 0) return 'O homem dá de ombros e some na estrada. Você nunca vai saber o que tinha no baú.';
    const p = g.sur.preco || 60; if (g.estoque.ouro < p) return 'Você não tem ouro suficiente. O mercador ri e vai embora.';
    g.estoque.ouro -= p;
    if (g.rnd() < 0.25) { const nv = h.nivelZona(g, g.king.x, g.king.y) + 1; for (let j = 0; j < 4; j++) { const [x, y] = h.achaChao(g.world, ...pertoDe(g, 5)); h.spawn(g, 'bandido', x, y, { furia: 25, nivel: nv }); } h.drop(g, 'raro', 1);
      return 'O baú tinha uma pedra e um apito. O mercador apita: era uma armadilha! Mas no bolso dele, caído na fuga, ficou um item raro.'; }
    h.drop(g, 'chefe', 1); return 'Você força a tranca. Lá dentro, embrulhado em seda, um item de primeira (veja a aba Itens). O mercador já sumiu.';
  }
  if (chave === 'sur_ferido') {
    if (i !== 0) return 'Você segue. Atrás, o homem tosse e fica em silêncio.';
    if (g.estoque.comida < 10 && g.carga.comida < 10) return 'Você não tem comida para dar. O homem sorri triste: "Tudo bem, senhor. Boa sorte."';
    if (g.carga.comida >= 10) g.carga.comida -= 10; else g.estoque.comida -= 10;
    if (typeof g.moral === 'number') g.moral = Math.min(100, g.moral + 4);
    const m = g.masm && g.masm.lista.find((l) => !l.vista); if (m) { m.vista = true; return 'Ele come devagar e aponta no seu mapa: "Ali tem uma entrada que os antigos lacraram. Tem tesouro e tem morte." (Uma masmorra apareceu no seu mapa.)'; }
    const r = g.magia && g.magia.ruinas.find((x) => !x.vista); if (r) { r.vista = true; return 'Ele marca no seu mapa uma ruína antiga que brilha à noite. (Uma ruína de magia apareceu no seu mapa.)'; }
    h.ganhaXp(g, 60); return 'Ele agradece de joelhos. A notícia da bondade do rei corre pelas estradas. (+moral, +60 xp)';
  }
  if (chave === 'sur_mercenarios') {
    if (i !== 0) return 'Eles cospem no chão e vão oferecer a espada a outro senhor. Talvez ao Barão.';
    if (g.estoque.ouro < 60) return 'Você não tem 60 de ouro. Eles riem e vão embora.';
    g.estoque.ouro -= 60; for (let j = 0; j < 3; j++) h.darSoldado(g, j === 2 ? 'arqueiro' : 'lanceiro', g.king.x + j - 1, g.king.y + 1.5);
    return 'Três espadas a mais no seu exército: dois lanceiros e um arqueiro. Eles entram na fila sem dizer nada.';
  }
  return '';
}

export const serialize = (g) => g.sur ? { t: g.sur.t, n: g.sur.n, contagem: g.sur.contagem, estrelas: g.baus.filter((b) => b.estrela && !b.aberto).map((b) => ({ id: b.id, x: b.x, y: b.y })) } : null;
export function restaurar(g, s) {
  if (!s || !g.sur) return; g.sur.t = s.t || 150; g.sur.n = s.n || 0; g.sur.contagem = s.contagem || {};
  for (const e of s.estrelas || []) g.baus.push({ id: e.id, x: e.x, y: e.y, raridade: 'epico', aberto: false, guarda: false, guardaNasceu: true, estrela: true, revelado: true });
}
