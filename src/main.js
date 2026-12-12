import { msg as msgJogo } from './sim/game.js';
import { newGame, step, toSave, fromSave, dayOf, seasonOf, fmtHora, hourOf, xpParaNivel, dormir, SAVE_KEY, Ev, Mi, TIPOS, HKV } from './sim/game.js';
import { regionAt } from './sim/world.js';
import * as R from './sim/refugio.js';
import * as E from './sim/economia.js';
import * as S from './sim/soldados.js';
import * as B from './sim/barao.js';
import * as Magia from './sim/magia.js';
import * as Gu from './sim/guerra.js';
import * as Re from './sim/reinos.js';
import * as V from './sim/vilas.js';
import * as Cv from './sim/conversa.js';
import * as Vi from './sim/vida.js';
import * as Hb from './sim/habilidades.js';
import * as Cq from './sim/conquistas.js';
import * as Pt from './sim/pet.js';
import * as Be from './sim/bestiario.js';
import * as An from './sim/animais.js';
import * as Es from './sim/escudeiro.js';
import * as Fe from './sim/ferramentas.js';
import * as Lt from './sim/loot.js';
import * as Pe from './sim/pedidos.js';
import * as Ca from './sim/campanha.js';
import { CAH } from './sim/game.js';
import * as A from './audio.js';
import { proximoObjetivo } from './sim/objetivos.js';
import { carregarEventos, carregarFalas, carregarConteudo, carregarDicas } from './content.js';
import { drawWorld, renderMinimap, camera, TS } from './render/draw.js';
import { createInput } from './ui/input.js';
import { imgIcone } from './render/ui.js';
import { carregarComoJogar } from './content.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);
let vw = 0, vh = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  vw = innerWidth; vh = innerHeight;
  canvas.width = vw * dpr; canvas.height = vh * dpr;
  canvas.style.width = vw + 'px'; canvas.style.height = vh + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize); resize();

// ---------- jogo / save ----------
let game;
function carregar() {
  try { const s = localStorage.getItem(SAVE_KEY); if (s) return fromSave(JSON.parse(s)); } catch { /* save quebrado: começa de novo */ }
  return newGame(1337, { magro: true });
}
function salvar(aviso) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(toSave(game))); if (aviso) toast('Jogo salvo.'); } catch { toast('Não consegui salvar (sem espaço?).'); }
}
game = carregar();
carregarFalas().then((l) => B.definirFalas(l));
carregarConteudo().then((c) => { Mi.definirConteudo(c); if (painelAberto) abrir(painelAberto); });
let listaEventos = [];
carregarEventos().then((l) => { listaEventos = l; Ev.definirLista(game, l); });
const input = createInput();

// ---------- toast ----------
let toastT = 0;
function toast(msg) { const e = $('toast'); e.textContent = msg; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 4200); }

// ---------- painel (Mapa / Construir / Como jogar / Menu) ----------
let painelAberto = null, mapaBase = null;
const abas = ['inicio', 'mapa', 'reino', 'exercito', 'habilidades', 'conquistas', 'caca', 'pedidos', 'equipamento', 'ajudantes', 'guerra', 'barao', 'caminho', 'missoes', 'mochila', 'construir', 'como', 'menu'];
function abrir(aba) {
  painelAberto = aba; $('painel').classList.add('on');
  for (const a of abas) { $('aba-' + a).classList.toggle('sel', a === aba); $('tab-' + a).hidden = a !== aba; }
  $('painel-titulo').textContent = TITULOS[aba] || ''; $('voltar').hidden = aba === 'inicio';
  if (aba === 'inicio') montaInicio();
  if (aba === 'mapa') desenharMapa();
  if (aba === 'construir') listaConstrucoes();
  if (aba === 'reino') telaReino();
  if (aba === 'exercito') telaExercito();
  if (aba === 'habilidades') telaHabilidades();
  if (aba === 'conquistas') telaConquistas();
  if (aba === 'caca') telaCaca();
  if (aba === 'ajudantes') telaAjudantes();
  if (aba === 'equipamento') telaEquipamento();
  if (aba === 'pedidos') telaPedidos();
  if (aba === 'barao') telaBarao();
  if (aba === 'guerra') telaGuerra();
  if (aba === 'caminho') telaCaminho();
  if (aba === 'missoes') telaMissoes();
  if (aba === 'mochila') telaMochila();
  if (aba === 'menu') $('btn-restaurar').hidden = !localStorage.getItem(SAVE_KEY + '-backup');
  if (aba === 'menu') $('menu-info').textContent = `Dia ${dayOf(game)} · semente ${game.seed} · mortes ${game.mortes}`;
}
const TITULOS = { inicio: 'Menu', mapa: 'Mapa', reino: 'Povo e impostos', exercito: 'Soldados', habilidades: 'Habilidades', conquistas: 'Conquistas', caca: 'Caça e companheiro', ajudantes: 'Ajudantes e ferramentas', equipamento: 'Equipamento', pedidos: 'Pedidos das vilas', guerra: 'Guerra', barao: 'Inimigos', caminho: 'Objetivos e história', missoes: 'Missões', mochila: 'Mochila', construir: 'Construir', como: 'Ajuda', menu: 'Opções' };
const TILES = [
  ['construir', '🏰', 'Construir', 'Casas, fazendas, quartel, muros e torres.'],
  ['reino', '👥', 'Povo e impostos', 'Quantas pessoas, quem trabalha onde, comida e impostos.'],
  ['exercito', '⚔️', 'Soldados', 'Contrate e melhore soldados. Eles seguem você na batalha.'],
  ['pedidos', '📜', 'Pedidos das vilas', 'Missões com prêmio em ouro, experiência e fama.'],
  ['equipamento', '🗡️', 'Equipamento', 'Itens de baús e chefes: arma, armadura e amuleto.'],
  ['ajudantes', '🧑‍🌾', 'Ajudantes e ferramentas', 'Escudeiro, bois, machado e picareta.'],
  ['caca', '🐕', 'Caça e companheiro', 'Seu cão, a caçada do dia, o bestiário e o Abismo.'],
  ['conquistas', '🏆', 'Conquistas', 'Metas que dão ouro e experiência.'],
  ['habilidades', '⭐', 'Habilidades', 'Gaste pontos para ficar mais forte.'],
  ['missoes', '📜', 'Missões', 'Trabalhos que dão ouro, itens e experiência.'],
  ['mochila', '🎒', 'Mochila', 'Armas, armaduras e poções.'],
  ['mapa', '🗺️', 'Mapa', 'Onde você está e onde estão os inimigos.'],
  ['guerra', '🚩', 'Guerra', 'Leve seu exército contra o reino inimigo.'],
  ['barao', '👑', 'Inimigos', 'O que o Barão faz e quanto poder ele tem.'],
  ['caminho', '🧭', 'Objetivos', 'O que fazer agora e a história.'],
  ['como', '❓', 'Ajuda', 'Como jogar, em poucas linhas.'],
  ['menu', '⚙️', 'Opções', 'Salvar, jogo novo.'],
];
function montaInicio() {
  const box = $('inicio-grade'); box.innerHTML = '';
  for (const [id, ic, nome, desc] of TILES) { const b = el('button', '', `<span class="t-ic">${ic}</span><b>${nome}</b><span class="d">${desc}</span>`); b.addEventListener('click', () => abrir(id)); box.appendChild(b); }
  if (document.documentElement.requestFullscreen) { const b = el('button', '', `<span class="t-ic">⛶</span><b>Tela cheia</b><span class="d">Esconde a barra do navegador.</span>`); b.addEventListener('click', () => { telaCheia(); fechar(); }); box.appendChild(b); }
}
function fechar() { painelAberto = null; $('painel').classList.remove('on'); }
for (const a of abas) $('aba-' + a).addEventListener('click', () => abrir(a));
$('btn-hamb').addEventListener('click', () => abrir('inicio'));
$('voltar').addEventListener('click', () => abrir('inicio'));
document.querySelectorAll('#cmd [data-o]').forEach((b) => b.addEventListener('click', () => { S.darOrdem(game, b.dataset.o); toast(`Ordem: ${S.NOME_ORDEM[game.ordem]}. ${S.DESC_ORDEM[game.ordem]}`); }));
$('cmd-rec').addEventListener('click', () => abrir('exercito'));
$('btn-cavalo').addEventListener('click', () => { const er = Vi.cavalo(game).tem ? Vi.alternaCavalo(game, msgJogo) : Vi.comprarCavalo(game, msgJogo); if (er) toast(er); });
$('btn-falar').addEventListener('click', () => { const n = $('btn-falar')._npc; if (n) Cv.falar(game, n); });
$('btn-aliar').addEventListener('click', () => { const e = V.aliar(game, $('btn-aliar').dataset.id, (g, t) => toast(t)); if (e) toast(e); });
$('btn-vitoria-ok').addEventListener('click', () => { game.vitoria = false; game.vitoriaVista = true; });
$('fechar').addEventListener('click', fechar);
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'escape') { if (colocando) sairColocar(); else painelAberto ? fechar() : abrir('inicio'); }
  if (k === 'm') painelAberto === 'mapa' ? fechar() : abrir('mapa');
  if (k === 'b') painelAberto === 'construir' ? fechar() : abrir('construir');
  if (k === 'r') painelAberto === 'reino' ? fechar() : abrir('reino');
  if (k === 'g') painelAberto === 'guerra' ? fechar() : abrir('guerra');
  if (k === 'c') painelAberto === 'caminho' ? fechar() : abrir('caminho');
  if (k === 'v') painelAberto === 'barao' ? fechar() : abrir('barao');
  if (k === 'q') painelAberto === 'missoes' ? fechar() : abrir('missoes');
  if (k === 'i') painelAberto === 'mochila' ? fechar() : abrir('mochila');
  if (k === 'x') painelAberto === 'exercito' ? fechar() : abrir('exercito');
  if (k === 'o' && game.soldados.length) { const i = (S.ORDENS.indexOf(game.ordem) + 1) % S.ORDENS.length; S.darOrdem(game, S.ORDENS[i]); toast('Ordem: ' + S.NOME_ORDEM[game.ordem]); }
  if (k === 'enter' && colocando) confirmarColocar();
  if (k === 'h') { const er = Vi.alternaCavalo(game, msgJogo); if (er) toast(er); }
});

