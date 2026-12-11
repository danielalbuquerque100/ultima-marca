// Som e música feitos na hora com WebAudio (sem arquivos): efeitos, ambiente e uma trilha medieval que muda
// conforme a situação (dia calmo, noite, batalha, chefe). O jogo (sim/) só pede sons pelo nome.
const CHAVE = 'ultima-marca-som-v1';
const cfg = (() => { try { return { sons: true, musica: true, vSons: 0.8, vMusica: 0.5, ...JSON.parse(localStorage.getItem(CHAVE) || '{}') }; } catch { return { sons: true, musica: true, vSons: 0.8, vMusica: 0.5 }; } })();
export const config = () => ({ ...cfg });
export function ajusta(novo) { Object.assign(cfg, novo); try { localStorage.setItem(CHAVE, JSON.stringify(cfg)); } catch { /* sem espaço */ } aplicaVolumes(); }

let ac = null, mestre, busSons, busMusica, busAmb, ruido, modo = 'dia', alvoModo = 'dia', passo = 0, proximo = 0, timer = null, ultimoSom = {};
const nota = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function iniciar() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  ac = new C();
  mestre = ac.createGain(); mestre.gain.value = 0.9; mestre.connect(ac.destination);
  busSons = ac.createGain(); busSons.connect(mestre);
  busMusica = ac.createGain(); busMusica.connect(mestre);
  busAmb = ac.createGain(); busAmb.connect(mestre);
  // reverb simples (eco curto) para a música
  const atraso = ac.createDelay(1); atraso.delayTime.value = 0.28; const fb = ac.createGain(); fb.gain.value = 0.32; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
  busMusica.connect(atraso); atraso.connect(lp); lp.connect(fb); fb.connect(atraso); lp.connect(mestre);
  const n = ac.sampleRate * 2, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; ruido = buf;
  aplicaVolumes();
  proximo = ac.currentTime + 0.2;
  timer = setInterval(agenda, 90);
  vento();
}
function aplicaVolumes() { if (!ac) return; busSons.gain.value = cfg.sons ? cfg.vSons : 0; busMusica.gain.value = cfg.musica ? cfg.vMusica * 0.55 : 0; busAmb.gain.value = cfg.sons ? cfg.vSons * 0.5 : 0; }

function env(g, t, a, d, pico) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, pico), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function osc(bus, tipo, f, t, a, d, v, f2) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  env(g, t, a, d, v); o.connect(g); g.connect(bus); o.start(t); o.stop(t + a + d + 0.05);
}
function sopro(bus, t, a, d, v, tipo, f1, f2, q = 1) {
  const s = ac.createBufferSource(); s.buffer = ruido; const fi = ac.createBiquadFilter(); fi.type = tipo; fi.Q.value = q; fi.frequency.setValueAtTime(f1, t); if (f2) fi.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  const g = ac.createGain(); env(g, t, a, d, v); s.connect(fi); fi.connect(g); g.connect(bus); s.start(t); s.stop(t + a + d + 0.05);
}

