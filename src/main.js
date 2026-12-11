import { newGame, step, toSave, fromSave, dayOf, seasonOf, fmtHora, hourOf, xpParaNivel, dormir, SAVE_KEY } from './sim/game.js';
import { regionAt } from './sim/world.js';
import * as R from './sim/refugio.js';
import { drawWorld, renderMinimap, TS } from './render/draw.js';
import { createInput } from './ui/input.js';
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
  return newGame();
}
function salvar(aviso) {
  if (game.fimDeJogo) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(toSave(game))); if (aviso) toast('Jogo salvo.'); } catch { toast('Não consegui salvar (sem espaço?).'); }
}
game = carregar();
const input = createInput();

// ---------- toast ----------
let toastT = 0;
function toast(msg) { const e = $('toast'); e.textContent = msg; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 4200); }

// ---------- painel (Mapa / Construir / Como jogar / Menu) ----------
let painelAberto = null, mapaBase = null;
const abas = ['mapa', 'construir', 'como', 'menu'];
function abrir(aba) {
  painelAberto = aba; $('painel').classList.add('on');
  for (const a of abas) { $('aba-' + a).classList.toggle('sel', a === aba); $('tab-' + a).hidden = a !== aba; }
  if (aba === 'mapa') desenharMapa();
  if (aba === 'construir') listaConstrucoes();
  if (aba === 'menu') $('menu-info').textContent = `Dia ${dayOf(game)} · semente ${game.seed} · mortes ${game.mortes}`;
}
function fechar() { painelAberto = null; $('painel').classList.remove('on'); }
for (const a of abas) $('aba-' + a).addEventListener('click', () => abrir(a));
$('btn-mapa').addEventListener('click', () => abrir('mapa'));
$('btn-construir').addEventListener('click', () => abrir('construir'));
$('btn-como').addEventListener('click', () => abrir('como'));
$('btn-menu').addEventListener('click', () => abrir('menu'));
$('fechar').addEventListener('click', fechar);
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'escape') { if (colocando) sairColocar(); else painelAberto ? fechar() : abrir('menu'); }
  if (k === 'm') painelAberto === 'mapa' ? fechar() : abrir('mapa');
  if (k === 'b') painelAberto === 'construir' ? fechar() : abrir('construir');
  if (k === 'enter' && colocando) confirmarColocar();
});

function desenharMapa() {
  const c = $('mapa-canvas'); const s = Math.min(innerWidth - 40, innerHeight - 200, 560);
  c.width = c.height = s; c.style.width = c.style.height = s + 'px';
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  mapaBase = mapaBase || renderMinimap(game);
  x.drawImage(mapaBase, 0, 0, s, s);
  const k = s / game.world.w;
  x.font = `bold ${Math.max(10, s / 48)}px Georgia`; x.textAlign = 'center';
  for (const r of game.world.regioes) {
    if (r.x < 0) continue;
    x.fillStyle = r.cor; x.strokeStyle = '#000'; x.lineWidth = 3;
    x.strokeText(r.nome, r.x * k, r.y * k - 6); x.fillText(r.nome, r.x * k, r.y * k - 6);
    x.beginPath(); x.arc(r.x * k, r.y * k, 3, 0, 7); x.fill();
  }
  x.fillStyle = '#fff'; x.strokeStyle = '#e03030'; x.lineWidth = 3;
  x.beginPath(); x.arc(game.king.x * k, game.king.y * k, 5, 0, 7); x.fill(); x.stroke();
}

$('btn-salvar').addEventListener('click', () => salvar(true));
function novoJogo() { localStorage.removeItem(SAVE_KEY); game = newGame(); mapaBase = null; colocando = null; fechar(); $('fim').hidden = true; toast('Novo jogo começado.'); }
$('btn-novo').addEventListener('click', () => { if (confirm('Começar um jogo novo apaga o progresso atual. Continuar?')) novoJogo(); });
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
    card.innerHTML = `<div class="info"><b>${c.nome}</b> <span class="mini">(${c.w}×${c.h})</span><div class="desc">${c.desc}</div><div class="custo">Custo: ${custos}</div></div>`;
    const b = document.createElement('button'); b.textContent = 'Construir';
    b.addEventListener('click', () => { if (!pode) { toast('Faltam recursos para ' + c.nome.toLowerCase() + '.'); return; } iniciarColocar(id, 'construir'); });
    card.appendChild(b); box.appendChild(card);
  }
  const dem = document.createElement('div'); dem.className = 'card';
  dem.innerHTML = '<div class="info"><b>Demolir</b><div class="desc">Derruba a construção à sua frente e devolve metade do material (proporcional à vida dela).</div></div>';
  const bd = document.createElement('button'); bd.textContent = 'Demolir'; bd.addEventListener('click', () => iniciarColocar('palicada', 'demolir'));
  dem.appendChild(bd); box.appendChild(dem);
}
function iniciarColocar(tipo, modo) {
  colocando = { tipo, modo }; fechar();
  $('colocar').hidden = false; $('col-ok').textContent = modo === 'demolir' ? 'Demolir' : 'Colocar';
  toast(modo === 'demolir' ? 'Fique de frente para a construção e toque em Demolir.' : 'Ande para escolher o lugar (verde = pode). Toque em Colocar.');
}
function sairColocar() { colocando = null; game.colocando = null; $('colocar').hidden = true; }
function confirmarColocar() {
  if (!colocando) return;
  const c = game.colocando; if (!c) return;
  if (colocando.modo === 'demolir') {
    if (c.alvo && R.demolir(game, c.alvo.id)) toast('Construção demolida.'); else toast('Nada para demolir aqui (o forte não pode ser demolido).');
    return;
  }
  const r = R.construir(game, colocando.tipo, c.x, c.y);
  if (r.ok) { toast(R.CATALOGO[colocando.tipo].nome + ' construída.'); if (!R.podePagar(game, R.CATALOGO[colocando.tipo].custo)) sairColocar(); }
  else toast(r.motivo);
}
$('col-ok').addEventListener('click', confirmarColocar);
$('col-cancel').addEventListener('click', sairColocar);

