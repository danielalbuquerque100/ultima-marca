// Testes de combate (Node, sem navegador).
import { newGame, step, TIPOS, ferirRei, dayOf, hourOf, xpParaNivel } from '../src/sim/game.js';
import { REGIOES } from '../src/sim/world.js';

let falhas = 0;
const ok = (c, msg) => { console.log((c ? 'OK   ' : 'FALHA') + ' ' + msg); if (!c) falhas++; };
const nada = { mx: 0, my: 0 };
const rodar = (g, seg, inp = nada) => { for (let i = 0; i < seg * 60; i++) step(g, inp, 1 / 60); };

function arena() {
  const g = newGame(1337); g.semCrit = true; g.ents = []; g.soldados = [];
  const k = g.king; k.x = REGIOES[0].x + 2; k.y = REGIOES[0].y; k.face = 0; return g;
}
function poeInimigo(g, tipo, dx, dy = 0) {
  const t = TIPOS[tipo]; const e = { id: g.nextId++, tipo, x: g.king.x + dx, y: g.king.y + dy, hp: t.hp, kb: 0, kx: 0, ky: 0, wind: 0, cd: 0, flash: 0, face: 0 };
  g.ents.push(e); return e;
}

// 1. Golpe acerta inimigo à frente e não acerta o de trás
{
  const g = arena(); const frente = poeInimigo(g, 'bandido', 1.2); const atras = poeInimigo(g, 'bandido', -1.2);
  // inimigos parados: zera a agressividade só para medir o golpe
  frente.cd = 99; atras.cd = 99;
  step(g, { ...nada, atacar: true }, 1 / 60); rodar(g, 0.4);
  ok(frente.hp === TIPOS.bandido.hp - 12, `golpe acerta o inimigo à frente (hp ${frente.hp})`);
  ok(atras.hp === TIPOS.bandido.hp, 'golpe não acerta quem está atrás');
}

// 2. Bandido morre em 3 golpes e dá experiência
{
  const g = arena(); const e = poeInimigo(g, 'bandido', 1.2); e.cd = 99;
  for (let i = 0; i < 3; i++) { step(g, { ...nada, atacar: true }, 1 / 60); rodar(g, 0.9); }
  ok(g.ents.length === 0, 'bandido morre em 3 golpes');
  ok(g.king.xp === TIPOS.bandido.xp, `rei ganhou ${g.king.xp} xp`);
}

// 3. Inimigo parado perto machuca o rei
{
  const g = arena(); poeInimigo(g, 'bandido', 1.0);
  rodar(g, 1.5);
  ok(g.king.hp < 100, `bandido machuca o rei (hp ${g.king.hp})`);
}

// 4. Esquiva dá invulnerabilidade durante o golpe
{
  const g = arena(); const e = poeInimigo(g, 'bandido', 1.0); e.wind = 0.1;
  step(g, { ...nada, esquivar: true }, 1 / 60); // rola por 0,25s
  rodar(g, 0.15);
  ok(g.king.hp === 100, `esquiva no momento do golpe evita o dano (hp ${g.king.hp})`);
}

// 5. Sem fôlego não esquiva nem ataca
{
  const g = arena(); g.king.stam = 5;
  step(g, { ...nada, atacar: true }, 1 / 60); ok(g.king.atkT === 0, 'sem fôlego não ataca');
  step(g, { ...nada, esquivar: true }, 1 / 60); ok(g.king.dodgeT === 0, 'sem fôlego não esquiva');
}

// 6. Morte: acorda no dia seguinte, ferido, sem perder o jogo
{
  const g = arena(); g.king.xp = 10; const d0 = dayOf(g);
  g.king.hurtT = 0; ferirRei(g, 999, null);
  ok(g.morreu && g.mortes === 1, 'rei morre e é registrado');
  ok(dayOf(g) === d0 + 1 && Math.abs(hourOf(g) - 6) < 0.1, `acorda no dia seguinte às 06:00 (dia ${dayOf(g)}, ${hourOf(g).toFixed(1)}h)`);
  ok(g.king.hp === 40 && g.king.xp === 5, 'volta com 40% de vida e perde metade da xp');
}

// 7. Subir de nível
{
  const g = arena(); const antes = g.king.dano;
  g.king.xp = xpParaNivel(1) - 1; const e = poeInimigo(g, 'lobo', 1.2); e.cd = 99;
  for (let i = 0; i < 3; i++) { step(g, { ...nada, atacar: true }, 1 / 60); rodar(g, 0.5); }
  ok(g.king.nivel === 2 && g.king.dano > antes, `sobe para o nível 2 e fica mais forte (dano ${antes} → ${g.king.dano})`);
}

// 8. Um bandido sozinho é vencível por um jogador sem esquiva (nível 1)
{
  const g = arena(); const e = poeInimigo(g, 'bandido', 3);
  for (let i = 0; i < 60 * 12 && g.ents.length; i++) {
    const alvo = g.ents[0]; const d = Math.hypot(alvo.x - g.king.x, alvo.y - g.king.y);
    step(g, { mx: d > 1.3 ? (alvo.x - g.king.x) / d : 0, my: d > 1.3 ? (alvo.y - g.king.y) / d : 0, atacar: d < 1.8 }, 1 / 60);
  }
  ok(g.ents.length === 0 && g.king.hp > 0, `rei nível 1 vence um bandido (vida restante ${g.king.hp})`);
}

console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTodos os testes de combate passaram');
process.exit(falhas ? 1 : 0);