function desenharMapa() {
  const c = $('mapa-canvas'); const s = Math.min(innerWidth - 40, innerHeight - 200, 560);
  c.width = c.height = s; c.style.width = c.style.height = s + 'px';
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  mapaBase = mapaBase || renderMinimap(game);
  x.drawImage(mapaBase, 0, 0, s, s);
  { const fog = fogCanvas(); if (fog) { x.imageSmoothingEnabled = true; x.drawImage(fog, 0, 0, s, s); x.imageSmoothingEnabled = false; } }   // v4: névoa no que não foi explorado
  const k = s / game.world.w;
  const visto = (wx, wy) => { const E = game.explor; return !E || !!E.d[Math.floor(wy / 5) * E.w + Math.floor(wx / 5)]; };
  x.font = `bold ${Math.max(10, s / 48)}px Georgia`; x.textAlign = 'center';
  for (const r of game.world.regioes) {
    if (r.x < 0) continue;
    x.fillStyle = r.cor; x.strokeStyle = '#000'; x.lineWidth = 3;
    { const w = x.measureText(r.nome).width / 2 + 3, lx = Math.min(Math.max(r.x * k, w), s - w); x.strokeText(r.nome, lx, r.y * k - 6); x.fillText(r.nome, lx, r.y * k - 6); }
    x.beginPath(); x.arc(r.x * k, r.y * k, 3, 0, 7); x.fill();
  }
  for (const r of game.magia.ruinas) if (r.vista && !r.usada) { x.fillStyle = '#c9a8ff'; x.beginPath(); x.moveTo(r.x * k, r.y * k - 5); x.lineTo(r.x * k + 4, r.y * k + 3); x.lineTo(r.x * k - 4, r.y * k + 3); x.fill(); }
  for (const l of (game.masm && game.masm.lista) || []) if (l.vista) { const f = !l.abismo && game.masm.feitas.includes(l.id); x.fillStyle = l.abismo ? '#b8a6ff' : f ? '#6a6a6a' : '#ff5a3a'; x.strokeStyle = '#000'; x.lineWidth = 1.5; x.beginPath(); x.arc(l.x * k, l.y * k, 5, Math.PI, 0); x.lineTo(l.x * k + 5, l.y * k + 4); x.lineTo(l.x * k - 5, l.y * k + 4); x.closePath(); x.fill(); x.stroke(); }
  { const p = game.porto; x.fillStyle = p.derrotado ? '#ffd24a' : '#fff'; x.strokeStyle = '#000'; x.lineWidth = 1; x.beginPath(); x.arc(p.x * k, p.y * k, 5, 0, 7); x.fill(); x.stroke(); }
  for (const r of game.reinos) { if (!visto(r.x, r.y)) continue; x.fillStyle = r.derrotado ? '#777' : Re.def(r.id).cor; x.strokeStyle = '#000'; x.lineWidth = 1.5; x.fillRect(r.x * k - 6, r.y * k - 6, 12, 12); x.strokeRect(r.x * k - 6, r.y * k - 6, 12, 12); x.font = 'bold 10px Georgia'; x.fillStyle = '#fff'; const w = x.measureText(r.nome).width / 2 + 3, lx = Math.min(Math.max(r.x * k, w), s - w); x.strokeText(r.nome, lx, r.y * k + 20); x.fillText(r.nome, lx, r.y * k + 20); }
  for (const b of game.baus) { if (b.aberto || !b.revelado) continue; x.fillStyle = '#ffd24a'; x.strokeStyle = '#000'; x.lineWidth = 1; x.fillRect(b.x * k - 3, b.y * k - 3, 6, 6); x.strokeRect(b.x * k - 3, b.y * k - 3, 6, 6); }
  for (const v of game.vilas) { if (!visto(v.x, v.y)) continue; x.fillStyle = v.estado === 'hostil' ? '#ff4a3a' : v.estado === 'neutra' ? '#f0f0f0' : '#5ad05a'; x.beginPath(); x.arc(v.x * k, v.y * k, 3.5, 0, 7); x.fill(); x.strokeStyle = '#000'; x.lineWidth = 1; x.stroke(); }
  for (const p of game.barao.postos) { if (!visto(p.x, p.y)) continue; x.fillStyle = p.tomado ? '#3a6ae0' : '#d03030'; x.fillRect(p.x * k - 4, p.y * k - 4, 8, 8); x.strokeStyle = '#000'; x.lineWidth = 1; x.strokeRect(p.x * k - 4, p.y * k - 4, 8, 8); }
  for (const e of game.ents) if (e.partida && e.hp > 0) { x.fillStyle = '#ff5a3a'; x.beginPath(); x.arc(e.x * k, e.y * k, 2.5, 0, 7); x.fill(); }
  for (const [a, cor, nome] of [[game.alvoCamp, '#ffd24a', 'Objetivo'], [game.sur && game.sur.alvo, '#ffffff', 'Estrela caída']]) {
    if (!a) continue; x.font = 'bold 20px sans-serif'; x.textAlign = 'center'; x.lineWidth = 3; x.strokeStyle = '#000'; x.fillStyle = cor; x.strokeText('★', a.x * k, a.y * k + 7); x.fillText('★', a.x * k, a.y * k + 7);
    x.font = 'bold 11px Georgia'; const t = a.nome || nome; x.strokeText(t, a.x * k, a.y * k + 20); x.fillText(t, a.x * k, a.y * k + 20); }
  x.fillStyle = '#fff'; x.strokeStyle = '#e03030'; x.lineWidth = 3;
  x.beginPath(); x.arc(game.king.x * k, game.king.y * k, 5, 0, 7); x.fill(); x.stroke();
}

$('btn-salvar').addEventListener('click', () => salvar(true));
function novoJogo() { try { const atual = localStorage.getItem(SAVE_KEY); if (atual) localStorage.setItem(SAVE_KEY + '-backup', atual); } catch { /* sem espaço: segue sem backup */ } localStorage.removeItem(SAVE_KEY); game = newGame(1337, { magro: true }); Ev.definirLista(game, listaEventos); mapaBase = null; miniBase = null; colocando = null; fechar(); $('fim').hidden = true; toast('Novo jogo começado.'); }
$('btn-novo').addEventListener('click', () => { $('novo-confirma').hidden = !$('novo-confirma').hidden; $('novo-texto').value = ''; $('novo-ok').disabled = true; });
$('novo-texto').addEventListener('input', () => { $('novo-ok').disabled = $('novo-texto').value.trim().toUpperCase() !== 'APAGAR'; });
$('novo-ok').addEventListener('click', () => { if ($('novo-texto').value.trim().toUpperCase() !== 'APAGAR') return; $('novo-confirma').hidden = true; novoJogo(); toast('Campanha anterior guardada como backup no Menu.'); });
$('btn-restaurar').addEventListener('click', () => { try { const b = localStorage.getItem(SAVE_KEY + '-backup'); if (!b) return; const atual = localStorage.getItem(SAVE_KEY); localStorage.setItem(SAVE_KEY, b); if (atual) localStorage.setItem(SAVE_KEY + '-backup', atual); game = fromSave(JSON.parse(b)); Ev.definirLista(game, listaEventos); mapaBase = null; fechar(); $('fim').hidden = true; toast('Campanha anterior restaurada.'); } catch { toast('Não consegui restaurar.'); } });
$('btn-fim-novo').addEventListener('click', novoJogo);

// "Como jogar"
carregarComoJogar().then((c) => {
  const box = $('como-conteudo'); box.innerHTML = '';
  c.secoes.forEach((s, i) => {
    const d = document.createElement('details'); if (i === 0) d.open = true;
    const sm = document.createElement('summary'); sm.textContent = s.titulo; d.appendChild(sm);
    (s.paragrafos || []).forEach((p) => { const e = document.createElement('p'); e.textContent = p; d.appendChild(e); });
    if (s.dicas && s.dicas.length) { const u = document.createElement('ul'); u.className = 'dicas'; s.dicas.forEach((t) => { const l = document.createElement('li'); l.textContent = t; u.appendChild(l); }); d.appendChild(u); }
    box.appendChild(d);
  });
});

