// Teclado + joystick de toque + botões de ação.
export function createInput() {
  const keys = new Set();
  const joy = { x: 0, y: 0 };
  let atacar = false, esquivar = false;

  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (k === ' ' || k === 'j') atacar = true;
    if (k === 'shift' || k === 'k') esquivar = true;
    keys.add(k);
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());

  const base = document.getElementById('joy'), knob = document.getElementById('joy-knob');
  let pid = null;
  function mover(e) {
    const r = base.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, max = r.width / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy);
    if (l > max) { dx = dx / l * max; dy = dy / l * max; }
    joy.x = dx / max; joy.y = dy / max;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
  }
  base.addEventListener('pointerdown', (e) => { pid = e.pointerId; base.setPointerCapture(pid); mover(e); e.preventDefault(); });
  base.addEventListener('pointermove', (e) => { if (e.pointerId === pid) mover(e); });
  const solta = (e) => { if (e.pointerId !== pid) return; pid = null; joy.x = joy.y = 0; knob.style.transform = ''; };
  base.addEventListener('pointerup', solta); base.addEventListener('pointercancel', solta);

  const botao = (id, fn) => {
    const b = document.getElementById(id);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(); b.classList.add('on'); });
    const off = () => b.classList.remove('on');
    b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
  };
  botao('btn-atacar', () => { atacar = true; });
  botao('btn-esquivar', () => { esquivar = true; });

  return {
    ler() {
      let mx = joy.x, my = joy.y;
      if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
      if (keys.has('d') || keys.has('arrowright')) mx += 1;
      if (keys.has('w') || keys.has('arrowup')) my -= 1;
      if (keys.has('s') || keys.has('arrowdown')) my += 1;
      const r = { mx, my, atacar, esquivar };
      atacar = false; esquivar = false;
      return r;
    },
    keys,
  };
}
