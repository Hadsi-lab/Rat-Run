// Player profile (name + picture) and the home screen background editor.
import * as THREE from 'three';
import { state, save } from './state.js';
import { buildRat } from './rat.js';
import { colorPicker } from './customise.js';
import * as audio from './audio.js';

// ---------- profile pictures ----------
const PRESETS = {
  white:  { name: 'White mouse', look: { fur: '#f4f1ea', skin: '#f2a7b0', pattern: '#ddd', design: 'plain' } },
  brown:  { name: 'Brown rat',   look: { fur: '#7a5a3e', skin: '#d99a8e', pattern: '#4a3424', design: 'plain' } },
  black:  { name: 'Black rat',   look: { fur: '#2a2624', skin: '#b98b86', pattern: '#111', design: 'plain' } },
  hooded: { name: 'Hooded rat',  look: { fur: '#f1ece4', skin: '#f0a5a5', pattern: '#3a3330', design: 'patches' } },
  golden: { name: 'Golden rat',  look: { fur: '#d9a95b', skin: '#eaa79a', pattern: '#a87a32', design: 'plain' } },
};
const CHEESE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#7fbf5a"/><polygon points="18,62 96,10 100,98" fill="#ffd447" stroke="#2b1d14" stroke-width="4" stroke-linejoin="round"/><polygon points="18,62 100,98 86,108 14,74" fill="#e8a910" stroke="#2b1d14" stroke-width="4" stroke-linejoin="round"/><g fill="#e8a910" stroke="#2b1d14" stroke-width="2.5"><ellipse cx="66" cy="34" rx="7" ry="8"/><ellipse cx="82" cy="40" rx="5" ry="7"/><ellipse cx="62" cy="58" rx="8" ry="7"/><ellipse cx="84" cy="66" rx="6" ry="8"/><ellipse cx="40" cy="68" rx="7" ry="5"/></g></svg>`;
const MOON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#0b1030"/><circle cx="20" cy="20" r="1.5" fill="#fff"/><circle cx="100" cy="30" r="1.5" fill="#fff"/><circle cx="90" cy="100" r="1.5" fill="#fff"/><circle cx="60" cy="60" r="38" fill="#ffd447" stroke="#2b1d14" stroke-width="3"/><g fill="#e2a91a"><circle cx="48" cy="50" r="8"/><circle cx="72" cy="70" r="10"/><circle cx="70" cy="42" r="5"/><circle cx="46" cy="76" r="5"/></g></svg>`;
const svgURL = (s) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;

let ar = null, arT = null, aScene, aCam;
function ratPicture(look) {
  if (!ar) {
    ar = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    ar.setSize(192, 192); ar.toneMapping = THREE.ACESFilmicToneMapping;
    aScene = new THREE.Scene();
    aScene.add(new THREE.HemisphereLight('#ffffff', '#806a50', 1.6));
    const d = new THREE.DirectionalLight('#ffffff', 2.4); d.position.set(2, 3, 4); aScene.add(d);
    aCam = new THREE.PerspectiveCamera(30, 1, 0.01, 20);
  }
  const r = buildRat({ ...look, size: 1 });
  r.root.rotation.y = -0.6; aScene.add(r.root); r.root.updateMatrixWorld(true);
  const head = new THREE.Vector3(); r.head.getWorldPosition(head);
  aCam.position.set(head.x - 0.25, head.y + 0.1, head.z + 0.85); aCam.lookAt(head.x, head.y - 0.02, head.z);
  ar.setClearColor('#bfe3ff', 1); ar.render(aScene, aCam);
  const url = ar.domElement.toDataURL('image/png');
  aScene.remove(r.root); r.root.traverse((o) => { o.geometry?.dispose(); });
  clearTimeout(arT); arT = setTimeout(() => { ar.dispose(); ar.forceContextLoss(); ar = null; }, 1500); // free the extra 3D view
  return url;
}

