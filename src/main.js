import { newGame, step, toSave, fromSave, dayOf, seasonOf, fmtHora, xpParaNivel, SAVE_KEY } from './sim/game.js';
import { regionAt } from './sim/world.js';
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
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(toSave(game))); if (aviso) toast('Jogo salvo.'); } catch { toast('Não consegui salvar (sem espaço?).'); }
}
game = carregar();
const input = createInput();

// ---------- toast ----------
let toastT = 0;
function toast(msg) { const e = $('toast'); e.textContent = msg; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 4200); }

// ---------- painel (Mapa / Como jogar / Menu) ----------
let painelAberto = null, mapaBase = null;
const abas = ['mapa', 'como', 'menu'];
function abrir(aba) {
  painelAberto = aba; $('painel').classList.add('on');
  for (const a of abas) { $('aba-' + a).classList.toggle('sel', a === aba); $('tab-' + a).hidden = a !== aba; }
  if (aba === 'mapa') desenharMapa();
  if (aba === 'menu') $('menu-info').textContent = `Dia ${dayOf(game)} · semente ${game.seed}`;
}
function fechar() { painelAberto = null; $('painel').classList.remove('on'); }
for (const a of abas) $('aba-' + a).addEventListener('click', () => abrir(a));
$('btn-mapa').addEventListener('click', () => abrir('mapa'));
$('btn-como').addEventListener('click', () => abrir('como'));
$('btn-menu').addEventListener('click', () => abrir('menu'));
$('fechar').addEventListener('click', fechar);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') painelAberto ? fechar() : abrir('menu');
  if (e.key.toLowerCase() === 'm') painelAberto === 'mapa' ? fechar() : abrir('mapa');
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
$('btn-novo').addEventListener('click', () => {
  if (confirm('Começar um jogo novo apaga o progresso atual. Continuar?')) { localStorage.removeItem(SAVE_KEY); game = newGame(); mapaBase = null; fechar(); toast('Novo jogo começado.'); }
});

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

// ---------- HUD ----------
function hud() {
  const k = game.king; const r = regionAt(game.world, k.x, k.y);
  $('st-dia').textContent = `Dia ${dayOf(game)} · ${seasonOf(game)} · ${fmtHora(game)}`;
  $('st-regiao').textContent = r.nome;
  $('barra-hp').style.width = (k.hp / k.hpMax * 100) + '%';
  $('barra-fo').style.width = (k.stam / k.stamMax * 100) + '%';
  $('barra-xp').style.width = (k.xp / xpParaNivel(k.nivel) * 100) + '%';
  $('st-nivel').textContent = `Nível ${k.nivel} · Vida ${Math.ceil(k.hp)}/${k.hpMax}`;
  while (game.msgs.length) toast(game.msgs.shift());
}

// ---------- loop ----------
let last = performance.now(), acc = 0, tempo = 0, saveT = 0;
const DT = 1 / 60;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  tempo += dt;
  if (!painelAberto && !document.hidden) {
    acc += dt;
    const inp = input.ler();
    let primeiro = true;
    while (acc >= DT) { step(game, primeiro ? inp : { mx: inp.mx, my: inp.my }, DT); primeiro = false; acc -= DT; }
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
window.__jogo = { get game() { return game; }, step, abrir, fechar, TS };

// PWA offline
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