// ---------- reino (povo, trabalho, impostos, guerra, mercado) ----------
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
function moralTxt(m) { return m >= 70 ? 'ótima' : m >= 50 ? 'boa' : m >= 30 ? 'baixa' : 'péssima'; }
function telaReino() {
  const box = $('reino-conteudo'); const rolagem = box.parentElement.scrollTop; box.innerHTML = '';
  const cons = Math.ceil(game.pop * E.COME_POR_DIA * (game.guerra ? 1.3 : 1));
  const dias = cons ? Math.floor(game.estoque.comida / cons) : 99;
  const resumo = el('div', 'card', `<div class="info"><b>Povo</b>: ${game.pop} pessoas (${E.empregados(game)} trabalhando, ${E.ocioso(game)} livres) · moradias ${E.alojamento(game)}<div class="desc">Moral <b>${Math.round(game.moral)}</b> (${moralTxt(game.moral)}) — baixa corta a produção, péssima faz gente fugir.</div><div class="desc">Comida: ${game.estoque.comida} · o povo come ${cons}/dia · dá para <b>${dias}</b> dia(s).${dias <= 2 ? ' <span style="color:#ff7a6a">Perigo de fome!</span>' : ''}</div></div>`);
  box.appendChild(resumo);
  // relatório
  const rel = el('div', 'card', `<div class="info"><b>Relatório do dia ${game.relatorio.dia || '-'}</b><div class="desc">${game.relatorio.linhas.map((l) => '• ' + l).join('<br>')}</div></div>`); box.appendChild(rel);
  // trabalho
  box.appendChild(el('h3', 'sec', 'Quem trabalha onde'));
  const prod = E.produtores(game);
  if (!prod.length) box.appendChild(el('p', 'mini', 'Nenhum prédio de produção. Construa uma Fazenda, Serraria, Pedreira ou Mina.'));
  for (const b of prod) {
    const c = R.CATALOGO[b.tipo], v = c.trabalho;
    const card = el('div', 'card', `<div class="info"><b>${c.nome}</b> <span class="mini">(${NOMES[v.rec]}, ~${v.taxa}/pessoa/dia)</span><div class="desc">${b.trab || 0} de ${v.vagas} vagas${b.hp < b.hpMax * 0.5 ? ' · danificado: rende menos' : ''}</div></div>`);
    const menos = el('button', '', '−'), mais = el('button', '', '+');
    menos.addEventListener('click', () => { E.atribuir(game, b.id, -1); telaReino(); }); mais.addEventListener('click', () => { if (!E.atribuir(game, b.id, 1)) toast(E.ocioso(game) ? 'Sem vagas aqui.' : 'Ninguém livre. Construa casas para atrair gente.'); telaReino(); });
    card.appendChild(menos); card.appendChild(mais); box.appendChild(card);
  }
  // impostos
  box.appendChild(el('h3', 'sec', 'Impostos'));
  const im = el('div', 'card'); const info = el('div', 'info', `<b>${E.IMPOSTOS[game.imposto].nome}</b><div class="desc">${E.IMPOSTOS[game.imposto].ouro} ouro por pessoa por dia · moral ${E.IMPOSTOS[game.imposto].moral >= 0 ? '+' : ''}${E.IMPOSTOS[game.imposto].moral}/dia</div>`); im.appendChild(info);
  E.IMPOSTOS.forEach((_, i) => { const b = el('button', game.imposto === i ? 'sel' : '', String(i)); b.addEventListener('click', () => { E.definirImposto(game, i); telaReino(); }); im.appendChild(b); });
  box.appendChild(im);
  // economia de guerra
  box.appendChild(el('h3', 'sec', 'Economia de guerra'));
  const gu = el('div', 'card', `<div class="info"><b>${game.guerra ? 'LIGADA' : 'Desligada'}</b><div class="desc">Ligada: +25% de madeira, pedra e ferro, impostos +50%. Custa: o povo come 30% mais e a moral cai 4 por dia. Se a moral ou a comida acabar, ela colapsa.</div></div>`);
  const bg = el('button', game.guerra ? 'sel' : '', game.guerra ? 'Desligar' : 'Ligar'); bg.addEventListener('click', () => { const e = E.definirGuerra(game, !game.guerra); if (e) toast(e); telaReino(); }); gu.appendChild(bg); box.appendChild(gu);
  // festa (taverna)
  { const tv = game.constr.some((b) => b.tipo === 'taverna'); const card = el('div', 'card' + (tv ? '' : ' off'), `<div class="info"><b>🍻 Festa na taverna</b><div class="desc">${tv ? 'Dê uma festa: +15 de moral e +3 de fama. Intervalo de ' + E.FESTA_ESPERA + ' dias.' : 'Construa uma Taverna para dar festas.'}</div><div class="custo">${E.FESTA_CUSTO.ouro} ouro + ${E.FESTA_CUSTO.comida} comida</div></div>`);
    if (tv) { const b = el('button', '', 'Dar festa'); b.addEventListener('click', () => { const e = E.festa(game, dayOf(game), msgJogo); if (e) toast(e); else A.som('moeda'); telaReino(); }); card.appendChild(b); } box.appendChild(card); }
  // mercado
  box.appendChild(el('h3', 'sec', 'Mercado'));
  if (!E.mercado(game)) box.appendChild(el('p', 'mini', 'Construa um Mercado para comprar e vender recursos.'));
  else for (const r of ['madeira', 'pedra', 'comida', 'ferro']) {
    const card = el('div', 'card', `<div class="info"><b>${NOMES[r]}</b> <span class="mini">(você tem ${game.estoque[r]})</span><div class="desc">comprar ${E.precoCompra(game, r)} · vender ${E.precoVenda(game, r)} ouro cada</div></div>`);
    for (const [txt, fn, q] of [['Vender 10', E.vender, 10], ['Comprar 10', E.comprar, 10]]) { const b = el('button', '', txt); b.addEventListener('click', () => { const e = fn(game, r, q); if (e) toast(e); telaReino(); }); card.appendChild(b); }
    box.appendChild(card);
  }
  box.parentElement.scrollTop = rolagem;
}
function barra(p, cor) { return `<div class="pbar"><i style="width:${Math.round(Math.max(0, Math.min(1, p)) * 100)}%;background:${cor || '#d9b34a'}"></i></div>`; }
function telaCaminho() {
  const box = $('caminho-conteudo'); box.innerHTML = '';
  const o = proximoObjetivo(game, { dia: dayOf(game), estacao: seasonOf(game) });
  box.appendChild(el('div', 'card', `<div class="info"><div class="desc">Quatro trilhas livres, na ordem que você quiser. O Barão cresce o tempo todo, então nenhuma espera de graça.</div></div>`));
  for (const a of o.alertas) box.appendChild(el('div', 'card alerta', `<div class="info"><b>⚠ ${a.trilha}</b><div class="desc">${a.texto}</div></div>`));
  for (const t of o.trilhas) box.appendChild(el('div', 'card', `<div class="info"><b>${t.trilha}</b>${barra(t.prog)}<div class="desc">${t.texto}</div></div>`));
  box.appendChild(el('h3', 'sec', 'Capítulos da história'));
  for (const tr of Mi.TRILHAS) {
    const mc = Mi.marcoAtual(game, tr), total = Mi.marcosDaTrilha(tr).length; if (!total) continue;
    if (!mc) { box.appendChild(el('div', 'card', `<div class="info"><b>${tr.toUpperCase()}</b> ✔ ${total}/${total}<div class="desc">Trilha concluída.</div></div>`)); continue; }
    const aberto = game.mi.marcos[mc.id] === 'aberto';
    box.appendChild(el('div', 'card', `<div class="info"><b>${tr.toUpperCase()} · ${mc.titulo}</b> <span class="mini">${Mi.marcosFeitos(game, tr)}/${total}</span>${barra(Mi.marcosFeitos(game, tr) / total)}${aberto ? `<div class="desc">${mc.carta_abertura}</div>${mc.objetivos.map((ob) => `<div class="mini">• ${ob.texto} <i>${ob.dica}</i></div>`).join('')}` : '<div class="desc">Ainda não começou.</div>'}</div>`));
  }
}
const ALIAS_CONSTR = { torre: 'torre_vigia', mina: 'mina_ferro' };
function dicaConstr(id) { const i = Mi.infoConstrucao(ALIAS_CONSTR[id] || id); return i ? `<div class="mini">${i.dica_uso}</div>` : ''; }
function dicaUnid(id) { const i = Mi.infoUnidade(id); return i ? `<div class="mini">Forte: ${i.forca_texto} Fraco: ${i.fraqueza_texto}</div>` : ''; }
const RAR = { comum: '#cfc6b0', incomum: '#7fd36a', raro: '#6aa8ff', lendario: '#ffb347' };
const SLOT_NOME = { arma: 'Arma', armadura: 'Armadura', escudo: 'Escudo', amuleto: 'Amuleto' };
const hkMsg = { msg: (g, t) => toast(t) };
function telaMissoes() {
  const box = $('missoes-conteudo'); const rolagem = box.parentElement.scrollTop; box.innerHTML = '';
  const s = game.mi, lista = Mi.todasMissoes();
  if (!lista.length) { box.appendChild(el('div', 'card', '<div class="info">Carregando missões…</div>')); return; }
  box.appendChild(el('div', 'card', '<div class="info"><b>Quadro de missões</b><div class="desc">Até 3 ao mesmo tempo. Missões dão recursos, experiência, itens e reputação com as facções da ilha. As mais difíceis exigem nível maior. Morrer zera o progresso das que estão em andamento.</div></div>'));
  box.appendChild(el('h3', 'sec', `Em andamento (${s.ativas.length}/3)`));
  if (!s.ativas.length) box.appendChild(el('div', 'card', '<div class="info"><div class="desc">Nenhuma. Aceite uma abaixo.</div></div>'));
  for (const a of s.ativas) {
    const m = Mi.missao(a.id), p = Mi.progresso(game, a), d = Mi.personagem(m.dador);
    const partes = p.partes.map((x) => `<div class="mini">${x.ok ? '✔' : '•'} ${x.txt}</div>${barra(x.f, x.ok ? '#6fc34f' : '#d9b34a')}`).join('');
    const c = el('div', 'card', `<div class="info"><b>${m.titulo}</b> <span class="mini">${Mi.nomeRegiao(m.regiao)}</span><div class="desc">${m.objetivo}</div>${partes}${d ? `<div class="mini">Com ${d.nome}</div>` : ''}</div>`);
    if (p.pagar && !a.pago) { const b = el('button', '', 'Entregar'); b.addEventListener('click', () => { Mi.entregar(game, a.id, hkMsg); telaMissoes(); }); c.appendChild(b); }
    const x = el('button', 'perigo', 'Abandonar'); x.addEventListener('click', () => { Mi.abandonar(game, a.id); telaMissoes(); }); c.appendChild(x);
    box.appendChild(c);
  }
  const livres = Mi.disponiveis(game), abertas = livres.filter((m) => game.king.nivel >= Mi.NIVEL_MIN(m)), fechadas = livres.filter((m) => game.king.nivel < Mi.NIVEL_MIN(m));
  box.appendChild(el('h3', 'sec', `Disponíveis (${abertas.length})`));
  for (const m of abertas.sort((a, b) => a.dificuldade - b.dificuldade)) {
    const r = m.recompensa || {}, rec = ['ouro', 'madeira', 'pedra', 'ferro', 'comida', 'essencia'].filter((k) => r[k]).map((k) => `+${r[k]} ${k}`).join(' · '), it = r.item_id && Mi.item(r.item_id);
    const d = Mi.personagem(m.dador);
    const c = el('div', 'card', `<div class="info"><b>${m.titulo}</b> <span class="mini">${Mi.nomeRegiao(m.regiao)} · dificuldade ${m.dificuldade}</span><div class="desc">${m.texto}</div><div class="mini">${m.objetivo}${d ? ' — ' + d.nome : ''}</div><div class="custo">Recompensa: ${rec || 'reputação'}${it ? ' · ' + it.nome : ''}</div></div>`);
    const b = el('button', '', 'Aceitar'); b.disabled = s.ativas.length >= 3; b.addEventListener('click', () => { const e = Mi.aceitar(game, m.id, hkMsg); if (e) toast(e); telaMissoes(); }); c.appendChild(b); box.appendChild(c);
  }
  if (fechadas.length) { const menor = Math.min(...fechadas.map((m) => Mi.NIVEL_MIN(m))); box.appendChild(el('div', 'card off', `<div class="info"><b>${fechadas.length} missões trancadas</b><div class="desc">As próximas se abrem no nível ${menor}. Suba de nível lutando, explorando e cumprindo missões.</div></div>`)); }
  box.appendChild(el('div', 'card', `<div class="info"><div class="desc">Concluídas: ${s.feitas.length}/${lista.length}. Reputação: ${Object.entries(s.rep).map(([f, v]) => f + ' ' + v).join(' · ') || 'nenhuma ainda'}.</div></div>`));
  box.parentElement.scrollTop = rolagem;
}
function cardItem(i, extra) { return `<div class="info"><b style="color:${RAR[i.raridade] || '#fff'}">${i.nome}</b> <span class="mini">${SLOT_NOME[i.tipo] || 'Consumível'} · poder ${i.poder} · nível ${Mi.nivelItem(i)}</span><div class="desc">${i.descricao}</div>${extra || ''}</div>`; }
function telaMochila() {
  const box = $('mochila-conteudo'); const rolagem = box.parentElement.scrollTop; box.innerHTML = '';
  const s = game.mi, itens = Mi.todosItens();
  if (!itens.length) { box.appendChild(el('div', 'card', '<div class="info">Carregando itens…</div>')); return; }
  box.appendChild(el('div', 'card', `<div class="info"><b>Equipamento</b><div class="desc">Arma: mais dano · Armadura e escudo: reduzem o dano que você sofre · Amuleto: mais vida. Item de nível alto exige nível do rei maior. Seu nível: ${game.king.nivel}. Bônus atual: +${Mi.bonusDano(game)} dano, ${Math.round((1 - Mi.fatorDefesa(game)) * 100)}% menos dano sofrido.</div></div>`));
  for (const sl of Mi.SLOTS) {
    const i = Mi.item(s.eq[sl]);
    const c = el('div', 'card', i ? cardItem(i) : `<div class="info"><b>${SLOT_NOME[sl]}</b><div class="desc">Vazio.</div></div>`);
    if (i) { const b = el('button', '', 'Tirar'); b.addEventListener('click', () => { Mi.desequipar(game, sl); telaMochila(); }); c.appendChild(b); }
    box.appendChild(c);
  }
  box.appendChild(el('h3', 'sec', 'Na mochila'));
  const meus = Object.entries(s.inv).map(([id, n]) => [Mi.item(id), n]).filter(([i]) => i);
  if (!meus.length) box.appendChild(el('div', 'card', '<div class="info"><div class="desc">Vazia. Itens vêm de missões, da forja, da loja do mercado e de marcos da história.</div></div>'));
  for (const [i, n] of meus) {
    const eq = s.eq[i.tipo] === i.id;
    const c = el('div', 'card', cardItem(i, n > 1 ? `<div class="mini">x${n}</div>` : ''));
    if (i.tipo === 'consumivel') { const b = el('button', '', 'Usar'); b.addEventListener('click', () => { Mi.usar(game, i.id, hkMsg); telaMochila(); }); c.appendChild(b); }
    else if (!eq) { const b = el('button', '', 'Equipar'); b.addEventListener('click', () => { const e = Mi.equipar(game, i.id); if (e) toast(e); telaMochila(); }); c.appendChild(b); }
    else c.appendChild(el('span', 'mini', 'equipado'));
    box.appendChild(c);
  }
  const forja = game.constr.some((b) => b.tipo === 'forja'), mercado = game.constr.some((b) => b.tipo === 'mercado');
  for (const [origem, titulo, ok, aviso] of [['forja', 'Forja do reino', forja, 'Construa uma Forja para fabricar.'], ['loja', 'Loja do Mercado', mercado, 'Construa um Mercado para comprar.']]) {
    box.appendChild(el('h3', 'sec', titulo));
    if (!ok) { box.appendChild(el('div', 'card off', `<div class="info"><div class="desc">${aviso}</div></div>`)); continue; }
    for (const i of itens.filter((x) => x.origem === origem && !(origem === 'forja' && s.inv[x.id])).sort((a, b) => a.nivel - b.nivel).slice(0, 14)) {
      const trava = game.king.nivel < Mi.nivelItem(i);
      const custo = origem === 'forja' ? R.custoTexto(Mi.custoForja(i)) : Mi.precoLoja(i) + ' ouro';
      const c = el('div', 'card' + (trava ? ' off' : ''), cardItem(i, `<div class="custo">${custo}${trava ? ` · exige nível ${Mi.nivelItem(i)}` : ''}</div>`));
      const b = el('button', '', origem === 'forja' ? 'Forjar' : 'Comprar'); b.disabled = trava; b.addEventListener('click', () => { (origem === 'forja' ? Mi.forjar : Mi.comprar)(game, i.id, hkMsg); telaMochila(); }); c.appendChild(b); box.appendChild(c);
    }
  }
  box.parentElement.scrollTop = rolagem;
}
function telaGuerra() {
  const box = $('guerra-conteudo'); const rolagem = box.parentElement.scrollTop; box.innerHTML = '';
  const g = game, n = g.soldados.length, inv = g.invasao;
  const dist = Math.round(Math.hypot(g.king.x - g.porto.x, g.king.y - g.porto.y));
  box.appendChild(el('div', 'card', `<div class="info"><b>Sala de Guerra</b><div class="desc">O Porto Grilhão, ao nordeste, guarda o único farol que abre a Névoa. Derrote o Barão Gaerik de Valmont lá e depois os senhores de Karzan, Hrafnholm e Morvane (aba Guerra mostra onde estão) para dominar a ilha. Você está a ${dist} tiles dele.</div></div>`));
  const intel = g.inteligencia.tropas && dayOf(g) - g.inteligencia.dia <= 12 ? `Informação recente: ~${Math.round(g.inteligencia.tropas.soldado)} soldados, ~${Math.round(g.inteligencia.tropas.brutamontes)} brutamontes, fortificação nível ${g.barao.fortNivel}.` : 'Sem informação recente sobre a guarda dele. Capture um espião para saber.';
  box.appendChild(el('div', 'card', `<div class="info"><b>O que o espera</b><div class="desc">${intel} O Barão em pessoa é forte: leve soldados, cura e a melhor arma que tiver.</div></div>`));
  if (!inv) {
    box.appendChild(el('h3', 'sec', `Preparar a marcha (${n} soldados)`));
    for (const dias of Gu.DIAS_MARCHA) {
      const c = el('div', 'card');
      const motivo = Gu.podeMarchar(g, dias);
      c.innerHTML = `<div class="info"><b>${dias} dias de provisão</b><div class="desc">Leva ${n * 3 * dias} de comida do estoque. Enquanto marcha, o exército come da carroça e não do seu armazém.</div>${motivo ? `<div class="custo">${motivo}</div>` : ''}</div>`;
      const b = el('button', null, 'Marchar'); b.disabled = !!motivo;
      b.addEventListener('click', () => { const er = Gu.marchar(g, dias, { msg: (gg, t) => toast(t), darOrdem: S.darOrdem }); if (er) toast(er); telaGuerra(); });
      c.appendChild(b); box.appendChild(c);
    }
  } else {
    const diasRest = Math.floor(inv.comida / Math.max(1, n * 3));
    box.appendChild(el('div', 'card', `<div class="info"><b>Marcha em andamento</b>${barra(inv.comida / (inv.diasIniciais * n * 3 || 1), '#6fc34f')}<div class="desc">Provisões: ${inv.comida} (≈ ${diasRest} dia(s)). ${inv.fome ? '<b style="color:#ff7a6a">Soldados famintos!</b>' : 'O exército está alimentado.'}</div></div>`));
    const b = el('button', 'grande', 'Recolher exército'); b.addEventListener('click', () => { Gu.recolher(g, { msg: (gg, t) => toast(t), capacidade: R.capacidade }); telaGuerra(); });
    box.appendChild(b);
  }
  box.parentElement.scrollTop = rolagem;
}
function telaBarao() {
  const box = $('barao-conteudo'); const rolagem = box.parentElement.scrollTop; box.innerHTML = '';
  const b = game.barao, dia = dayOf(game);
  box.appendChild(el('div', 'card', `<div class="info"><b>Barão Gaerik de Valmont</b><div class="desc">Senhor do feudo ao nordeste e dono do Porto Grilhão, o único farol que abre a Névoa. Ele joga pelas mesmas regras que você: gasta o que tem, perde o que perde, e só sabe o que espionou.</div></div>`));
  box.appendChild(el('h3', 'sec', 'Seu nome no mundo'));
  box.appendChild(el('div', 'card', `<div class=\"info\"><b>Fama: ${Vi.famaTexto(game)} (${game.fama})</b><div class=\"desc\">Baús de tesouro abertos: ${Vi.abertos(game)}/${game.baus.length} · melhor combo: x${game.combo.melhor}. Assaltar viajantes derruba a fama e as vilas aliadas mandam menos; ajudar o povo sobe a fama.</div></div>`));
  box.appendChild(el('h3', 'sec', 'Outros reinos (todos querem derrubar você)'));
  for (const r of game.reinos) {
    const df = Re.def(r.id), dist = Math.round(Math.hypot(game.king.x - r.x, game.king.y - r.y));
    const st = r.derrotado ? '<span style="color:#7ab0ff">DERROTADO</span>' : `<span style="color:#ff7a6a">${r.raids} ataque(s) enviados · próximo por volta do dia ${Math.max(r.proximo, dayOf(game))}</span>`;
    box.appendChild(el('div', 'card', `<div class="info"><b style="color:${df.cor}">${r.nome}</b><div class="desc">${r.senhor}. Capital a ${dist} tiles (rumo ${df.dir}). Para derrotar: vá até a capital e mate o senhor dele.</div><div class="desc">${st}</div></div>`));
  }
  box.appendChild(el('h3', 'sec', 'Vilas'));
  box.appendChild(el('div', 'card', `<div class="info"><div class="desc">${game.vilas.filter((v) => v.estado === 'aliada' || v.estado === 'liberta').length} aliadas/libertadas (rendem comida e ouro por dia) · ${game.vilas.filter((v) => v.estado === 'neutra').length} neutras (chegue perto e aperte "Aliar-se", ${V.ALIAR_CUSTO} ouro) · ${game.vilas.filter((v) => v.estado === 'hostil').length} dominadas por bandidos (derrote a guarda para libertar).</div></div>`));
  box.appendChild(el('h3', 'sec', 'Barão: postos dele (vermelho no mapa)'));
  for (const p of b.postos) {
    const dist = Math.round(Math.hypot(game.king.x - p.x, game.king.y - p.y));
    const rend = Object.entries(p.renda).map(([r, v]) => `+${v} ${R.NOMES_REC[r].toLowerCase()}/dia`).join(', ');
    const st = p.tomado ? '<span style="color:#7ab0ff">Tomado por você</span>' : '<span style="color:#ff7a6a">Dominado pelo Barão</span>';
    box.appendChild(el('div', 'card', `<div class="info"><b>${p.nome}</b> · ${st}<div class="desc">${p.desc} Dá ao Barão ${rend}.</div><div class="custo">A ${dist} tiles de você. ${p.tomado ? '' : (p.ativo ? `Guarnição à vista: ${p.vivos}. Derrote todos e fique 4 segundos no centro para tomar.` : 'Chegue perto para ver a guarnição.')}</div></div>`));
  }
  box.appendChild(el('h3', 'sec', 'O que você sabe da força dele'));
  const idade = dia - game.inteligencia.dia;
  if (game.inteligencia.tropas && idade <= 12) {
    const t = game.inteligencia.tropas; const ruido = (n) => Math.max(0, Math.round(n * (0.85 + Math.random() * 0.3)));
    box.appendChild(el('div', 'card', `<div class="info"><div class="desc">Informação de ${idade} dia(s) atrás (aproximada):</div>${Object.entries(t).map(([k, v]) => `<div>~${ruido(v)} ${B.NOME_TROPA[k]}</div>`).join('')}<div class="desc">Fortificação nível ${b.fortNivel}. Renda: ${Object.entries(B.renda(b)).map(([r, v]) => `${v} ${r}`).join(', ')}/dia.</div></div>`));
  } else box.appendChild(el('div', 'card', '<div class="info"><div class="desc">Sem informação recente. Capturar um espião dele ou chegar perto de um posto mostra algo. Tome os postos dele para cortar a renda: sem ouro e comida, ele não cresce.</div></div>'));
  box.appendChild(el('h3', 'sec', 'Notícias'));
  box.appendChild(el('div', 'card', `<div class="info">${b.noticias.length ? b.noticias.slice(0, 12).map((n) => `<div>Dia ${n.dia}: ${n.txt}</div>`).join('') : '<div class="desc">Nada ainda.</div>'}</div>`));
  box.parentElement.scrollTop = rolagem;
}
function telaPedidos() {
  const box = $('pedidos-conteudo'); box.innerHTML = ''; const P = game.pedidos;
  box.appendChild(el('div', 'card', `<div class="info"><b>Pedidos das vilas</b> · feitos: ${P.feitos}<div class="desc">Vilas aliadas ou libertadas oferecem um pedido novo por dia. Chegue perto de uma vila para ver o dela. Você pode ter ${Pe.MAX_ATIVOS} ao mesmo tempo.</div></div>`));
  box.appendChild(el('h3', 'sec', `Seus pedidos (${P.ativos.length}/${Pe.MAX_ATIVOS})`));
  if (!P.ativos.length) box.appendChild(el('div', 'card', '<div class="info"><div class="desc">Nenhum. Vá até uma vila aliada.</div></div>'));
  for (const p of P.ativos) {
    const card = el('div', 'card', `<div class="info"><b>📜 ${p.titulo}</b> <span class="mini">${p.prog}/${p.meta}</span><div class="desc">${p.texto}</div><div class="custo">Prêmio: ${p.premio.ouro} ouro · ${p.premio.xp} xp · ${p.premio.fama} fama</div></div>`);
    if (p.tipo === 'entrega') { const b = el('button', '', 'Entregar'); b.addEventListener('click', () => { const e = Pe.entregar(game, p.id, HKV); if (e) toast(e); telaPedidos(); }); card.appendChild(b); }
    const b2 = el('button', '', 'Abandonar'); b2.addEventListener('click', () => { Pe.abandonar(game, p.id); telaPedidos(); }); card.appendChild(b2); box.appendChild(card);
  }
  box.appendChild(el('h3', 'sec', 'Oferecidos aqui perto'));
  const of = Pe.ofertasPerto(game);
  if (!of.length) box.appendChild(el('div', 'card', '<div class="info"><div class="desc">Nenhuma vila aliada por perto com pedido novo hoje.</div></div>'));
  for (const o of of) {
    const card = el('div', 'card', `<div class="info"><b>${o.titulo}</b><div class="desc">${o.texto}</div><div class="custo">Prêmio: ${o.premio.ouro} ouro · ${o.premio.xp} xp · ${o.premio.fama} fama</div></div>`);
    const b = el('button', '', 'Aceitar'); b.addEventListener('click', () => { const e = Pe.aceitar(game, o, msgJogo); if (e) toast(e); telaPedidos(); }); card.appendChild(b); box.appendChild(card);
  }
}
function telaEquipamento() {
  const box = $('equipamento-conteudo'); box.innerHTML = ''; const lo = game.loot, b = Lt.bonus(game);
  const resumo = Object.entries(b).filter(([, v]) => v).map(([id, v]) => Lt.AFIXOS[id].txt(v)).join(' · ') || 'nenhum bônus ainda';
  box.appendChild(el('div', 'card', `<div class="info"><b>Seu equipamento</b><div class="desc">Itens caem de baús, chefes e, raramente, de inimigos. Bônus atuais: ${resumo}.</div></div>`));
  for (const [slot, S] of Object.entries(Lt.SLOTS)) {
    const it = lo.eq[slot], R = it ? Lt.RARIDADES[it.raridade] : null;
    const card = el('div', 'card', `<div class="info"><b>${S.icone} ${S.nome}</b>: ${it ? `<span style="color:${R.cor}">${it.nome}</span> <span class="mini">${R.nome}</span><div class="desc">${Lt.textoItem(it)}</div>` : '<span class="mini">vazio</span>'}</div>`);
    if (it) { const bt = el('button', '', 'Tirar'); bt.addEventListener('click', () => { const e = Lt.desequipar(game, slot); if (e) toast(e); telaEquipamento(); }); card.appendChild(bt); }
    box.appendChild(card);
  }
  box.appendChild(el('h3', 'sec', `Mochila de itens (${lo.inv.length}/24)`));
  if (!lo.inv.length) box.appendChild(el('div', 'card', '<div class="info"><div class="desc">Vazia. Abra baús e derrote chefes para achar itens.</div></div>'));
  for (const it of [...lo.inv].sort((p, q) => Lt.RARIDADES[q.raridade].n - Lt.RARIDADES[p.raridade].n)) {
    const R = Lt.RARIDADES[it.raridade], S = Lt.SLOTS[it.slot];
    const card = el('div', 'card', `<div class="info"><b style="color:${R.cor}">${it.nome}</b> <span class="mini">${R.nome} · ${S.nome}</span><div class="desc">${Lt.textoItem(it)}</div></div>`);
    const be = el('button', '', 'Equipar'); be.addEventListener('click', () => { Lt.equipar(game, it.id); A.som('clique'); telaEquipamento(); }); card.appendChild(be);
    const bv = el('button', '', 'Vender'); bv.addEventListener('click', () => { const v = Lt.vender(game, it.id); toast(`Vendido por ${v} de ouro.`); A.som('moeda'); telaEquipamento(); }); card.appendChild(bv);
    box.appendChild(card);
  }
}
function telaAjudantes() {
  const box = $('ajudantes-conteudo'); box.innerHTML = ''; const k = game.king;
  box.appendChild(el('h3', 'sec', 'Ferramentas'));
  box.appendChild(el('div', 'card', `<div class="info"><div class="desc">Sem ferramenta você coleta devagar, e a montanha (ferro) exige picareta. Feitas com material do estoque do refúgio.</div></div>`));
  for (const [id, F] of Object.entries(Fe.FERRAM)) {
    const p = Fe.proxima(game, id), atual = Fe.nivel(game, id) ? F.niveis[Fe.nivel(game, id)].nome : 'só com as mãos';
    const card = el('div', 'card' + (p ? '' : ' off'), `<div class="info"><b>${F.icone} ${F.nome}</b> <span class="mini">tem: ${atual}</span>${p ? `<div class="desc">${p.nome}: ${p.desc}</div><div class="custo">${R.custoTexto(p.custo)}</div>` : '<div class="desc">No melhor nível.</div>'}</div>`);
    if (p) { const b = el('button', '', 'Fazer'); b.addEventListener('click', () => { const e = Fe.fazer(game, id); toast(e || p.nome + ' pronto!'); if (!e) A.som('construir'); telaAjudantes(); }); card.appendChild(b); }
    box.appendChild(card);
  }
  box.appendChild(el('h3', 'sec', 'Escudeiro'));
  const es = game.escudeiro;
  if (!es) box.appendChild(el('div', 'card', '<div class="info"><div class="desc">Você ainda não tem um escudeiro.</div></div>'));
  else {
    box.appendChild(el('div', 'card', `<div class="info"><b>${es.nome}</b> (nível ${es.nivel}, vida ${Math.round(es.hp)}/${es.hpMax}${es.caido > 0 ? ', caído' : ''}) · ordem atual: <b>${Es.ORDENS[es.ordem].nome}</b><div class="desc">Seu ajudante de confiança. Dê uma ordem e ele cumpre sozinho. Ele também luta contra quem chegar perto.</div></div>`));
    for (const [id, O] of Object.entries(Es.ORDENS)) {
      const card = el('div', 'card' + (es.ordem === id ? ' sel' : ''), `<div class="info"><b>${O.icone} ${O.nome}</b><div class="desc">${O.desc}</div></div>`);
      const b = el('button', es.ordem === id ? 'sel' : '', es.ordem === id ? 'Em andamento' : 'Mandar'); b.addEventListener('click', () => { Es.dar(game, id); toast(`${es.nome}: ${O.nome}.`); telaAjudantes(); }); card.appendChild(b); box.appendChild(card);
    }
  }
  box.appendChild(el('h3', 'sec', 'Camponeses que seguem você'));
  const ns = An.seguidores(game).length;
  const cs = el('div', 'card', `<div class="info"><b>🧑‍🌾 Seguindo (${ns}/${An.SEG_MAX})</b><div class="desc">Chegue perto de um camponês e chame. Ele anda com você e ajuda a carregar (+${An.SEG_CARGA} cada). Dá para conversar com eles pelo botão 💬.</div></div>`);
  const bs = el('button', '', 'Chamar camponês'); bs.addEventListener('click', () => { const e = An.chamarSeguidor(game, msgJogo); if (e) toast(e); telaAjudantes(); }); cs.appendChild(bs);
  const bd = el('button', '', 'Dispensar todos'); bd.addEventListener('click', () => { An.dispensar(game); telaAjudantes(); }); cs.appendChild(bd); box.appendChild(cs);
  box.appendChild(el('h3', 'sec', 'Cavalo'));
  const cvl = Vi.cavalo(game);
  if (!cvl.tem) box.appendChild(el('div', 'card', `<div class="info"><div class="desc">Você ainda não tem cavalo. Compre um numa vila aliada (${Vi.CAVALO_CUSTO} de ouro) e depois escolha aqui se ele será de carga ou de guerra.</div></div>`));
  else for (const [id, C] of Object.entries(Vi.CAV_TIPOS)) {
    const card = el('div', 'card' + (cvl.tipo === id ? ' sel' : ''), `<div class="info"><b>🐎 ${C.nome}</b><div class="desc">${C.desc}</div><div class="custo">${C.custo} de ouro</div></div>`);
    const bc = el('button', cvl.tipo === id ? 'sel' : '', cvl.tipo === id ? 'Atual' : 'Escolher'); bc.addEventListener('click', () => { const e = Vi.trocaCavalo(game, id, msgJogo); if (e) toast(e); telaAjudantes(); }); card.appendChild(bc); box.appendChild(card);
  }
  box.appendChild(el('h3', 'sec', 'Bois de carga'));
  const n = (game.animais || []).length;
  const card = el('div', 'card', `<div class="info"><b>🐂 Bois (${n}/${An.BOI_MAX})</b><div class="desc">Cada boi por perto aumenta sua mochila em +${An.BOI_CARGA}. Compre no refúgio ou numa vila aliada. Mochila agora: ${R.cargaMax(game)}.</div><div class="custo">${An.BOI_CUSTO} de ouro</div></div>`);
  const b = el('button', '', 'Comprar boi'); b.addEventListener('click', () => { const e = An.comprarBoi(game, msgJogo, R.dentroDoRefugio(game, k.x, k.y)); if (e) toast(e); else A.som('moeda'); telaAjudantes(); }); card.appendChild(b); box.appendChild(card);
}
function telaConquistas() {
  const box = $('conquistas-conteudo'); box.innerHTML = '';
  box.appendChild(el('div', 'card', `<div class="info"><b>${Cq.feitas(game)} de ${Cq.total} conquistas</b><div class="desc">Cada conquista dá ouro e experiência na hora.</div></div>`));
  for (const c of Cq.LISTA) { const f = game.conq && game.conq[c.id]; box.appendChild(el('div', 'card', `<div class="info"><b>${f ? '🏆' : '🔒'} ${c.nome}</b><div class="desc">${c.desc}${c.ouro || c.xp ? ` · Prêmio: ${c.ouro ? c.ouro + ' ouro ' : ''}${c.xp ? c.xp + ' xp' : ''}` : ''}</div></div>`)); }
}
// v4.1: companheiro, caçada do dia, bestiário e Abismo
function telaCaca() {
  const box = $('caca-conteudo'); box.innerHTML = ''; const p = game.pet, B = game.best, nomeT = (t) => (TIPOS[t] && TIPOS[t].nome) || t;
  if (p) {
    box.appendChild(el('h3', 'sec', 'Companheiro'));
    for (const id of Object.keys(Pt.PETS)) {
      const P = Pt.PETS[id], tem = p.tem.includes(id);
      const card = el('div', 'card', `<div class="info"><b>${id === 'neve' ? '🐺' : '🐕'} ${tem ? P.nome : '???'}${p.id === id ? ' · com você' : ''}</b><div class="desc">${tem ? P.desc : 'Derrote o Lobo Branco que às vezes aparece nas estradas.'}${p.id === id ? `<br>Vida ${Math.round(p.hp)}/${p.hpMax}${p.fora > 0 ? ' · voltando para o forte...' : ''} · ${p.abates} inimigos abatidos` : ''}</div></div>`);
      if (tem && p.id !== id) { const b = el('button', '', 'Levar'); b.addEventListener('click', () => { Pt.escolher(game, id); toast(P.nome + ' agora segue você.'); telaCaca(); }); card.appendChild(b); }
      box.appendChild(card);
    }
  }
  if (B) {
    box.appendChild(el('h3', 'sec', 'Caçada do dia'));
    const c = B.caca;
    box.appendChild(el('div', 'card', `<div class="info">${c ? `<b>${c.feita ? '✓ Cumprida' : `Abata ${c.alvo} ${nomeT(c.tipo)}`}</b><div class="desc">Progresso ${Math.min(c.n, c.alvo)}/${c.alvo} · Prêmio ${c.ouro} ouro e ${c.xp} xp. Uma nova caçada aparece todo amanhecer, de acordo com a região onde você está.</div>` : '<b>Nenhuma caçada ainda</b><div class="desc">A primeira aparece no amanhecer do dia 2.</div>'}<div class="desc">Caçadas cumpridas: ${B.feitas}</div></div>`));
    box.appendChild(el('h3', 'sec', 'Bestiário'));
    box.appendChild(el('div', 'card', `<div class="info"><div class="desc">Com ${Be.DEGRAUS.join(', ')} abates de um mesmo inimigo, você passa a causar +5%, +10% e +15% de dano nele, e ganha ouro.</div></div>`));
    const tipos = Object.keys(B.abates).sort((a, b) => B.abates[b] - B.abates[a]);
    if (!tipos.length) box.appendChild(el('div', 'card', '<div class="info"><div class="desc">Nenhum inimigo abatido ainda.</div></div>'));
    for (const t of tipos) { const n = B.abates[t], gr = Be.grau(game, t), prox = Be.DEGRAUS[gr];
      box.appendChild(el('div', 'card', `<div class="info"><b>${'★'.repeat(gr)}${'☆'.repeat(3 - gr)} ${nomeT(t)}</b><div class="desc">${n} abatidos${gr ? ` · +${5 * gr}% de dano` : ''}${prox ? ` · próximo degrau: ${prox}` : ' · domínio completo'}</div></div>`)); }
  }
  if (game.masm) { const ab = game.masm.lista.find((l) => l.abismo);
    box.appendChild(el('h3', 'sec', 'Abismo da Névoa'));
    box.appendChild(el('div', 'card', `<div class="info"><b>Recorde: andar ${game.masm.rec || 0}</b><div class="desc">${ab && ab.vista ? 'Fica nas Planícies de Trigo.' : 'Ainda não encontrado. Dizem que fica nas Planícies de Trigo.'} A partir do nível 10. Andares sem fim, cada um mais forte; a cada 5 andares, um guardião e um item raro. Saia de perto para parar e levar o prêmio.</div></div>`)); }
}
function telaHabilidades() {
  const box = $('habilidades-conteudo'); box.innerHTML = ''; const k = game.king; const h = Hb.hab(game);
  box.appendChild(el('div', 'card', `<div class="info"><b>Nível ${k.nivel} · ${Hb.pontosLivres(game)} ponto(s) para gastar</b><div class="desc">Cada nível que você sobe dá 1 ponto. Mate inimigos, abra baús e salve viajantes para subir.</div></div>`));
  for (const [id, H] of Object.entries(Hb.HAB)) {
    const card = el('div', 'card', `<div class="info"><b>${H.icone} ${H.nome} (${h[id]}/${H.max})</b><div class="desc">${H.desc}</div></div>`);
    const b = el('button', '', '+1'); b.addEventListener('click', () => { const e = Hb.gastar(game, id); if (e) toast(e); else toast(H.nome + ' aumentou.'); telaHabilidades(); }); card.appendChild(b); box.appendChild(card);
  }
}
function telaExercito() {
  const box = $('exercito-conteudo'); const rolagem = box.parentElement.scrollTop; box.innerHTML = '';
  const cap = S.quartelCap(game);
  box.appendChild(el('div', 'card', `<div class="info"><b>Seus soldados</b>: ${game.soldados.length} de ${cap + S.ALOJA_FORTE_SOL} vagas (o forte aloja ${S.ALOJA_FORTE_SOL}, cada quartel +${S.ALOJA_QUARTEL}) · camponeses livres para virar soldado: ${E.ocioso(game)}<div class="desc"><b>Como usar:</b> toque em Recrutar (abaixo). O soldado aparece no forte e passa a te seguir. Os botões na parte de baixo da tela mandam: Seguir, Parar, Atacar ou Recuar.</div><div class="desc">Cada soldado come ${S.COME_SOLDADO} de comida por dia. Soldado que morre não volta; os feridos se curam dentro do refúgio.</div></div>`));
  box.appendChild(el('h3', 'sec', 'Ordem atual: ' + S.NOME_ORDEM[game.ordem]));
  const ord = el('div', 'card'); ord.appendChild(el('div', 'info', `<div class="desc">${S.DESC_ORDEM[game.ordem]} (tecla O troca de ordem)</div>`));
  S.ORDENS.forEach((o) => { const b = el('button', game.ordem === o ? 'sel' : '', S.NOME_ORDEM[o]); b.addEventListener('click', () => { S.darOrdem(game, o); telaExercito(); }); ord.appendChild(b); });
  ord.style.flexWrap = 'wrap'; box.appendChild(ord);
  box.appendChild(el('h3', 'sec', 'Recrutar'));
  for (const [id, t] of Object.entries(S.TIPOS_SOL)) {
    const motivo = S.motivoNaoRecruta(game, id);
    const card = el('div', 'card' + (motivo ? ' off' : ''), `<div class="info"><b>${t.nome}</b> <span class="mini">vida ${t.hp} · dano ${t.dano}${t.ranged ? ' · à distância' : ''}</span><div class="desc">${t.desc}</div>${dicaUnid(id)}<div class="custo">${R.custoTexto(t.custo)} + 1 camponês${motivo ? ` <span class="falta">· ${motivo}</span>` : ''}</div></div>`);
    const b = el('button', '', 'Recrutar'); b.addEventListener('click', () => { const e = S.recrutar(game, id); if (e) toast(e); else toast(t.nome + ' recrutado.'); telaExercito(); });
    card.appendChild(b); box.appendChild(card);
  }
  box.appendChild(el('h3', 'sec', 'Forja: equipamento'));
  for (const [que, nome] of [['arma', 'Armas'], ['armadura', 'Armaduras']]) {
    const n = game.equip[que];
    const card = el('div', 'card', `<div class="info"><b>${nome}: ${S.NOME_EQUIP[que][n]}</b> <span class="mini">nível ${n}/${S.EQUIP_MAX}</span><div class="desc">${que === 'arma' ? '+15% de dano dos soldados e +3 de dano do rei por nível.' : '+12% de vida dos soldados e +8 de vida do rei por nível.'}</div>${n < S.EQUIP_MAX ? `<div class="custo">Próximo: ${S.NOME_EQUIP[que][n + 1]} — ${R.custoTexto(S.custoEquip(que, n))}</div>` : ''}</div>`);
    if (n < S.EQUIP_MAX) { const b = el('button', '', 'Melhorar'); b.addEventListener('click', () => { const e = S.melhorar(game, que); toast(e || 'Equipamento melhorado.'); telaExercito(); }); card.appendChild(b); }
    box.appendChild(card);
  }
  if (game.soldados.length) {
    box.appendChild(el('h3', 'sec', 'Seus soldados'));
    box.appendChild(el('div', 'card', `<div class="info">${game.soldados.map((s) => `${S.TIPOS_SOL[s.tipo].nome} nv${s.nivel} · vida ${Math.ceil(s.hp)}/${s.hpMax}`).join('<br>')}</div>`));
  }
  box.parentElement.scrollTop = rolagem;
}
const NOMES = { madeira: 'Madeira', pedra: 'Pedra', comida: 'Comida', ferro: 'Ferro', ouro: 'Ouro' };

