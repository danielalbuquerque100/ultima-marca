// Animais de carga: bois seguem o rei e aumentam quanto ele carrega. Compre no refúgio ou numa vila aliada.
export const BOI_CUSTO = 50, BOI_MAX = 2, BOI_CARGA = 30;
export function iniciarAnimais(g) { g.animais = []; }
export const cargaExtra = (g) => { if (!g.animais || !g.animais.length) return 0; const k = g.king; return g.animais.filter((a) => Math.hypot(a.x - k.x, a.y - k.y) < 18).length * BOI_CARGA; };
export function comprarBoi(g, msg, emCasa) {
  g.animais = g.animais || [];
  if (g.animais.length >= BOI_MAX) return 'Você já tem os dois bois que dá para sustentar.';
  const vila = g.vilas.some((v) => (v.estado === 'aliada' || v.estado === 'liberta') && Math.hypot(v.x - g.king.x, v.y - g.king.y) < 9);
  if (!emCasa && !vila) return 'Compre bois no refúgio ou numa vila aliada.';
  if (g.estoque.ouro < BOI_CUSTO) return `Faltam ${BOI_CUSTO - g.estoque.ouro} de ouro para um boi.`;
  g.estoque.ouro -= BOI_CUSTO; g.animais.push({ id: g.nextId++, x: g.king.x - 1.5, y: g.king.y + 1, face: 0, anda: 0 });
  msg(g, `Boi comprado! Ele segue você e carrega +${BOI_CARGA} na mochila enquanto estiver por perto.`); return null;
}
export function passoAnimais(g, dt) {
  const k = g.king;
  g.animais.forEach((a, i) => {
    const alvoX = k.x - Math.cos(k.face) * (2 + i * 1.4), alvoY = k.y - Math.sin(k.face) * (2 + i * 1.4) + 0.4 * (i ? 1 : -1);
    const dx = alvoX - a.x, dy = alvoY - a.y, d = Math.hypot(dx, dy);
    if (d > 28) { a.x = k.x - 1; a.y = k.y + 1; return; }
    if (d > 0.8) { const sp = Math.min(4.6, 1.5 + d) * dt; a.x += dx / d * sp; a.y += dy / d * sp; a.face = Math.atan2(dy, dx); a.anda += dt; } else a.anda = 0;
  });
}
export const serialize = (g) => (g.animais || []).map((a) => ({ x: a.x, y: a.y }));
export function restaurar(g, s) { g.animais = (s || []).map((a, i) => ({ id: 900000 + i, x: a.x, y: a.y, face: 0, anda: 0 })); }