const SONS = {
  golpe: (t) => { sopro(busSons, t, 0.005, 0.12, 0.35, 'bandpass', 600, 2400, 1.2); },
  acerto: (t) => { osc(busSons, 'square', 160, t, 0.002, 0.09, 0.3, 60); sopro(busSons, t, 0.002, 0.07, 0.4, 'lowpass', 2500, 400); },
  dor: (t) => { osc(busSons, 'sawtooth', 220, t, 0.004, 0.25, 0.3, 90); sopro(busSons, t, 0.002, 0.1, 0.25, 'lowpass', 1200, 300); },
  morte: (t) => { osc(busSons, 'triangle', 300, t, 0.005, 0.3, 0.25, 60); sopro(busSons, t, 0.004, 0.2, 0.3, 'lowpass', 1500, 200); },
  esquiva: (t) => { sopro(busSons, t, 0.02, 0.2, 0.3, 'bandpass', 400, 1800, 0.8); },
  coleta: (t) => { osc(busSons, 'triangle', 520, t, 0.003, 0.08, 0.25); osc(busSons, 'triangle', 780, t + 0.05, 0.003, 0.1, 0.22); },
  moeda: (t) => { osc(busSons, 'square', 988, t, 0.002, 0.07, 0.16); osc(busSons, 'square', 1319, t + 0.07, 0.002, 0.25, 0.16); },
  bau: (t) => { [523, 659, 784, 1047, 1319].forEach((f, i) => osc(busSons, 'triangle', f, t + i * 0.07, 0.003, 0.35, 0.28)); sopro(busSons, t, 0.01, 0.4, 0.12, 'highpass', 4000, 8000); },
  nivel: (t) => { [392, 494, 587, 784, 988].forEach((f, i) => { osc(busSons, 'square', f, t + i * 0.09, 0.004, 0.4, 0.17); osc(busSons, 'triangle', f / 2, t + i * 0.09, 0.004, 0.4, 0.2); }); },
  alerta: (t) => { osc(busSons, 'sawtooth', 147, t, 0.05, 0.7, 0.28); osc(busSons, 'sawtooth', 220, t + 0.75, 0.05, 1.1, 0.3); osc(busSons, 'sawtooth', 148, t, 0.05, 0.7, 0.2); },
  queda: (t) => { [196, 185, 165, 147].forEach((f, i) => osc(busSons, 'sawtooth', f, t + i * 0.4, 0.05, 0.8, 0.25)); },
  vitoria: (t) => { [392, 392, 392, 523, 659, 784].forEach((f, i) => { osc(busSons, 'sawtooth', f, t + i * 0.16, 0.01, 0.35, 0.22); osc(busSons, 'square', f * 2, t + i * 0.16, 0.01, 0.3, 0.07); }); },
  construir: (t) => { for (let i = 0; i < 3; i++) { sopro(busSons, t + i * 0.1, 0.002, 0.06, 0.4, 'bandpass', 1200, 500, 3); osc(busSons, 'square', 220, t + i * 0.1, 0.002, 0.05, 0.12, 110); } },
  clique: (t) => { osc(busSons, 'triangle', 700, t, 0.002, 0.04, 0.12); },
  carta: (t) => { [659, 880, 1047].forEach((f, i) => osc(busSons, 'sine', f, t + i * 0.12, 0.01, 0.9, 0.18)); },
  aliar: (t) => { [330, 415, 523].forEach((f, i) => osc(busSons, 'triangle', f, t + i * 0.1, 0.01, 0.5, 0.22)); },
  magia: (t) => { sopro(busSons, t, 0.05, 0.6, 0.3, 'bandpass', 500, 4000, 2); [523, 784, 1175].forEach((f, i) => osc(busSons, 'sine', f, t + i * 0.08, 0.02, 0.6, 0.15)); },
  tiro: (t) => { sopro(busSons, t, 0.002, 0.08, 0.3, 'highpass', 2000, 800); },
  combo: (t) => { osc(busSons, 'square', 659, t, 0.002, 0.08, 0.15); osc(busSons, 'square', 880, t + 0.06, 0.002, 0.12, 0.15); },
};
export function som(nome) {
  if (!ac || !cfg.sons || !SONS[nome]) return;
  const agora = ac.currentTime; if (ultimoSom[nome] && agora - ultimoSom[nome] < 0.05) return; ultimoSom[nome] = agora;
  try { SONS[nome](agora + 0.001); } catch { /* áudio quebrado: ignora */ }
}

// ---- ambiente ----
function vento() {
  const s = ac.createBufferSource(); s.buffer = ruido; s.loop = true; const fi = ac.createBiquadFilter(); fi.type = 'bandpass'; fi.frequency.value = 380; fi.Q.value = 0.6;
  const g = ac.createGain(); g.gain.value = 0.06; const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.09; lg.gain.value = 0.04; lfo.connect(lg); lg.connect(g.gain);
  s.connect(fi); fi.connect(g); g.connect(busAmb); s.start(); lfo.start();
}
function ambiente(t) {
  if (modo === 'dia' && Math.random() < 0.35) { const f = 2200 + Math.random() * 1500; osc(busAmb, 'sine', f, t, 0.01, 0.09, 0.05, f * 1.3); osc(busAmb, 'sine', f * 1.15, t + 0.11, 0.01, 0.09, 0.04, f * 0.9); }
  if (modo === 'noite') { const f = 4300; for (let i = 0; i < 3; i++) osc(busAmb, 'triangle', f, t + i * 0.07, 0.005, 0.04, 0.03); }
}

