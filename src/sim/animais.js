// Animais de carga: bois seguem o rei e aumentam quanto ele carrega. Compre no refúgio ou numa vila aliada.
export const BOI_CUSTO = 50, BOI_MAX = 2, BOI_CARGA = 30;
export function iniciarAnimais(g) { g.animais = []; }
export const SEG_MAX = 3, SEG_CARGA = 12;
export const seguidores = (g) => (g.aldeoes || []).filter((a) => a.segue);
export const cargaExtra = (g) => { const k = g.king; const perto = (a) => Math.hypot(a.x - k.x, a.y - k.y) < 18; return (g.animais || []).filter(perto).length * BOI_CARGA + seguidores(g).filter(perto).length * SEG_CARGA + (g.cavalo && g.cavalo.montado && g.cavalo.tipo === 'carga' ? 40 : 0); };
export function chamarSeguidor(g, msg) {
  if (seguidores(g).length >= SEG_MAX) return `Já são ${SEG_MAX} camponeses com você.`;
  const k = g.king; let b = null, bd = 25;
  for (const a of g.aldeoes || []) { if (a.segue || a.hp <= 0) continue; const d = Math.hypot(a.x - k.x, a.y - k.y); if (d < bd) { bd = d; b = a; } }
  if (!b) return 'Nenhum camponês por perto. Chegue perto de quem está na vila.';
  b.segue = true; msg(g, 'Um camponês agora acompanha você e ajuda a carregar (+' + SEG_CARGA + ' de mochila).'); return null;
}
export function dispensar(g) { for (const a of seguidores(g)) a.segue = false; }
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
  if (g.segPend > 0 && g.aldeoes && g.aldeoes.length) { for (const a of g.aldeoes) { if (g.segPend <= 0) break; if (!a.segue) { a.segue = true; g.segPend--; } } g.segPend = 0; }
  g.animais.forEach((a, i) => {
    const alvoX = k.x - Math.cos(k.face) * (2 + i * 1.4), alvoY = k.y - Math.sin(k.face) * (2 + i * 1.4) + 0.4 * (i ? 1 : -1);
    const dx = alvoX - a.x, dy = alvoY - a.y, d = Math.hypot(dx, dy);
    if (d > 28) { a.x = k.x - 1; a.y = k.y + 1; return; }
    if (d > 0.8) { const sp = Math.min(4.6, 1.5 + d) * dt; a.x += dx / d * sp; a.y += dy / d * sp; a.face = Math.atan2(dy, dx); a.anda += dt; } else a.anda = 0;
  });
}
export const serialize = (g) => ({ bois: (g.animais || []).map((a) => ({ x: a.x, y: a.y })), seg: seguidores(g).length });
export function restaurar(g, s0) { const s = Array.isArray(s0) ? s0 : (s0 && s0.bois) || []; g.segPend = (s0 && s0.seg) || 0; g.animais = s.map((a, i) => ({ id: 900000 + i, x: a.x, y: a.y, face: 0, anda: 0 })); }