// ---------- construir ----------
let colocando = null;   // { tipo, modo: 'construir' | 'demolir' }
function listaConstrucoes() {
  const box = $('constr-lista'); box.innerHTML = '';
  const aviso = document.createElement('p'); aviso.className = 'mini';
  aviso.textContent = `Estoque guardado no refúgio. Limite por recurso: ${R.capacidade(game)}. Você só constrói perto do forte.`; box.appendChild(aviso);
  for (const [id, c] of Object.entries(R.CATALOGO)) {
    if (c.unico) continue;
    const pode = R.podePagar(game, c.custo);
    const card = document.createElement('div'); card.className = 'card' + (pode ? '' : ' off');
    const custos = Object.entries(c.custo).map(([r, v]) => `<span class="${(game.estoque[r] || 0) >= v ? 'ok' : 'falta'}">${v} ${R.NOMES_REC[r].toLowerCase()}</span>`).join(' · ') || 'grátis';
    card.innerHTML = `<div class="info"><b>${c.nome}</b> <span class="mini">(${c.w}×${c.h})</span><div class="desc">${c.desc}</div>${dicaConstr(id)}<div class="custo">Custo: ${custos}</div></div>`;
    const b = document.createElement('button'); b.textContent = 'Construir';
    b.addEventListener('click', () => { if (!pode) { toast('Faltam recursos para ' + c.nome.toLowerCase() + '.'); return; } iniciarColocar(id, 'construir'); });
    card.appendChild(b); box.appendChild(card);
  }
  const dem = document.createElement('div'); dem.className = 'card';
  dem.innerHTML = '<div class="info"><b>Demolir</b><div class="desc">Derruba a construção à sua frente e devolve metade do material (proporcional à vida dela).</div></div>';
  const bd = document.createElement('button'); bd.textContent = 'Demolir'; bd.addEventListener('click', () => iniciarColocar('palicada', 'demolir'));
  dem.appendChild(bd); box.appendChild(dem);
}
const MURO = (t) => { const c = R.CATALOGO[t]; return !!c && c.w === 1 && c.h === 1; };
function montaPaleta() {
  const box = $('paleta'); box.innerHTML = '';
  for (const [id, c] of Object.entries(R.CATALOGO)) {
    if (c.unico) continue;
    const pode = R.podePagar(game, c.custo);
    const b = el('button', (colocando && colocando.modo === 'construir' && colocando.tipo === id ? 'sel ' : '') + (pode ? '' : 'off'), `<b>${c.nome}</b><span>${R.custoTexto(c.custo) || 'grátis'}</span>`);
    b.addEventListener('click', () => { colocando = { tipo: id, modo: 'construir', alvo: null }; game.colocando = null; montaPaleta(); atualizaModoColocar(); });
    box.appendChild(b);
  }
  const d = el('button', colocando && colocando.modo === 'demolir' ? 'sel' : '', '<b>Demolir</b><span>arraste sobre o que quer remover</span>');
  d.addEventListener('click', () => { colocando = { tipo: 'palicada', modo: 'demolir', alvo: null }; montaPaleta(); atualizaModoColocar(); });
  box.appendChild(d);
  const s = el('button', 'sair', '<b>Pronto</b><span>sair da construção</span>'); s.addEventListener('click', sairColocar); box.appendChild(s);
}
function atualizaModoColocar() {
  const arrasta = colocando && (colocando.modo === 'demolir' || MURO(colocando.tipo));
  $('col-ok').hidden = !colocando || arrasta;
  $('col-ok').textContent = 'Construir aqui';
  $('colocar-txt').textContent = !colocando ? '' : colocando.modo === 'demolir' ? 'Arraste o dedo sobre o que quer demolir (devolve metade do material).' : arrasta ? `${R.CATALOGO[colocando.tipo].nome}: arraste o dedo para desenhar uma linha. Cada peça gasta material.` : 'Toque no mapa onde quer construir (verde = pode). Depois toque em Construir aqui.';
}
function iniciarColocar(tipo, modo) {
  colocando = { tipo, modo, alvo: null }; fechar(); document.body.classList.add('construindo');
  $('colocar').hidden = false; $('paleta').hidden = false; montaPaleta(); atualizaModoColocar();
}
function sairColocar() { colocando = null; game.colocando = null; $('colocar').hidden = true; $('paleta').hidden = true; document.body.classList.remove('construindo'); }
function confirmarColocar() {
  if (!colocando || colocando.modo !== 'construir') return;
  const c = game.colocando; if (!c || !c.ok) { toast(c && c.motivo ? c.motivo : 'Toque no mapa para escolher o lugar.'); return; }
  const r = R.construir(game, colocando.tipo, c.x, c.y);
  if (r.ok) { toast(R.CATALOGO[colocando.tipo].nome + ' construída.'); colocando.alvo = null; montaPaleta(); }
  else toast(r.motivo);
}
$('col-ok').addEventListener('click', confirmarColocar);
$('col-cancel').addEventListener('click', sairColocar);