const cache = {};
export function avatarURL(id = state.profile.avatar) {
  if (id === 'cheese') return svgURL(CHEESE_SVG);
  if (id === 'moon') return svgURL(MOON_SVG);
  if (id === 'myrat') return ratPicture(state.look);              // always up to date with Customise
  if (PRESETS[id]) return (cache[id] ||= ratPicture({ ...state.look, acc: {}, hair: 'none', ...PRESETS[id].look }));
  return svgURL(CHEESE_SVG);
}
export const AVATARS = [['myrat', 'My rat'], ...Object.entries(PRESETS).map(([k, v]) => [k, v.name]), ['cheese', 'Cheese'], ['moon', 'Cheese moon']];

// Settings: picture on the left, name next to it, picture choices underneath
export function renderProfile(el, onChange) {
  const p = state.profile;
  el.innerHTML = `
    <div class="profile-row">
      <button class="avatar big" id="pf-avatar" aria-label="Change profile picture"><img alt="" src="${avatarURL()}"><span>✏️</span></button>
      <label class="name-field"><span>Your name</span><input id="pf-name" maxlength="16" placeholder="Type a nickname" autocomplete="off" value="${(p.name || '').replace(/"/g, '&quot;')}"></label>
    </div>
    <div class="avatar-grid hidden" id="pf-grid"></div>`;
  const grid = el.querySelector('#pf-grid');
  el.querySelector('#pf-avatar').onclick = () => {
    audio.click();
    if (!grid.classList.contains('hidden')) { grid.classList.add('hidden'); return; }
    grid.innerHTML = AVATARS.map(([id, name]) => `<button class="avatar-opt ${id === p.avatar ? 'on' : ''}" data-id="${id}"><img alt="" src="${avatarURL(id)}"><span>${name}</span></button>`).join('');
    grid.classList.remove('hidden');
    grid.querySelectorAll('.avatar-opt').forEach((b) => b.onclick = () => { p.avatar = b.dataset.id; save(); audio.click(); renderProfile(el, onChange); onChange(); });
  };
  const name = el.querySelector('#pf-name');
  name.addEventListener('input', () => { p.name = name.value.trim().slice(0, 16); save(); onChange(); });
  name.addEventListener('keydown', (e) => e.stopPropagation()); // typing WASD shouldn't move the rat
}

// ---------- background ----------
export const PATTERNS = [['none', 'None', '🚫'], ['holes', 'Cheese holes', '🧀'], ['dots', 'Dots', '🔵'], ['stripes', 'Stripes', '〰️'], ['checks', 'Checks', '🏁'],
  ['stars', 'Stars', '⭐'], ['hearts', 'Hearts', '💗'], ['zigzag', 'Zigzag', '⚡'], ['paws', 'Paw prints', '🐾']];

function patternURL(kind, color, alpha) {
  if (kind === 'none') return null;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.globalAlpha = alpha; g.fillStyle = color; g.strokeStyle = color; g.lineWidth = 5; g.lineCap = 'round';
  const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  switch (kind) {
    case 'holes': dot(14, 16, 9); dot(46, 40, 12); dot(20, 52, 5); dot(54, 10, 4); break;
    case 'dots': dot(16, 16, 6); dot(48, 48, 6); break;
    case 'stripes': for (let i = -64; i < 128; i += 22) { g.beginPath(); g.moveTo(i, 64); g.lineTo(i + 64, 0); g.stroke(); } break;
    case 'checks': g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32); break;
    case 'stars': case 'hearts': g.font = '26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(kind === 'stars' ? '★' : '♥', 16, 18); g.fillText(kind === 'stars' ? '★' : '♥', 48, 48); break;
    case 'zigzag': g.beginPath(); g.moveTo(0, 22); for (let x = 0; x <= 64; x += 16) g.lineTo(x, x % 32 ? 12 : 30); g.stroke(); g.beginPath(); g.moveTo(0, 54); for (let x = 0; x <= 64; x += 16) g.lineTo(x, x % 32 ? 44 : 62); g.stroke(); break;
    case 'paws': for (const [x, y] of [[18, 20], [48, 48]]) { dot(x, y + 6, 6); dot(x - 7, y - 3, 3); dot(x, y - 6, 3); dot(x + 7, y - 3, 3); } break;
  }
  return c.toDataURL();
}

