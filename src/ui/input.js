// Teclado + joystick de toque + botões de ação.
export function createInput() {
  const keys = new Set();
  const joy = { x: 0, y: 0 };
  let atacar = false, esquivar = false, coletarTecla = false, coletarBtn = false, feitico = null;
  const TECLAS_FEITICO = { '1': 'cura', '2': 'lamina', '3': 'barreira', '4': 'tempestade' };

  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (k === ' ' || k === 'j') atacar = true;
    if (k === 'shift' || k === 'k') esquivar = true;
    if (k === 'e') coletarTecla = true;
    if (TECLAS_FEITICO[k]) feitico = TECLAS_FEITICO[k];
    keys.add(k);
  });
  addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); keys.delete(k); if (k === 'e') coletarTecla = false; });
  addEventListener('blur', () => { keys.clear(); coletarTecla = false; });

  // joystick flutuante: a base aparece onde o dedo encosta, em qualquer ponto da metade esquerda da tela
  const base = document.getElementById('joy'), knob = document.getElementById('joy-knob'), zona = document.getElementById('joy-zona');
  let pid = null, ox = 0, oy = 0; const MAX = 60;
  function mover(e) {
    let dx = e.clientX - ox, dy = e.clientY - oy; const l = Math.hypot(dx, dy);
    if (l > MAX) { dx = dx / l * MAX; dy = dy / l * MAX; }
    joy.x = dx / MAX; joy.y = dy / MAX;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
  }
  zona.addEventListener('pointerdown', (e) => {
    if (pid !== null) return; pid = e.pointerId; try { zona.setPointerCapture(pid); } catch { /* sem captura */ } e.preventDefault();
    ox = e.clientX; oy = e.clientY;
    base.style.left = (ox - base.offsetWidth / 2) + 'px'; base.style.top = (oy - base.offsetHeight / 2) + 'px'; base.style.bottom = 'auto'; base.classList.add('ativo');
    mover(e);
  });
  zona.addEventListener('pointermove', (e) => { if (e.pointerId === pid) mover(e); });
  const solta = (e) => { if (e.pointerId !== pid) return; pid = null; joy.x = joy.y = 0; knob.style.transform = ''; base.classList.remove('ativo'); base.style.left = ''; base.style.top = ''; base.style.bottom = ''; };
  zona.addEventListener('pointerup', solta); zona.addEventListener('pointercancel', solta);
  const botao = (id, down, up) => {
    const b = document.getElementById(id);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); down(); b.classList.add('on'); });
    const off = () => { b.classList.remove('on'); if (up) up(); };
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off);
  };
  botao('btn-atacar', () => { atacar = true; });
  botao('btn-esquivar', () => { esquivar = true; });
  botao('btn-coletar', () => { coletarBtn = true; }, () => { coletarBtn = false; });

  return {
    ler() {
      let mx = joy.x, my = joy.y;
      if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
      if (keys.has('d') || keys.has('arrowright')) mx += 1;
      if (keys.has('w') || keys.has('arrowup')) my -= 1;
      if (keys.has('s') || keys.has('arrowdown')) my += 1;
      const r = { mx, my, atacar, esquivar, feitico, coletar: coletarTecla || coletarBtn };
      atacar = false; esquivar = false; feitico = null;
      return r;
    },
    lancar(id) { feitico = id; },
    keys,
  };
}