// toque/arraste direto no mapa
let pintando = false, tocando = false, ultTile = null;
const tileDoToque = (e) => { const cam = camera(game, vw, vh); return { x: Math.floor((e.clientX + cam.x) / TS), y: Math.floor((e.clientY + cam.y) / TS) }; };
function linhaDeTiles(a, b) { const out = []; let x = a.x, y = a.y; const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y), sx = a.x < b.x ? 1 : -1, sy = a.y < b.y ? 1 : -1; let er = dx - dy; for (let n = 0; n < 200; n++) { out.push({ x, y }); if (x === b.x && y === b.y) break; const e2 = 2 * er; if (e2 > -dy) { er -= dy; x += sx; } if (e2 < dx) { er += dx; y += sy; } } return out; }
function aplicaTile(t) {
  if (colocando.modo === 'demolir') { const b = R.construcaoEm(game, t.x, t.y); if (b && b.tipo !== 'forte' && R.demolir(game, b.id)) return 1; return 0; }
  const r = R.construir(game, colocando.tipo, t.x, t.y);
  if (r.ok) return 1;
  if (/Faltam/.test(r.motivo || '')) { toast(r.motivo); pintando = false; }
  return 0;
}
canvas.addEventListener('pointerdown', (e) => {
  if (!colocando) return; e.preventDefault(); tocando = true; const t = tileDoToque(e); ultTile = t;
  if (colocando.modo === 'demolir' || MURO(colocando.tipo)) { pintando = true; aplicaTile(t); }
  else { const c = R.CATALOGO[colocando.tipo]; colocando.alvo = { x: t.x - Math.floor(c.w / 2), y: t.y - Math.floor(c.h / 2) }; }
});
canvas.addEventListener('pointermove', (e) => {
  if (!colocando) return; const t = tileDoToque(e);
  if (pintando && ultTile) { let n = 0; for (const p of linhaDeTiles(ultTile, t)) n += aplicaTile(p); ultTile = t; if (n) montaPaleta(); }
  else if (tocando && colocando.modo === 'construir') { const c = R.CATALOGO[colocando.tipo]; colocando.alvo = { x: t.x - Math.floor(c.w / 2), y: t.y - Math.floor(c.h / 2) }; }
  else if (colocando.modo === 'demolir') colocando.hover = t;
});
const fimToque = () => { if (pintando) montaPaleta(); pintando = false; tocando = false; };
canvas.addEventListener('pointerup', fimToque); canvas.addEventListener('pointercancel', fimToque);

