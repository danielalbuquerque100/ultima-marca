// Chefes de verdade: golpe no chão avisado (dá para esquivar), fúria abaixo de metade da vida e reforços.
export const ehChefe = (tp) => !!(tp.chefe || tp.chefeIlha || tp.senhor || tp.capitao);
export function passo(g, e, dt, tp, h) {
  if (!ehChefe(tp) || e.hp <= 0) return false;
  const k = g.king, fr = e.hp / e.hpMax;
  if (!e.raiva && fr < 0.5) { e.raiva = true; e.dm = (e.dm || 1) * 1.3; h.msg(g, `${tp.nome} entrou em fúria!`); h.fx(g, e.x, e.y - 1.6, 'FÚRIA!', '#ff4a3a'); h.som(g, 'alerta'); g.tremor = 0.6; }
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
      for (const s of g.soldados) if (s.hp > 0 && Math.hypot(s.x - T.x, s.y - T.y) <= T.r) s.hp -= tp.dano;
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
