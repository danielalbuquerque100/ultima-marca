// Chefes de verdade: golpe no chão avisado (dá para esquivar), fúria abaixo de metade da vida e reforços.
// v4: cada chefe da história tem golpes próprios (zonas de perigo avisadas no chão) e fases.
export const ehChefe = (tp) => !!(tp.chefe || tp.chefeIlha || tp.senhor || tp.capitao);

// ---- zonas de perigo: um círculo vermelho no chão que explode depois de um tempo
export function perigo(g, x, y, r, t, dano, cor = 'vermelho') { (g.perigos = g.perigos || []).push({ x, y, r, t, total: t, dano, cor }); }
export function passoPerigos(g, dt, h) {
  if (!g.perigos || !g.perigos.length) return;
  const k = g.king;
  for (const p of g.perigos) {
    p.t -= dt; if (p.t > 0) continue;
    h.fx(g, p.x, p.y - 0.6, p.cor === 'cinza' ? '☁' : p.cor === 'agua' ? '≈' : '✸', p.cor === 'cinza' ? '#b8b8c8' : p.cor === 'agua' ? '#7ac8ff' : '#ffb04a');
    if (Math.hypot(k.x - p.x, k.y - p.y) <= p.r) h.ferir(g, p.dano, { x: p.x, y: p.y });
    for (const s of g.soldados) if (s.hp > 0 && Math.hypot(s.x - p.x, s.y - p.y) <= p.r) s.hp = Math.max(s.heroi ? 1 : 0, s.hp - p.dano * 0.6);
  }
  const antes = g.perigos.length; g.perigos = g.perigos.filter((p) => p.t > 0);
  if (g.perigos.length < antes) { g.tremor = Math.max(g.tremor || 0, 0.25); h.som(g, 'queda'); }
}