// ---- música ----
const ESC = { dia: [62, 64, 65, 69, 71, 69, 65, 64], noite: [57, 60, 62, 64, 67, 64, 62, 60], batalha: [57, 57, 60, 57, 63, 62, 60, 57], chefe: [50, 50, 53, 50, 56, 55, 53, 50] };
const ACORDES = { dia: [[50, 57, 62], [46, 53, 58], [43, 50, 55], [45, 52, 57]], noite: [[45, 52, 57], [41, 48, 53], [43, 50, 55], [40, 47, 52]], batalha: [[45, 52], [45, 52], [41, 48], [43, 50]], chefe: [[38, 45], [38, 45], [34, 41], [36, 43]] };
const BPM = { dia: 74, noite: 58, batalha: 138, chefe: 150 };

function agenda() {
  if (!ac || ac.state !== 'running') return;
  while (proximo < ac.currentTime + 0.35) {
    if (modo !== alvoModo) { modo = alvoModo; passo = 0; }
    const dur = 60 / BPM[modo] / 2;                       // colcheia
    if (cfg.musica) toca(proximo, dur);
    if (passo % 8 === 0) ambiente(proximo);
    proximo += dur; passo++;
  }
}
function toca(t, dur) {
  const p = passo % 32, acorde = ACORDES[modo][Math.floor(p / 8) % 4], esc = ESC[modo];
  if (modo === 'dia' || modo === 'noite') {
    // pad
    if (p % 8 === 0) acorde.forEach((m) => osc(busMusica, 'sine', nota(m), t, 0.4, dur * 8, modo === 'dia' ? 0.1 : 0.12));
    // alaúde (arpejo pinçado)
    const seq = [0, 2, 1, 2, 0, 2, 1, 2]; const m = acorde[seq[p % 8] % acorde.length] + 12;
    if (p % 2 === 0 || modo === 'dia') osc(busMusica, 'triangle', nota(m), t, 0.004, dur * 2.2, 0.16);
    // melodia
    if (p % 4 === 2 && Math.random() < (modo === 'dia' ? 0.7 : 0.45)) { const mm = esc[(p * 3 + Math.floor(Math.random() * 3)) % esc.length] + 12; osc(busMusica, 'square', nota(mm), t, 0.01, dur * 3, 0.05); osc(busMusica, 'triangle', nota(mm - 12), t, 0.01, dur * 3.5, 0.08); }
    if (modo === 'dia' && p % 16 === 0) sopro(busMusica, t, 0.01, 0.15, 0.05, 'bandpass', 3000, 800); // chocalho leve
  } else {
    // batalha / chefe: tambores + riff grave + metais
    const forte = modo === 'chefe';
    if (p % 4 === 0) { osc(busMusica, 'sine', 90, t, 0.003, 0.22, forte ? 0.55 : 0.45, 40); sopro(busMusica, t, 0.002, 0.1, 0.2, 'lowpass', 400, 100); }
    if (p % 4 === 2) { sopro(busMusica, t, 0.002, 0.12, forte ? 0.3 : 0.22, 'bandpass', 1800, 900, 1.5); }
    if (p % 2 === 1) sopro(busMusica, t, 0.001, 0.04, 0.1, 'highpass', 6000, 6000);
    const m = esc[p % esc.length]; osc(busMusica, 'sawtooth', nota(m - 12), t, 0.006, dur * 1.6, forte ? 0.2 : 0.15);
    if (p % 8 === 0) acorde.forEach((x) => osc(busMusica, 'sawtooth', nota(x + 12), t, 0.04, dur * 6, forte ? 0.16 : 0.1));
    if (p % 8 === 4) osc(busMusica, 'square', nota(esc[(p + 2) % esc.length] + 12), t, 0.01, dur * 3, 0.07);
  }
}
let chuvaGain = null, chuvaOn = false;
export function chuva(on) {
  if (!ac || on === chuvaOn) return; chuvaOn = on;
  if (!chuvaGain) {
    const s = ac.createBufferSource(); s.buffer = ruido; s.loop = true; const fi = ac.createBiquadFilter(); fi.type = 'highpass'; fi.frequency.value = 1500;
    chuvaGain = ac.createGain(); chuvaGain.gain.value = 0; s.connect(fi); fi.connect(chuvaGain); chuvaGain.connect(busAmb); s.start();
  }
  chuvaGain.gain.cancelScheduledValues(ac.currentTime); chuvaGain.gain.linearRampToValueAtTime(on ? 0.22 : 0, ac.currentTime + 2);
}
export function modoMusica(m) { if (ESC[m]) alvoModo = m; }
export const modoAtual = () => alvoModo;
export const estado = () => (ac ? ac.state : 'sem');
