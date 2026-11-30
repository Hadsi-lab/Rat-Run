// Joysticks (touch/mouse), keyboard and drag-to-look.
const keys = new Set();
const joyMove = { x: 0, y: 0 }, joyLook = { x: 0, y: 0 };
let jumpBtn = false, jumpPressed = false, dragX = 0, dragY = 0;
let itemBtn = false, itemPressed = false, duckPressed = false, povPressed = false;

addEventListener('keydown', (e) => {
  if (e.code === 'Space') { if (!keys.has('Space')) jumpPressed = true; e.preventDefault(); }
  if (e.code === 'KeyF' && !keys.has('KeyF')) itemPressed = true;
  if (e.code === 'KeyC' && !keys.has('KeyC')) duckPressed = true;
  if (e.code === 'KeyV' && !keys.has('KeyV')) povPressed = true;
  keys.add(e.code);
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

export function setupJoystick(el, target) {
  const knob = el.querySelector('.knob');
  let id = null, cx = 0, cy = 0, rad = 1;
  const update = (e) => {
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const d = Math.hypot(dx, dy), m = rad * 0.65;
    if (d > m) { dx *= m / d; dy *= m / d; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    target.x = dx / m; target.y = dy / m;
  };
  el.addEventListener('pointerdown', (e) => {
    id = e.pointerId; el.setPointerCapture(id);
    const r = el.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; rad = r.width / 2;
    update(e); e.preventDefault();
  });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === id) update(e); });
  const end = (e) => { if (e.pointerId !== id) return; id = null; knob.style.transform = ''; target.x = target.y = 0; };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}

export function setupControls({ move, look, jump, lookArea, item, duck, pov }) {
  item.addEventListener('pointerdown', (e) => { itemBtn = true; itemPressed = true; item.setPointerCapture(e.pointerId); e.preventDefault(); });
  const iup = () => { itemBtn = false; };
  item.addEventListener('pointerup', iup); item.addEventListener('pointercancel', iup);
  duck.addEventListener('pointerdown', (e) => { duckPressed = true; e.preventDefault(); });
  pov.addEventListener('click', () => { povPressed = true; });
  setupJoystick(move, joyMove);
  setupJoystick(look, joyLook);
  jump.addEventListener('pointerdown', (e) => { jumpBtn = true; jumpPressed = true; jump.setPointerCapture(e.pointerId); e.preventDefault(); });
  const up = () => { jumpBtn = false; };
  jump.addEventListener('pointerup', up); jump.addEventListener('pointercancel', up);
  // drag anywhere else on the screen to turn the camera
  let did = null, lx = 0, ly = 0;
  lookArea.addEventListener('pointerdown', (e) => { did = e.pointerId; lx = e.clientX; ly = e.clientY; lookArea.setPointerCapture(did); });
  lookArea.addEventListener('pointermove', (e) => { if (e.pointerId !== did) return; dragX += e.clientX - lx; dragY += e.clientY - ly; lx = e.clientX; ly = e.clientY; });
  const end = (e) => { if (e.pointerId === did) did = null; };
  lookArea.addEventListener('pointerup', end); lookArea.addEventListener('pointercancel', end);
}

export function readInput() {
  let mx = joyMove.x, my = joyMove.y;
  if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
  if (keys.has('KeyA')) mx -= 1;
  if (keys.has('KeyD')) mx += 1;
  const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
  let lx = joyLook.x, ly = joyLook.y;
  if (keys.has('ArrowLeft') || keys.has('KeyQ')) lx -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyE')) lx += 1;
  const out = { mx, my, lx: Math.max(-1, Math.min(1, lx)), ly, jumpHeld: jumpBtn || keys.has('Space'), jumpPressed, dragX, dragY,
    itemHeld: itemBtn || keys.has('KeyF'), itemPressed, duckPressed, povPressed };
  jumpPressed = itemPressed = duckPressed = povPressed = false; dragX = dragY = 0;
  return out;
}

export function resetInput() { joyMove.x = joyMove.y = joyLook.x = joyLook.y = 0; jumpBtn = false; jumpPressed = false; dragX = dragY = 0; itemBtn = itemPressed = duckPressed = povPressed = false; }