function atualizaColocar() {
  if (!colocando) return;
  const k = game.king, cat = R.CATALOGO[colocando.tipo];
  if (colocando.modo === 'demolir' || MURO(colocando.tipo)) { game.colocando = null; return; }
  let x, y;
  if (colocando.alvo) { x = colocando.alvo.x; y = colocando.alvo.y; }
  else { const fx = k.x + Math.cos(k.face) * (0.9 + cat.w / 2), fy = k.y + Math.sin(k.face) * (0.9 + cat.h / 2); x = Math.round(fx - cat.w / 2); y = Math.round(fy - cat.h / 2); }
  const motivo = R.motivoNaoPode(game, colocando.tipo, x, y);
  const falta = !R.podePagar(game, cat.custo);
  game.colocando = { tipo: colocando.tipo, modo: 'construir', x, y, ok: !motivo && !falta, motivo: motivo || (falta ? 'Faltam recursos: ' + R.custoTexto(cat.custo) : '') };
}

// ---------- dormir ----------
$('btn-dormir').addEventListener('click', () => { const e = dormir(game); if (e) toast(e); });
$('btn-acordar').addEventListener('click', () => { game.dormindo = false; });

// ---------- HUD ----------
const ICONE = Object.fromEntries(['madeira', 'pedra', 'comida', 'ferro', 'ouro'].map((r) => [r, imgIcone(r)]));
let ultRec = '', ultMagia = '';
function hud() {
  const k = game.king; const r = regionAt(game.world, k.x, k.y);
  const emCasa = R.dentroDoRefugio(game, k.x, k.y);
  $('st-dia').textContent = `Dia ${dayOf(game)} · ${seasonOf(game)} · ${fmtHora(game)}`;
  { const nv = r.nivel || 1, dif = nv - k.nivel, el = $('st-regiao'); const txt = emCasa ? 'Refúgio (seguro)' : r.nome + ' · perigo ' + nv + (dif >= 5 ? ' ☠' : dif >= 2 ? ' ⚠' : ''); if (el.textContent !== txt) { el.textContent = txt; el.style.color = emCasa ? '' : dif >= 5 ? '#ff5a4a' : dif >= 2 ? '#ffb04a' : ''; } }
  $('barra-hp').style.width = (k.hp / k.hpMax * 100) + '%';
  $('barra-fo').style.width = (k.stam / k.stamMax * 100) + '%';
  $('barra-xp').style.width = (k.xp / xpParaNivel(k.nivel) * 100) + '%';
  $('st-nivel').textContent = `Nível ${k.nivel} · Vida ${Math.ceil(k.hp)}/${k.hpMax}`;
  { const hv = Math.ceil(Math.max(0, k.hp)) + '/' + k.hpMax; if ($('st-hp').textContent !== hv) $('st-hp').textContent = hv; if ($('st-nv').textContent !== String(k.nivel)) $('st-nv').textContent = k.nivel; }
  const cap = R.capacidade(game), ct = R.cargaTotal(game);
  const html = R.RECURSOS.map((rc) => `<span class="${game.estoque[rc] >= cap ? 'cheio' : ''}">${ICONE[rc]} ${game.estoque[rc]}</span>`).join('') + `<span class="carga">${imgIcone('carga')}${ct}/${R.cargaMax(game)}</span>`;
  const mg = game.magia;
  const mhtml = (mg.aprendidos.length || mg.essencia) ? `<span>${imgIcone('essencia')}${mg.essencia}</span>` + (mg.corrupcao > 0 ? `<span class="st-corr">${imgIcone('corrupcao')}${Math.round(mg.corrupcao)}</span>` : '') : '';
  const tudo = html + mhtml;
  if (tudo !== ultRec) { $('st-rec').innerHTML = tudo; ultRec = tudo; }
  { const bc = $('btn-cavalo'); const cv = Vi.cavalo(game); const perto = game.vilas.some((v) => (v.estado === 'aliada' || v.estado === 'liberta') && Math.hypot(v.x - game.king.x, v.y - game.king.y) < 9);
    if (cv.tem) { bc.hidden = !!colocando; bc.textContent = cv.montado ? '🐎 Desmontar (H)' : '🐎 Montar (H)'; } else if (perto && !colocando) { bc.hidden = false; bc.textContent = `🐎 Comprar cavalo (${Vi.CAVALO_CUSTO} ouro)`; } else bc.hidden = true; }
  { const npc = Cv.npcPerto(game); const bf = $('btn-falar'); bf.hidden = !npc || !!colocando || !!game.carta || game.fimDeJogo; if (npc) bf._npc = npc; }
  { const vp = V.perto(game); const ba = $('btn-aliar'); ba.hidden = !vp || !!colocando; if (vp) { ba.textContent = `Aliar-se com ${vp.nome} (${V.ALIAR_CUSTO} ouro)`; ba.dataset.id = vp.id; } }
  atualizaMagias(); atualizaObjetivo(); atualizaEvento(); atualizaMini(); dicasDoDia(); atualizaChefe();
  $('vitoria').hidden = !game.vitoria;
  while (game.msgs.length) toast(game.msgs.shift());
  const noiteAgora = hourOf(game) >= 18 || hourOf(game) < 5;
  $('btn-dormir').hidden = !(emCasa && noiteAgora && !game.dormindo);
  { const cm = $('cmd'); const mostra = !!R.forte(game) && (game.soldados.length > 0 || dayOf(game) >= 2); cm.hidden = !mostra; if (mostra) { cm.querySelectorAll('[data-o]').forEach((b) => { b.hidden = !game.soldados.length; b.classList.toggle('sel', b.dataset.o === game.ordem); }); $('cmd-rec').textContent = game.soldados.length ? `+ Soldado (${game.soldados.length})` : 'Recrutar soldados'; } }
  $('sono').hidden = !game.dormindo;
  $('fim').hidden = !game.fimDeJogo;
  atualizaColocar();
}

