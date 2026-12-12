// v4.1: companheiro animal. Brasa, o cão velho do seu pai, segue o rei, morde inimigos e fareja baús escondidos.
// Matar o Lobo Branco dá um segundo companheiro: Neve, uma loba branca (morde mais forte, fareja mais longe).
export const PETS = {
  brasa: { nome: 'Brasa', desc: 'O cão do seu pai. Leal, teimoso e com faro bom para baús.', dano: 1, faro: 12, cor: 'marrom' },
  neve: { nome: 'Neve', desc: 'Filhote do Lobo Branco. Morde forte e fareja de longe.', dano: 1.45, faro: 18, cor: 'branco' },
};

export function iniciar(g) { g.pet = { id: 'brasa', tem: ['brasa'], x: g.king.x - 1, y: g.king.y + 1, hp: 70, hpMax: 70, fora: 0, cd: 0, face: 0, faroT: 6, abates: 0 }; }
const hpMaxDe = (g) => 60 + g.king.nivel * 12;
const danoDe = (g) => Math.round((5 + g.king.nivel * 1.7) * PETS[g.pet.id].dano);

export function escolher(g, id) { if (!g.pet || !g.pet.tem.includes(id)) return false; g.pet.id = id; return true; }
export function ganhar(g, id, h) { if (!g.pet || g.pet.tem.includes(id)) return; g.pet.tem.push(id); h.msg(g, `${PETS[id].nome} agora é sua companheira! Troque de companheiro na aba Caça.`); }

export function passo(g, dt, h) {
  const p = g.pet; if (!p || (g.semBarao && !g.comPet)) return; const k = g.king;
  p.hpMax = hpMaxDe(g);
  if (p.fora > 0) { p.fora -= dt; if (p.fora <= 0) { p.hp = p.hpMax; p.x = k.x - 1; p.y = k.y + 1; h.msg(g, `${PETS[p.id].nome} voltou abanando o rabo.`); } return; }
  if (k.hp <= 0) return;
  p.hp = Math.min(p.hpMax, p.hp + dt * 1.5);
  p.cd -= dt;
  // alvo: inimigo vivo mais perto do rei (até 7 tiles)
  let alvo = null, md = 7;
  for (const e of g.ents) { if (!(e.hp > 0) || e.civil || e.cap || e.rendido) continue; const d = Math.hypot(e.x - k.x, e.y - k.y); if (d < md) { md = d; alvo = e; } }
  let tx, ty, vel = 5.2;
  if (alvo) { tx = alvo.x; ty = alvo.y; vel = 6; }
  else { tx = k.x - Math.cos(k.face || 0) * 1.4; ty = k.y - Math.sin(k.face || 0) * 1.4 + 0.6; }
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  if (Math.hypot(p.x - k.x, p.y - k.y) > 16) { p.x = k.x - 1; p.y = k.y + 1; }
  else if (d > (alvo ? 0.9 : 0.4)) { const st = Math.min(d, vel * dt); const nx = p.x + dx / d * st, ny = p.y + dy / d * st; if (h.andavel(g, nx, ny)) { p.x = nx; p.y = ny; } else { p.x += dx / d * st * 0.5; } p.face = Math.atan2(dy, dx); p.anda = true; }
  else p.anda = false;
  if (alvo && d <= 1.1 && p.cd <= 0) {
    p.cd = 0.9; const dn = danoDe(g); h.dano(g, alvo, dn, false); h.fx(g, alvo.x, alvo.y - 0.6, String(dn), '#ffcf8a');
    if (alvo.hp <= 0) { p.abates++; h.ganhaXp(g, Math.round(3 + (alvo.nv || 1) * 1.5)); }
    else { p.hp -= (h.danoInimigo(alvo) || 6) * 0.35; if (!(p.hp > -1e9)) p.hp = p.hpMax; if (p.hp <= 0) { p.fora = 40; h.msg(g, `${PETS[p.id].nome} ganiu e fugiu para o forte. Volta em 40 segundos.`); } }
  }
  for (const z of g.perigos || []) if (z.t <= 0.05 && Math.hypot(z.x - p.x, z.y - p.y) <= z.r) { p.hp -= z.dano * 0.4; if (p.hp <= 0 && !p.fora) { p.fora = 40; h.msg(g, `${PETS[p.id].nome} ganiu e fugiu para o forte. Volta em 40 segundos.`); } }
  // faro: avisa de baú escondido por perto
  p.faroT -= dt;
  if (p.faroT <= 0) {
    p.faroT = 5; const F = PETS[p.id].faro;
    const b = (g.baus || []).find((x) => !x.aberto && !x.revelado && Math.hypot(x.x - k.x, x.y - k.y) < F);
    if (b) { b.revelado = true; h.fx(g, p.x, p.y - 1.2, 'Au! Au!', '#ffe27a'); h.msg(g, `${PETS[p.id].nome} farejou um baú escondido! Ele aparece no mapa.`); h.som(g, 'bau'); }
  }
}

export const serialize = (g) => g.pet ? { id: g.pet.id, tem: g.pet.tem, abates: g.pet.abates } : null;
export function restaurar(g, s) { if (!s || !g.pet) return; g.pet.tem = s.tem && s.tem.length ? s.tem : ['brasa']; g.pet.id = g.pet.tem.includes(s.id) ? s.id : 'brasa'; g.pet.abates = s.abates || 0; }
