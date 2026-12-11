import { newGame, step, Ev, dayOf } from '../src/sim/game.js';
import { readFileSync } from 'node:fs';
let falhas = 0; const ok = (c, n) => { console.log((c ? 'OK    ' : 'FALHA ') + n); if (!c) falhas++; };
const lista = JSON.parse(readFileSync(new URL('../conteudo/eventos.json', import.meta.url), 'utf8')).eventos;
const novo = () => { const g = newGame(1337); g.semBarao = true; Ev.definirLista(g, lista); return g; };
{ const g = novo(); ok(g.eventos.lista.length === 65, 'carrega os 65 eventos do ChatGPT');
  let n = 0; const vistos = new Set();
  for (let d = 0; d < 80; d++) { g.eventos.pendente = null; const ev = Ev.sortear(g, { dia: 3 + d * 3, estacao: ['Primavera', 'Verão', 'Outono', 'Inverno'][d % 4] }, () => 0.1); if (ev) { n++; vistos.add(ev.id); } }
  ok(n > 50 && vistos.size > 20, `muitos eventos diferentes aparecem (${n} sorteios, ${vistos.size} distintos)`);
}
{ const g = novo(); g.estoque.comida = 50; g.estoque.ouro = 40; g.moral = 50; g.eventos.pendente = 'febre_na_vila';
  const r = Ev.escolher(g, 0, { dia: 5 }); ok(g.estoque.comida === 35 && g.estoque.ouro === 30 && g.moral === 56 && g.eventos.pendente === null, 'escolha aplica comida, ouro e moral');
  ok(g.reputacao.reino === 3 && /comida/.test(r.resumo), 'reputação e resumo do efeito');
  g.eventos.pendente = 'febre_na_vila'; g.estoque.comida = 2; Ev.escolher(g, 0, { dia: 6 }); ok(g.estoque.comida === 0, 'recursos nunca ficam negativos');
}
{ const g = novo(); g.eventos.pendente = 'febre_na_vila'; const a = Ev.serialize(g); const h = novo(); Ev.restaurar(h, JSON.parse(JSON.stringify(a))); ok(h.eventos.pendente === 'febre_na_vila', 'evento pendente sobrevive ao save');
  const t = g.t; let achou = 0; const g2 = novo(); g2.diaEco = 1; for (let i = 0; i < 60 * 240 * 9; i += 1) { if (i % 6 !== 0) continue; step(g2, { mx: 0, my: 0 }, 0.1); if (g2.eventos.pendente) { achou++; Ev.escolher(g2, 0, { dia: dayOf(g2) }); } g2.king.hp = g2.king.hpMax; if (g2.fimDeJogo) break; }
  ok(achou >= 1, `no jogo rodando, eventos disparam sozinhos (${achou} em ~9 dias)`);
}
console.log(falhas ? falhas + ' FALHA(S)' : 'Todos os testes de eventos passaram'); process.exit(falhas ? 1 : 0);