// ---- golpes especiais de cada chefe (rodam além do golpe no chão comum)
const cd = (e, nome, dt) => { e.cds = e.cds || {}; e.cds[nome] = (e.cds[nome] ?? 2) - dt; return e.cds[nome] <= 0; };
const reset = (e, nome, s) => { e.cds[nome] = s; };
const anel = (g, cx, cy, n, raio, r, t, dano, cor) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; perigo(g, cx + Math.cos(a) * raio, cy + Math.sin(a) * raio, r, t, dano, cor); } };
const ESPECIAIS = {
  ulfgar(g, e, dt, tp, h, fr) {              // o Urso Corvino: investida em linha e matilha
    if (cd(e, 'linha', dt)) {
      reset(e, 'linha', e.raiva ? 5 : 8); const a = Math.atan2(g.king.y - e.y, g.king.x - e.x);
      for (let i = 1; i <= 5; i++) perigo(g, e.x + Math.cos(a) * i * 1.4, e.y + Math.sin(a) * i * 1.4, 1.1, 0.8 + i * 0.12, tp.dano * 1.3 * e.dm);
      h.msg(g, 'Ulfgar baixa a cabeça para uma investida! Saia da linha!');
    }
    if (!e.matilha && fr < 0.6) { e.matilha = true; for (let i = 0; i < 4; i++) h.spawn(g, 'lobo', e.x + Math.cos(i * 1.6) * 3, e.y + Math.sin(i * 1.6) * 3, { furia: 20 }); h.msg(g, 'Ulfgar uiva. A matilha dele responde!'); }
  },
  ironar(g, e, dt, tp, h, fr) {              // o Coração da Montanha: chuva de pedras e couraça
    if (cd(e, 'pedras', dt)) { reset(e, 'pedras', e.raiva ? 4.5 : 7); for (let i = 0; i < (e.raiva ? 6 : 4); i++) { const a = g.rnd() * 6.283, d = g.rnd() * 3; perigo(g, g.king.x + Math.cos(a) * d, g.king.y + Math.sin(a) * d, 1.5, 1.1 + g.rnd() * 0.5, tp.dano * 1.2 * e.dm); } h.fx(g, e.x, e.y - 1.8, 'PEDRAS!', '#c8c8d0'); }
    if (fr < 0.5) { if (cd(e, 'couraca', dt)) { reset(e, 'couraca', 16); e.couracaT = 6; h.msg(g, 'Ironar se cobre de pedra! Seus golpes quase não entram. Desvie até a couraça rachar.'); } }
    if (e.couracaT > 0) { e.couracaT -= dt; e.resist = 0.65; if (e.couracaT <= 0) { e.resist = 0; h.fx(g, e.x, e.y - 1.6, 'RACHOU!', '#ffd24a'); } }
  },
  velkan(g, e, dt, tp, h, fr) {              // o Cinzento: some e reaparece, nuvens de cinza
    if (cd(e, 'passo', dt)) {
      reset(e, 'passo', e.raiva ? 4 : 6.5); perigo(g, e.x, e.y, 2.2, 1.2, tp.dano * 1.1 * e.dm, 'cinza');
      const a = g.rnd() * 6.283; const nx = g.king.x + Math.cos(a) * 3, ny = g.king.y + Math.sin(a) * 3;
      if (h.andavel(g, nx, ny)) { e.x = nx; e.y = ny; h.fx(g, e.x, e.y - 1.4, 'puf!', '#b8b8c8'); }
    }
    if (cd(e, 'nuvem', dt)) { reset(e, 'nuvem', e.raiva ? 3.5 : 5.5); perigo(g, g.king.x, g.king.y, 2.6, 1.3, tp.dano * e.dm, 'cinza'); }
  },
  alvar(g, e, dt, tp, h, fr) {               // o Capitão sem Mar: ondas e afogados
    if (cd(e, 'mare', dt)) { reset(e, 'mare', e.raiva ? 6 : 9); anel(g, e.x, e.y, 8, 2.5, 1.2, 1.0, tp.dano * 1.2 * e.dm, 'agua'); anel(g, e.x, e.y, 12, 4.5, 1.2, 1.6, tp.dano * 1.2 * e.dm, 'agua'); h.msg(g, 'A maré sobe em volta de Alvar! Fuja das ondas ou fique colado nele.'); }
    if (!e.afogados && fr < 0.5) { e.afogados = true; for (let i = 0; i < 4; i++) h.spawn(g, 'soldado', e.x + Math.cos(i * 1.6) * 3, e.y + Math.sin(i * 1.6) * 3, { furia: 20 }); h.msg(g, 'Os afogados do navio de Alvar saem do mar!'); }
  },
  barao(g, e, dt, tp, h, fr) {               // Gaerik: investida com escudo e o estandarte
    if (cd(e, 'investida', dt)) { reset(e, 'investida', e.raiva ? 6 : 9); const a = Math.atan2(g.king.y - e.y, g.king.x - e.x); for (let i = 1; i <= 4; i++) perigo(g, e.x + Math.cos(a) * i * 1.5, e.y + Math.sin(a) * i * 1.5, 1.2, 0.9 + i * 0.1, tp.dano * 1.4 * e.dm); h.msg(g, '«Por Valmont!» O Barão ergue o escudo e avança!'); }
  },
  aldric(g, e, dt, tp, h, fr) {              // o Arauto da Névoa: 3 fases
    const fase = fr > 0.66 ? 1 : fr > 0.33 ? 2 : 3;
    if (fase !== e.fase) {
      e.fase = fase; g.tremor = 1;
      if (fase === 2) h.msg(g, 'ALDRIC: «Você corta carne, majestade. Mas a Névoa não tem carne.» (Fase 2: ele some na névoa e chama sombras)');
      if (fase === 3) h.msg(g, 'ALDRIC: «Então afogue-se comigo!» (Fase 3: a Tempestade da Névoa cai sobre você)');
    }
    if (cd(e, 'marca', dt)) { reset(e, 'marca', fase === 3 ? 2.6 : 4.5); perigo(g, g.king.x, g.king.y, 2.0, 1.0, tp.dano * 1.3 * e.dm, 'cinza'); }
    if (fase >= 2 && cd(e, 'sombras', dt)) {
      reset(e, 'sombras', 13); for (let i = 0; i < 3; i++) h.spawn(g, 'cultista', e.x + Math.cos(i * 2.1) * 3, e.y + Math.sin(i * 2.1) * 3, { furia: 20 });
      const a = g.rnd() * 6.283; const nx = g.king.x + Math.cos(a) * 5, ny = g.king.y + Math.sin(a) * 5; if (h.andavel(g, nx, ny)) { e.x = nx; e.y = ny; }
    }
    if (fase === 3 && cd(e, 'tempestade', dt)) { reset(e, 'tempestade', 4); for (let i = 0; i < 7; i++) { const a = g.rnd() * 6.283, d = 1 + g.rnd() * 5; perigo(g, g.king.x + Math.cos(a) * d, g.king.y + Math.sin(a) * d, 1.6, 0.9 + g.rnd() * 0.8, tp.dano * 1.2 * e.dm, 'cinza'); } }
  },
};

