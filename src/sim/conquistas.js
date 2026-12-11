// Conquistas: marcos que dão ouro e experiência na hora (dopamina) e ficam registrados.
import * as Vi from './vida.js';
export const LISTA = [
  { id: 'primeiro_bau', nome: 'Caçador de tesouros', desc: 'Abra seu primeiro baú.', ok: (g) => Vi.abertos(g) >= 1, ouro: 20, xp: 20 },
  { id: 'dez_baus', nome: 'Saqueador de masmorras', desc: 'Abra 10 baús.', ok: (g) => Vi.abertos(g) >= 10, ouro: 100, xp: 120 },
  { id: 'vinte_baus', nome: 'Dono do mundo', desc: 'Abra 25 baús.', ok: (g) => Vi.abertos(g) >= 25, ouro: 300, xp: 300 },
  { id: 'combo5', nome: 'Em chamas', desc: 'Faça um combo de 5 abates.', ok: (g) => g.combo.melhor >= 5, ouro: 30, xp: 50 },
  { id: 'combo10', nome: 'Imparável', desc: 'Faça um combo de 10 abates.', ok: (g) => g.combo.melhor >= 10, ouro: 120, xp: 150 },
  { id: 'abates50', nome: 'Matador', desc: 'Derrote 50 inimigos.', ok: (g) => (g.abates || 0) >= 50, ouro: 80, xp: 100 },
  { id: 'abates200', nome: 'Açougueiro', desc: 'Derrote 200 inimigos.', ok: (g) => (g.abates || 0) >= 200, ouro: 250, xp: 300 },
  { id: 'nivel5', nome: 'Veterano', desc: 'Chegue ao nível 5.', ok: (g) => g.king.nivel >= 5, ouro: 50, xp: 0 },
  { id: 'nivel10', nome: 'Herói', desc: 'Chegue ao nível 10.', ok: (g) => g.king.nivel >= 10, ouro: 200, xp: 0 },
  { id: 'nivel20', nome: 'Lenda', desc: 'Chegue ao nível 20.', ok: (g) => g.king.nivel >= 20, ouro: 600, xp: 0 },
  { id: 'primeira_alianca', nome: 'Diplomata', desc: 'Alie-se com uma vila.', ok: (g) => g.vilas.some((v) => v.estado === 'aliada'), ouro: 30, xp: 40 },
  { id: 'libertador', nome: 'Libertador', desc: 'Liberte uma vila dos bandidos.', ok: (g) => g.vilas.some((v) => v.estado === 'liberta'), ouro: 60, xp: 80 },
  { id: 'cinco_vilas', nome: 'Rede de aliados', desc: 'Tenha 5 vilas aliadas ou libertadas.', ok: (g) => g.vilas.filter((v) => v.estado === 'aliada' || v.estado === 'liberta').length >= 5, ouro: 200, xp: 200 },
  { id: 'cavaleiro', nome: 'Cavaleiro', desc: 'Compre um cavalo.', ok: (g) => g.cavalo && g.cavalo.tem, ouro: 40, xp: 40 },
  { id: 'heroi', nome: 'Herói do povo', desc: 'Chegue a 20 de fama.', ok: (g) => g.fama >= 20, ouro: 150, xp: 150 },
  { id: 'fora_da_lei', nome: 'Fora da lei', desc: 'Chegue a -20 de fama (assaltando viajantes).', ok: (g) => g.fama <= -20, ouro: 0, xp: 100 },
  { id: 'salvador', nome: 'Salvador da caravana', desc: 'Salve uma caravana de bandidos.', ok: (g) => (g.salvos || 0) >= 1, ouro: 50, xp: 60 },
  { id: 'senhor1', nome: 'Primeiro trono', desc: 'Derrote o senhor de um reino rival.', ok: (g) => g.reinos.some((r) => r.derrotado), ouro: 300, xp: 400 },
  { id: 'dia10', nome: 'Sobrevivente', desc: 'Chegue ao dia 10.', ok: (g) => g.t / 240 >= 9, ouro: 40, xp: 40 },
  { id: 'dia30', nome: 'Um mês de coroa', desc: 'Chegue ao dia 30.', ok: (g) => g.t / 240 >= 29, ouro: 150, xp: 150 },
  { id: 'dia60', nome: 'Reino de verdade', desc: 'Chegue ao dia 60.', ok: (g) => g.t / 240 >= 59, ouro: 400, xp: 400 },
];
export const total = LISTA.length;
export const feitas = (g) => Object.keys(g.conq || {}).length;
export function checa(g, hooks) {
  g.conq = g.conq || {}; g.conqT = (g.conqT || 0) - 1; if (g.conqT > 0) return; g.conqT = 60;
  for (const c of LISTA) {
    if (g.conq[c.id]) continue; let v = false; try { v = !!c.ok(g); } catch { v = false; }
    if (!v) continue; g.conq[c.id] = true;
    if (c.ouro) hooks.ganhaOuro(g, c.ouro); if (c.xp) hooks.ganhaXp(g, c.xp);
    hooks.msg(g, `CONQUISTA: ${c.nome}! ${c.ouro ? '+' + c.ouro + ' ouro ' : ''}${c.xp ? '+' + c.xp + ' xp' : ''}`);
    hooks.fx(g, g.king.x, g.king.y - 2.3, `🏆 ${c.nome}`, '#ffd24a'); hooks.som(g, 'bau');
  }
}
export const serialize = (g) => g.conq || {};
export const restaurar = (g, s) => { g.conq = { ...(s || {}) }; };