let DICAS = { dicas: [], inverno: [] }, dicaDia = 0; carregarDicas().then((d) => { DICAS = d; });
function dicasDoDia() {
  const d = dayOf(game); if (d === dicaDia || painelAberto) return; dicaDia = d;
  if (seasonOf(game) === 'Inverno' && d % 3 === 0 && DICAS.inverno.length) return toast('Inverno: ' + DICAS.inverno[(d / 3) % DICAS.inverno.length | 0]);
  if (d % 4 === 0 && DICAS.dicas.length) toast('Dica: ' + DICAS.dicas[(d / 4) % DICAS.dicas.length | 0]);
}
let miniT = 0, miniBase = null;
function atualizaMini() {
  const c = $('mini'); if (!c || getComputedStyle(c).display === 'none') return;
  if (performance.now() - miniT < 250) return; miniT = performance.now();
  // v4: minimapa LOCAL, centrado no rei (90x90 tiles), com névoa no que não foi explorado
  miniBase = miniBase || renderMinimap(game); const x = c.getContext('2d'), s = c.width, V = 90, k = s / V, K = game.king, ox = K.x - V / 2, oy = K.y - V / 2;
  x.fillStyle = '#0b0906'; x.fillRect(0, 0, s, s);
  x.imageSmoothingEnabled = false; x.drawImage(miniBase, ox, oy, V, V, 0, 0, s, s);
  const fog = fogCanvas(); if (fog) { x.imageSmoothingEnabled = true; x.drawImage(fog, ox / 5, oy / 5, V / 5, V / 5, 0, 0, s, s); }
  const P = (wx, wy) => [(wx - ox) * k, (wy - oy) * k], dentro = ([px, py], m = 0) => px >= -m && py >= -m && px <= s + m && py <= s + m;
  const ponto = (wx, wy, cor, r = 2.5, borda = true) => { const p = P(wx, wy); if (!dentro(p, 4)) return; x.fillStyle = cor; x.beginPath(); x.arc(p[0], p[1], r, 0, 7); x.fill(); if (borda) { x.strokeStyle = '#000'; x.lineWidth = 1; x.stroke(); } };
  for (const b of game.constr) if (b.tipo === 'forte') ponto(b.x + 1.5, b.y + 1.5, '#8fe08f', 4);
  for (const v of game.vilas) ponto(v.x, v.y, v.estado === 'hostil' ? '#ff4a3a' : v.estado === 'neutra' ? '#f0f0f0' : '#5ad05a', 3.2);
  for (const r of game.magia.ruinas) if (r.vista && !r.usada) ponto(r.x, r.y, '#c9a8ff', 3);
  for (const l of (game.masm && game.masm.lista) || []) if (l.vista && (l.abismo || !game.masm.feitas.includes(l.id))) ponto(l.x, l.y, l.abismo ? '#c8b8ff' : '#ff5a3a', 3.5);
  for (const b of game.baus) if (!b.aberto && b.revelado) ponto(b.x, b.y, '#ffd24a', 2.5);
  for (const p of game.barao.postos) ponto(p.x, p.y, p.tomado ? '#4a7af0' : '#e03030', 3.5);
  for (const s2 of game.soldados) if (s2.hp > 0) ponto(s2.x, s2.y, s2.heroi ? '#9fd0ff' : '#5a8ae0', s2.heroi ? 2.4 : 1.6, false);
  for (const e of game.ents) { if (!(e.hp > 0) || e.civil || e.cap || e.rendido) continue; const tp = TIPOS[e.tipo] || {}; const forte = tp.chefe || tp.chefeIlha || tp.capitao || tp.senhor; ponto(e.x, e.y, forte ? '#ff2a2a' : '#ff7a5a', forte ? 3.4 : 1.8, false); }
  const alvo = (a, cor) => { if (!a) return; const p = P(a.x, a.y);
    if (dentro(p)) { x.fillStyle = cor; x.strokeStyle = '#000'; x.lineWidth = 2; x.font = 'bold 15px sans-serif'; x.textAlign = 'center'; x.strokeText('★', p[0], p[1] + 5); x.fillText('★', p[0], p[1] + 5); return; }
    const an = Math.atan2(p[1] - s / 2, p[0] - s / 2), r = s / 2 - 9; x.save(); x.translate(s / 2 + Math.cos(an) * r, s / 2 + Math.sin(an) * r); x.rotate(an); x.fillStyle = cor; x.strokeStyle = '#000'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(8, 0); x.lineTo(-5, -7); x.lineTo(-5, 7); x.closePath(); x.fill(); x.stroke(); x.restore(); };
  alvo(game.alvoCamp, '#ffd24a'); alvo(game.sur && game.sur.alvo, '#ffffff');
  x.save(); x.translate(s / 2, s / 2); x.rotate(K.face || 0); x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(7, 0); x.lineTo(-5, -5); x.lineTo(-2, 0); x.lineTo(-5, 5); x.closePath(); x.fill(); x.stroke(); x.restore();
}
let fogC = null, fogV = -1;
function fogCanvas() {
  const E = game.explor; if (!E) return null;
  if (!fogC || fogC.width !== E.w) { fogC = document.createElement('canvas'); fogC.width = E.w; fogC.height = E.h; fogV = -1; }
  if (fogV !== E.v) { const cx = fogC.getContext('2d'), img = cx.createImageData(E.w, E.h); for (let i = 0; i < E.d.length; i++) { img.data[i * 4] = 20; img.data[i * 4 + 1] = 15; img.data[i * 4 + 2] = 10; img.data[i * 4 + 3] = E.d[i] ? 0 : 235; } cx.putImageData(img, 0, 0); fogV = E.v; }
  return fogC;
}
$('mini').addEventListener('click', () => abrir('mapa'));