// guardiões das masmorras: um golpe próprio cada (tp.golpe), alguns chamam ajuda (tp.chama) ou somem (tp.some)
function guardiao(g, e, dt, tp, h, fr) {
  const k = g.king, D = tp.dano * e.dm;
  if (cd(e, 'golpe', dt)) {
    reset(e, 'golpe', e.raiva ? 3.6 : 5.5);
    if (tp.golpe === 'anel') { anel(g, e.x, e.y, 8, 2.2, 1.1, 1.0, D * 1.2); anel(g, e.x, e.y, 10, 4.2, 1.1, 1.5, D * 1.2); h.fx(g, e.x, e.y - 1.6, 'RAÍZES!', '#9be37a'); }
    else if (tp.golpe === 'chuva') { for (let i = 0; i < (e.raiva ? 7 : 5); i++) { const a = g.rnd() * 6.283, d = g.rnd() * 3.2; perigo(g, k.x + Math.cos(a) * d, k.y + Math.sin(a) * d, 1.4, 1.0 + g.rnd() * 0.6, D * 1.1); } }
    else if (tp.golpe === 'nuvem') { perigo(g, k.x, k.y, 2.8, 1.3, D * 1.1, 'cinza'); perigo(g, e.x, e.y, 3.2, 1.6, D, 'cinza'); }
    else if (tp.golpe === 'marca') { perigo(g, k.x, k.y, 1.9, 0.9, D * 1.4, 'cinza'); }
    else if (tp.golpe === 'linha') { const a = Math.atan2(k.y - e.y, k.x - e.x); for (const da of [-0.35, 0, 0.35]) for (let i = 1; i <= 5; i++) perigo(g, e.x + Math.cos(a + da) * i * 1.4, e.y + Math.sin(a + da) * i * 1.4, 0.9, 0.8 + i * 0.1, D * 1.2, 'agua'); h.fx(g, e.x, e.y - 1.6, 'GELO!', '#9fd8ff'); }
    else if (tp.golpe === 'fogo') { const a = Math.atan2(k.y - e.y, k.x - e.x); for (let i = 1; i <= 7; i++) for (const s of [-1, 0, 1]) perigo(g, e.x + Math.cos(a) * i * 1.2 - Math.sin(a) * s * i * 0.35, e.y + Math.sin(a) * i * 1.2 + Math.cos(a) * s * i * 0.35, 1.0, 1.0 + i * 0.08, D * 1.3); h.msg(g, 'O Wyrm enche o peito de fogo! Saia da frente dele!'); }
  }
  if (tp.chama && !e.chamou && fr < 0.5) { e.chamou = true; for (let i = 0; i < 4; i++) h.spawn(g, tp.chama, e.x + Math.cos(i * 1.6) * 3, e.y + Math.sin(i * 1.6) * 3, { furia: 30, masm: e.masm, nivel: e.nv }); h.msg(g, `${tp.nome} chama os seus!`); }
  if (tp.some && cd(e, 'some', dt)) { reset(e, 'some', 7); const a = g.rnd() * 6.283, nx = k.x + Math.cos(a) * 3.5, ny = k.y + Math.sin(a) * 3.5; if (h.andavel(g, nx, ny)) { perigo(g, e.x, e.y, 2, 1, D, 'cinza'); e.x = nx; e.y = ny; } }
  if (tp.golpe === 'fogo' && fr < 0.5 && cd(e, 'chuva2', dt)) { reset(e, 'chuva2', 6); for (let i = 0; i < 6; i++) { const a = g.rnd() * 6.283, d = 1 + g.rnd() * 4; perigo(g, k.x + Math.cos(a) * d, k.y + Math.sin(a) * d, 1.4, 1.1 + g.rnd() * 0.5, D); } }
}