export function applyBackground() {
  const b = state.bg;
  const base = b.mode === 'solid' ? `linear-gradient(${b.c1}, ${b.c1})`
    : b.mode === 'radial' ? `radial-gradient(circle at 50% 40%, ${b.c1}, ${b.c2})`
    : `linear-gradient(${b.angle}deg, ${b.c1}, ${b.c2})`;
  const pat = patternURL(b.pattern, b.pc, b.po);
  document.body.style.setProperty('--bg', pat ? `url(${pat}) repeat, ${base}` : base);
}

export function renderBackgroundEditor(el) {
  let part = 'c1';
  const draw = () => {
    const b = state.bg;
    const parts = b.mode === 'solid' ? [['c1', 'Colour']] : [['c1', 'Colour 1'], ['c2', 'Colour 2']];
    if (b.pattern !== 'none') parts.push(['pc', 'Pattern colour']);
    if (!parts.find(([k]) => k === part)) part = 'c1';
    el.innerHTML = `
      <div class="bg-section"><b>Style</b><div class="chips">${[['solid', 'One colour'], ['blend', 'Two colours blending'], ['radial', 'Glow from the middle']].map(([k, n]) => `<button class="chip ${b.mode === k ? 'on' : ''}" data-mode="${k}">${n}</button>`).join('')}</div></div>
      ${b.mode === 'blend' ? `<label class="bg-slider"><b>Blend direction</b><input type="range" id="bg-angle" min="0" max="360" value="${b.angle}"></label>` : ''}
      <div class="bg-section"><b>Pattern</b><div class="grid small">${PATTERNS.map(([k, n, ic]) => `<button class="card ${b.pattern === k ? 'on' : ''}" data-pat="${k}"><span class="ic">${ic}</span><span class="nm">${n}</span></button>`).join('')}</div></div>
      ${b.pattern !== 'none' ? `<label class="bg-slider"><b>Pattern strength</b><input type="range" id="bg-po" min="0.05" max="1" step="0.01" value="${b.po}"></label>` : ''}
      <div class="bg-section"><b>Colours</b><div class="chips">${parts.map(([k, n]) => `<button class="chip ${k === part ? 'on' : ''}" data-part="${k}"><i class="sw" style="background:${b[k]}"></i>${n}</button>`).join('')}</div><div class="pick"></div></div>
      <button class="small-btn" id="bg-reset">Back to the cheesy default</button>`;
    el.querySelectorAll('[data-mode]').forEach((x) => x.onclick = () => { b.mode = x.dataset.mode; done(); });
    el.querySelectorAll('[data-pat]').forEach((x) => x.onclick = () => { b.pattern = x.dataset.pat; done(); });
    el.querySelectorAll('[data-part]').forEach((x) => x.onclick = () => { part = x.dataset.part; draw(); });
    const ang = el.querySelector('#bg-angle'); if (ang) ang.oninput = () => { b.angle = +ang.value; save(); applyBackground(); };
    const po = el.querySelector('#bg-po'); if (po) po.oninput = () => { b.po = +po.value; save(); applyBackground(); };
    el.querySelector('#bg-reset').onclick = () => { Object.assign(b, { mode: 'blend', c1: '#ffe58a', c2: '#ffc93c', angle: 180, pattern: 'holes', pc: '#fff3b8', po: 0.6 }); done(); };
    colorPicker(el.querySelector('.pick'), b[part], (c) => { b[part] = c; save(); applyBackground(); const sw = el.querySelector(`[data-part="${part}"] .sw`); if (sw) sw.style.background = c; });
  };
  const done = () => { audio.click(); save(); applyBackground(); draw(); };
  draw();
}