function atualizaColocar() {
  if (!colocando) return;
  const k = game.king, cat = R.CATALOGO[colocando.tipo];
  if (colocando.modo === 'demolir') {
    const alvo = R.construcaoEm(game, Math.floor(k.x + Math.cos(k.face) * 1.2), Math.floor(k.y + Math.sin(k.face) * 1.2));
    game.colocando = { tipo: colocando.tipo, modo: 'demolir', alvo: alvo && alvo.tipo !== 'forte' ? alvo : null, x: 0, y: 0 };
    $('colocar-txt').textContent = game.colocando.alvo ? `Demolir: ${R.CATALOGO[game.colocando.alvo.tipo].nome}` : 'Fique de frente para uma construção.';
    return;
  }
  const fx = k.x + Math.cos(k.face) * (0.9 + cat.w / 2), fy = k.y + Math.sin(k.face) * (0.9 + cat.h / 2);
  const x = Math.round(fx - cat.w / 2), y = Math.round(fy - cat.h / 2);
  const motivo = R.motivoNaoPode(game, colocando.tipo, x, y);
  const falta = !R.podePagar(game, cat.custo);
  game.colocando = { tipo: colocando.tipo, modo: 'construir', x, y, ok: !motivo && !falta };
  $('colocar-txt').textContent = `${cat.nome} · custo: ${R.custoTexto(cat.custo)}` + (motivo ? ` · ${motivo}` : falta ? ' · faltam recursos' : '');
}

// ---------- dormir ----------
$('btn-dormir').addEventListener('click', () => { const e = dormir(game); if (e) toast(e); });
$('btn-acordar').addEventListener('click', () => { game.dormindo = false; });

// ---------- HUD ----------
const ICONE = { madeira: '🪵', pedra: '🪨', comida: '🌾', ferro: '⛏', ouro: '🪙' };
let ultRec = '';
function hud() {
  const k = game.king; const r = regionAt(game.world, k.x, k.y);
  const emCasa = R.dentroDoRefugio(game, k.x, k.y);
  $('st-dia').textContent = `Dia ${dayOf(game)} · ${seasonOf(game)} · ${fmtHora(game)}`;
  $('st-regiao').textContent = emCasa ? 'Refúgio (seguro)' : r.nome;
  $('barra-hp').style.width = (k.hp / k.hpMax * 100) + '%';
  $('barra-fo').style.width = (k.stam / k.stamMax * 100) + '%';
  $('barra-xp').style.width = (k.xp / xpParaNivel(k.nivel) * 100) + '%';
  $('st-nivel').textContent = `Nível ${k.nivel} · Vida ${Math.ceil(k.hp)}/${k.hpMax}`;
  const cap = R.capacidade(game), ct = R.cargaTotal(game);
  const html = R.RECURSOS.map((rc) => `<span class="${game.estoque[rc] >= cap ? 'cheio' : ''}">${ICONE[rc]} ${game.estoque[rc]}</span>`).join('') + `<span class="carga">🎒 ${ct}/${R.CARGA_MAX}</span>`;
  if (html !== ultRec) { $('st-rec').innerHTML = html; ultRec = html; }
  while (game.msgs.length) toast(game.msgs.shift());
  const noiteAgora = hourOf(game) >= 18 || hourOf(game) < 5;
  $('btn-dormir').hidden = !(emCasa && noiteAgora && !game.dormindo);
  $('sono').hidden = !game.dormindo;
  $('fim').hidden = !game.fimDeJogo;
  atualizaColocar();
}

// ---------- loop ----------
let last = performance.now(), acc = 0, tempo = 0, saveT = 0;
const DT = 1 / 60;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  tempo += dt;
  if (!painelAberto && !document.hidden && !game.fimDeJogo) {
    acc += dt * (game.dormindo ? 20 : 1);
    const inp = input.ler();
    let primeiro = true, n = 0;
    while (acc >= DT && n < 160) { step(game, primeiro ? inp : { mx: inp.mx, my: inp.my, coletar: inp.coletar }, DT); primeiro = false; acc -= DT; n++; }
    saveT += dt; if (saveT > 15) { saveT = 0; salvar(false); }
  } else { input.ler(); acc = 0; }
  drawWorld(ctx, game, vw, vh, tempo);
  hud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
addEventListener('beforeunload', () => salvar(false));
document.addEventListener('visibilitychange', () => { if (document.hidden) salvar(false); });

// Para testes automáticos pelo navegador
window.__jogo = { get game() { return game; }, step, abrir, fechar, TS, R };

// PWA offline
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
