// v4.1: companheiro animal, bestiário, caçada do dia, Abismo da Névoa e história unificada.
import { newGame, step, toSave, fromSave } from '../src/sim/game.js';
import * as Ms from '../src/sim/masmorras.js';
import * as Be from '../src/sim/bestiario.js';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALHA') + ' ' + m); if (!c) falhas++; };
const nada = { mx: 0, my: 0 };
const rodar = (g, s) => { for (let i = 0; i < s * 10; i++) step(g, nada, 0.1); };
function base() { const g = newGame(4242); g.semBarao = true; g.semCrit = true; g.soldados = []; g.ents = []; const k = g.king; k.hp = k.hpMax = 1e9; return g; }
const inimigo = (g, tipo, dx = 2, hp = 60) => { const k = g.king; const e = { id: 9000 + g.ents.length, tipo, nv: 3, x: k.x + dx, y: k.y, hp, hpMax: hp, dm: 1, kb: 0, kx: 0, ky: 0, wind: 0, cd: 0, flash: 0, face: 0, ancora: { x: k.x + dx, y: k.y } }; g.ents.push(e); return e; };

// --- companheiro
{ const g = base(); g.comPet = true; ok(g.pet && g.pet.id === 'brasa', 'o jogo começa com Brasa, o cão do pai');
  const e = inimigo(g, 'lobo', 2.5, 40); rodar(g, 6); ok(e.hp < 40, 'Brasa corre e morde o inimigo perto do rei');
  g.ents = []; const k = g.king; k.x += 9; rodar(g, 3); ok(Math.hypot(g.pet.x - k.x, g.pet.y - k.y) < 3, 'Brasa segue o rei');
  g.baus.push({ id: 7777, x: k.x + 5, y: k.y, raridade: 'comum', aberto: false, revelado: false }); rodar(g, 6);
  ok(g.baus.find((b) => b.id === 7777).revelado, 'Brasa fareja baú escondido e mostra no mapa'); }
{ const g = base(); const e = inimigo(g, 'lobo', 2, 40); rodar(g, 3); ok(e.hp === 40, 'em teste isolado o cão não interfere'); }
// --- bestiário
{ const g = base(); const ouro0 = g.estoque.ouro; const H = { capacidade: () => 9999, nome: (t) => t, msg() {}, som() {}, ganhaXp() {} };
  for (let i = 0; i < 25; i++) Be.aoAbate(g, { tipo: 'lobo' }, H);
  ok(Be.grau(g, 'lobo') === 1 && Be.bonusContra(g, 'lobo') > 1, '25 lobos abatidos = +5% de dano em lobos');
  ok(g.estoque.ouro > ouro0, 'subir no bestiário dá ouro');
  g.best.diaCaca = 0; Be.passo(g, 3, { ...H, nivelZona: () => 3 }); const c = g.best.caca;
  ok(c && c.alvo > 0, 'todo dia nasce uma caçada'); const o1 = g.estoque.ouro;
  for (let i = 0; i < c.alvo; i++) Be.aoAbate(g, { tipo: c.tipo }, H); ok(c.feita && g.estoque.ouro > o1, 'cumprir a caçada dá o prêmio'); }
{ const g = base(); const e = inimigo(g, 'lobo', 1, 1000); g.best.abates.lobo = 100; const hp0 = e.hp;
  // dano do rei com bônus de 2 degraus (+10%)
  ok(Be.bonusContra(g, 'lobo') > 1.09, 'com 100 lobos o bônus é +10%'); }
// --- Abismo
{ const g = base(); const ab = g.masm.lista.find((l) => l.abismo); ok(!!ab, 'o Abismo da Névoa existe no mapa');
  const k = g.king; k.x = ab.x; k.y = ab.y; k.nivel = 5; rodar(g, 1); ok(!g.masm.ativa, 'abaixo do nível 10 a Névoa empurra de volta');
  k.nivel = 12; rodar(g, 1); ok(g.masm.ativa && g.masm.ativa.abismo && g.masm.ativa.andar === 1, 'no nível 12 você desce ao andar 1');
  ok(g.ents.some((e) => e.masm === 'abismo'), 'o andar 1 tem inimigos');
  for (let a = 0; a < 2; a++) { for (const e of g.ents) if (e.masm === 'abismo') e.hp = 0; rodar(g, 4); }
  ok(g.masm.ativa && g.masm.ativa.andar === 3, 'limpar o andar desce para o próximo');
  g.estoque.ouro = 0; const o0 = 0; k.x += 40; rodar(g, 1); ok(!g.masm.ativa && g.masm.rec === 2 && g.estoque.ouro > o0, 'sair guarda o recorde (2) e paga o prêmio');
  const g2 = fromSave(JSON.parse(JSON.stringify(toSave(g)))); ok(g2.masm.rec === 2, 'o recorde do Abismo vai no save'); }
// --- save do companheiro e do bestiário
{ const g = base(); g.pet.tem.push('neve'); g.pet.id = 'neve'; g.best.abates.lobo = 30;
  const g2 = fromSave(JSON.parse(JSON.stringify(toSave(g))));
  ok(g2.pet.id === 'neve' && g2.pet.tem.length === 2 && g2.best.abates.lobo === 30, 'companheiros e bestiário vão no save'); }
// --- história unificada: o prólogo antigo não aparece mais, só a abertura da campanha
{ const g = newGame(99); rodar(g, 2); const tit = [g.carta, ...(g.cartaFila || [])].filter(Boolean).map((c) => c.titulo);
  ok(!tit.includes('A Ilha Esquecida') && !tit.includes('Antes que Cheguem'), 'o prólogo antigo não briga mais com a campanha');
  ok(g.mi.marcos.o_urso_corvino === 'feito' && g.mi.marcos.a_ultima_batalha === 'feito', 'capítulos antigos repetidos saem da lista'); }
console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTodos os testes da v4.1 passaram'); process.exit(falhas ? 1 : 0);