let objT = 0, objTxt = '';
let ultChefe = '';
function atualizaChefe() {
  const k = game.king; let alvo = null, md = 15;
  for (const e of game.ents) { const tp = TIPOS[e.tipo]; if (e.hp <= 0 || !(tp.chefe || tp.chefeIlha || tp.senhor || tp.capitao)) continue; const d = Math.hypot(e.x - k.x, e.y - k.y); if (d < md) { md = d; alvo = e; } }
  const el = $('chefe-barra'); if (!alvo) { if (!el.hidden) el.hidden = true; ultChefe = ''; return; }
  const tp = TIPOS[alvo.tipo], fr = Math.max(0, alvo.hp / alvo.hpMax);
  const est = alvo.rendido ? 'RENDIDO' : alvo.resist ? 'COURAÇA DE PEDRA' : alvo.fase ? `FASE ${alvo.fase}/3` : alvo.raiva ? 'FÚRIA' : '';
  const txt = `${tp.nome}|${est}|${alvo.nv || 1}`; if (txt !== ultChefe) { ultChefe = txt; $('chefe-nome').textContent = `${tp.nome} · nível ${alvo.nv || 1}`; $('chefe-est').textContent = est; }
  $('chefe-hp').style.width = (fr * 100).toFixed(1) + '%'; el.hidden = !!colocando;
}
function atualizaObjetivo() {
  if (performance.now() - objT < 700) return; objT = performance.now();
  game.alvoCamp = Ca.alvo(game, CAH);
  const pc = Ca.atual(game);
  if (pc && !(game.carta)) {          // v4: a história manda no objetivo principal
    const pr = Ca.progresso(game, pc); const ATOS = ['', 'I', 'II', 'III', 'IV', 'V'];
    const txt2 = 'camp|' + pc.id + '|' + pr.map((x) => x.feito).join(); if (txt2 === objTxt) return; objTxt = txt2;
    $('obj-titulo').textContent = `📜 Ato ${ATOS[pc.ato]} · ${pc.titulo}`; $('objetivo').classList.remove('alerta');
    $('obj-texto').textContent = pc.texto + (pr.length > 1 ? '  (' + pr.filter((x) => x.feito).length + '/' + pr.length + ')' : ''); return;
  }
  const o = proximoObjetivo(game, { dia: dayOf(game), estacao: seasonOf(game) }); const p = o.principal;
  const txt = p.trilha + '|' + p.texto; if (txt === objTxt) return; objTxt = txt;
  $('obj-titulo').textContent = p.trilha === 'ALERTA' ? '⚠ Atenção' : 'Próximo objetivo · ' + p.trilha;
  $('objetivo').classList.toggle('alerta', p.trilha === 'ALERTA'); $('obj-texto').textContent = p.texto;
}
$('objetivo').addEventListener('click', () => abrir('caminho'));

let evMostrado = null;
function atualizaEvento() {
  if (game.carta && !evMostrado) {
    evMostrado = { id: 'carta' }; const c = game.carta; $('evento').hidden = false;
    $('ev-titulo').textContent = c.titulo || (c.tipo === 'arauto' ? 'Mensagem do arauto do Barão' : 'Carta do Barão Gaerik de Valmont');
    const pe = c.quem && Ca.ELENCO[c.quem]; $('ev-titulo').style.color = pe ? pe.cor : '';
    $('ev-texto').textContent = c.texto; $('ev-escolhas').innerHTML = ''; $('ev-resultado').hidden = true; $('ev-ok').hidden = false;
    if (c.escolhas) {                 // v4: decisão do rei que muda a história
      $('ev-ok').hidden = true; const box = $('ev-escolhas');
      c.escolhas.forEach((op, i) => { const b = document.createElement('button'); b.textContent = op.texto; b.addEventListener('click', () => { const r = Ca.escolher(game, c, i, CAH); box.innerHTML = ''; $('ev-resultado').hidden = false; $('ev-resultado').textContent = r || 'Decidido.'; $('ev-ok').hidden = false; A.som('carta'); }); box.appendChild(b); });
    }
    return;
  }
  if (evMostrado && evMostrado.id === 'carta') return;
  const ev = game.eventos && Ev.eventoPendente(game); const caixa = $('evento');
  if (!ev) { if (evMostrado && !evMostrado.resultado) { caixa.hidden = true; evMostrado = null; } return; }
  if (evMostrado && evMostrado.id === ev.id) return;
  evMostrado = { id: ev.id }; caixa.hidden = false; $('ev-titulo').textContent = ev.titulo; $('ev-titulo').style.color = ''; $('ev-texto').textContent = ev.texto; $('ev-resultado').hidden = true; $('ev-ok').hidden = true;
  const box = $('ev-escolhas'); box.innerHTML = '';
  ev.escolhas.forEach((c, i) => { const b = document.createElement('button'); b.textContent = c.texto; b.addEventListener('click', () => { const r = Ev.escolher(game, i, { dia: dayOf(game) }); box.innerHTML = ''; $('ev-resultado').hidden = false; $('ev-resultado').innerHTML = (r.texto ? r.texto + '<br>' : '') + '<b>' + (r.resumo || 'Sem efeito imediato.') + '</b>'; $('ev-ok').hidden = false; evMostrado.resultado = true; }); box.appendChild(b); });
}
$('ev-ok').addEventListener('click', () => { const eraCarta = evMostrado && evMostrado.id === 'carta'; $('evento').hidden = true; evMostrado = null; if (eraCarta) Mi.proximaCarta(game); });

function atualizaMagias() {
  const mg = game.magia, box = $('magias');
  box.hidden = !mg.aprendidos.length;
  const chave = mg.aprendidos.join() + '|' + mg.essencia + '|' + Math.round(mg.corrupcao);
  if (chave === ultMagia) return; ultMagia = chave;
  box.innerHTML = '';
  for (const id of Magia.ORDEM) {
    if (!mg.aprendidos.includes(id)) continue;
    const f = Magia.FEITICOS[id];
    const b = document.createElement('button');
    b.textContent = `${Magia.ORDEM.indexOf(id) + 1} · ${f.nome} (${f.custo}✨)`; b.title = f.desc; b.disabled = !!Magia.podeLancar(game, id);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); input.lancar(id); });
    box.appendChild(b);
  }
}

// ---------- som ----------
const primeiroToque = () => { A.iniciar(); };
['pointerdown', 'keydown', 'touchstart'].forEach((ev) => addEventListener(ev, primeiroToque, { passive: true }));
document.addEventListener('pointerdown', (e) => { if (e.target.closest && e.target.closest('button')) A.som('clique'); }, true);
let somT = 0, nConstr = -1, cartaVista = false;
function somDoFrame(dt) {
  if (game.som.length) { for (const s of game.som) A.som(s); game.som.length = 0; }
  if (nConstr >= 0 && game.constr.length > nConstr) A.som('construir'); nConstr = game.constr.length;
  const temCarta = !!(game.carta || (game.eventos && game.eventos.pendente)); if (temCarta && !cartaVista) A.som('carta'); cartaVista = temCarta;
  somT -= dt; if (somT > 0) return; somT = 0.6;
  const k = game.king; let modo = 'dia', perigo = 0, chefe = false;
  for (const e of game.ents) { if (e.hp <= 0) continue; const d = Math.hypot(e.x - k.x, e.y - k.y); if (d < 13) perigo++; const tp = TIPOS[e.tipo] || {}; if (d < 28 && (tp.chefe || tp.chefeIlha || tp.senhor)) chefe = true; }
  const h = hourOf(game); if (h >= 20 || h < 5) modo = 'noite';
  if (perigo >= 1) modo = 'batalha'; if (chefe) modo = 'chefe';
  if (game.fimDeJogo) modo = 'noite';
  A.modoMusica(modo); A.chuva(!!(game.clima && game.clima.chuva));
}
{
  const c = A.config(); const $s = (i) => document.getElementById(i);
  $s('opt-sons').checked = c.sons; $s('opt-musica').checked = c.musica; $s('vol-sons').value = Math.round(c.vSons * 100); $s('vol-musica').value = Math.round(c.vMusica * 100);
  $s('opt-sons').addEventListener('change', (e) => { A.ajusta({ sons: e.target.checked }); A.iniciar(); if (e.target.checked) A.som('moeda'); });
  $s('opt-musica').addEventListener('change', (e) => { A.ajusta({ musica: e.target.checked }); A.iniciar(); });
  $s('vol-sons').addEventListener('input', (e) => { A.ajusta({ vSons: e.target.value / 100 }); A.iniciar(); A.som('acerto'); });
  $s('vol-musica').addEventListener('input', (e) => { A.ajusta({ vMusica: e.target.value / 100 }); A.iniciar(); });
}
// ---------- loop ----------
let last = performance.now(), acc = 0, tempo = 0, saveT = 0;
const DT = 1 / 60;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  tempo += dt;
  if (!painelAberto && !document.hidden && !game.fimDeJogo && !(evMostrado || game.carta || (game.eventos && game.eventos.pendente))) {
    if (game.parada > 0) { game.parada -= dt; } else acc += dt * (game.dormindo ? 20 : 1);
    const inp = input.ler();
    let primeiro = true, n = 0;
    while (acc >= DT && n < 160) { step(game, primeiro ? inp : { mx: inp.mx, my: inp.my, coletar: inp.coletar }, DT); primeiro = false; acc -= DT; n++; }
    saveT += dt; if (saveT > 15) { saveT = 0; salvar(false); }
  } else { input.ler(); acc = 0; }
  somDoFrame(dt);
  drawWorld(ctx, game, vw, vh, tempo);
  hud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
addEventListener('beforeunload', () => salvar(false));
document.addEventListener('visibilitychange', () => { if (document.hidden) salvar(false); });

// Para testes automáticos pelo navegador
window.__jogo = { get game() { return game; }, step, abrir, fechar, TS, R, E, novo: () => novoJogo() };

// PWA offline
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

// ---------- tela cheia (só celular) ----------
const ehToque = matchMedia('(pointer: coarse)').matches;
function telaCheia() {
  const d = document.documentElement;
  try { if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen({ navigationUI: 'hide' }).then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch { /* sem trava de giro */ } }).catch(() => {}); } catch { /* sem tela cheia */ }
}
const standalone = matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (ehToque && !standalone) {
  $('inicio-tela').hidden = false;
  $('btn-jogar').addEventListener('click', () => { telaCheia(); $('inicio-tela').hidden = true; });
}
document.addEventListener('fullscreenchange', () => { $('btn-tela').hidden = !(ehToque && !standalone && !document.fullscreenElement && $('inicio-tela').hidden); });
$('btn-tela').addEventListener('click', telaCheia);