export function passo(g, e, dt, tp, h) {
  if (!ehChefe(tp) || e.hp <= 0) return false;
  const k = g.king, fr = e.hp / e.hpMax;
  if (!e.raiva && fr < 0.5) { e.raiva = true; e.dm = (e.dm || 1) * 1.3; h.msg(g, `${tp.nome} entrou em fúria!`); h.fx(g, e.x, e.y - 1.6, 'FÚRIA!', '#ff4a3a'); h.som(g, 'alerta'); g.tremor = 0.6; }
  const esp = ESPECIAIS[e.tipo] || (tp.golpe ? guardiao : null); if (esp && k.hp > 0 && Math.hypot(k.x - e.x, k.y - e.y) < 14) esp(g, e, dt, tp, h, fr);
  e.invoc = e.invoc || 0;
  if (e.invoc < 2 && fr < (e.invoc === 0 ? 0.66 : 0.33)) {
    e.invoc++; const tipo = tp.senhor || tp.chefe ? 'soldado' : 'bandido';
    for (let i = 0; i < 3; i++) { const a = g.rnd() * 6.283; h.spawn(g, tipo, e.x + Math.cos(a) * 2.5, e.y + Math.sin(a) * 2.5, { furia: 20 }); }
    h.msg(g, `${tp.nome} chamou reforços!`); h.fx(g, e.x, e.y - 1.6, 'Reforços!', '#ffb04a'); h.som(g, 'alerta');
  }
  if (e.tele) {
    e.tele.t -= dt; e.wind = 0;
    if (e.tele.t <= 0) {
      const T = e.tele; e.tele = null; g.tremor = 0.8; h.som(g, 'queda'); h.fx(g, T.x, T.y - 0.8, 'BAM!', '#ffd24a');
      if (Math.hypot(k.x - T.x, k.y - T.y) <= T.r) h.ferir(g, tp.dano * 1.6 * (e.dm || 1), e);
      for (const s of g.soldados) if (s.hp > 0 && Math.hypot(s.x - T.x, s.y - T.y) <= T.r) s.hp = Math.max(s.heroi ? 1 : 0, s.hp - tp.dano);
      e.cd = Math.max(e.cd, 0.7);
    }
    return true;
  }
  e.cdTele = (e.cdTele === undefined ? 3 + g.rnd() * 3 : e.cdTele) - dt;
  if (e.cdTele <= 0 && k.hp > 0 && !(e.wind > 0)) {
    const d = Math.hypot(k.x - e.x, k.y - e.y);
    if (d < 9) { const total = e.raiva ? 0.75 : 1.0; e.tele = { t: total, total, r: e.raiva ? 3.8 : 3.1, x: e.x, y: e.y }; e.cdTele = (e.raiva ? 3.5 : 6) + g.rnd() * 3; h.fx(g, e.x, e.y - 1.8, '!', '#ff4a3a'); h.som(g, 'alerta'); return true; }
    e.cdTele = 1;
  }
  return false;
}
