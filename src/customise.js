// Customise screen: tabs for accessories, colours, hair, size and design.
import { ACCESSORIES, accById, HAIRSTYLES, DESIGNS, SWATCHES } from './items.js';
import { state, save } from './state.js';
import * as audio from './audio.js';

const TABS = [
  ['acc', 'Accessories'], ['acccol', 'Accessory colours'], ['fur', 'Mouse colours'],
  ['hair', 'Hairstyle'], ['haircol', 'Hair colour'], ['size', 'Mouse size'], ['design', 'Mouse design'],
];

// ---- colour helpers ----
function hexToHsl(hex) {
  const n = parseInt(hex.slice(1), 16); let r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
  }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}
function hslToHex(h, s, l) {
  s /= 100; l /= 100; const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return '#' + [f(0), f(8), f(4)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

// Colour picker with "Grid" and "Spectrum + sliders" modes (like the drawing).
let pickerMode = 'grid';
export function colorPicker(el, value, onPick) {
  el.innerHTML = `
    <div class="subtabs"><button data-m="grid">Grid</button><button data-m="spec">Spectrum + sliders</button></div>
    <div class="picker-body"></div>`;
  const bodyEl = el.querySelector('.picker-body');
  const draw = () => {
    el.querySelectorAll('.subtabs button').forEach((b) => b.classList.toggle('on', b.dataset.m === pickerMode));
    if (pickerMode === 'grid') {
      bodyEl.innerHTML = `<div class="swatches">${SWATCHES.map((c) => `<button class="swatch ${c === value ? 'on' : ''}" style="background:${c}" data-c="${c}" aria-label="${c}"></button>`).join('')}</div>`;
      bodyEl.querySelectorAll('.swatch').forEach((b) => b.onclick = () => { value = b.dataset.c; onPick(value); audio.click(); draw(); });
    } else {
      let [h, s, l] = hexToHsl(value);
      bodyEl.innerHTML = `
        <canvas class="spectrum" width="360" height="120"></canvas>
        <div class="sliders">
          <label>Colour <input type="range" min="0" max="359" data-k="h"></label>
          <label>Strength <input type="range" min="0" max="100" data-k="s"></label>
          <label>Lightness <input type="range" min="5" max="95" data-k="l"></label>
          <span class="preview-dot"></span>
        </div>`;
      const cv = bodyEl.querySelector('canvas'), g = cv.getContext('2d');
      const hue = g.createLinearGradient(0, 0, 360, 0);
      for (let i = 0; i <= 12; i++) hue.addColorStop(i / 12, `hsl(${i * 30},100%,50%)`);
      g.fillStyle = hue; g.fillRect(0, 0, 360, 120);
      const v = g.createLinearGradient(0, 0, 0, 120);
      v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(0.5, 'rgba(255,255,255,0)'); v.addColorStop(0.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)');
      g.fillStyle = v; g.fillRect(0, 0, 360, 120);
      const sl = Object.fromEntries([...bodyEl.querySelectorAll('input')].map((i) => [i.dataset.k, i]));
      const dot = bodyEl.querySelector('.preview-dot');
      const sync = () => { sl.h.value = h; sl.s.value = s; sl.l.value = l; value = hslToHex(h, s, l); dot.style.background = value; };
      sync();
      Object.values(sl).forEach((i) => i.oninput = () => { h = +sl.h.value; s = +sl.s.value; l = +sl.l.value; sync(); onPick(value); });
      const pick = (e) => {
        const r = cv.getBoundingClientRect();
        const x = Math.max(0, Math.min(359, ((e.clientX - r.left) / r.width) * 360)), y = Math.max(0, Math.min(119, ((e.clientY - r.top) / r.height) * 120));
        const d = g.getImageData(x, y, 1, 1).data;
        [h, s, l] = hexToHsl('#' + [d[0], d[1], d[2]].map((n) => n.toString(16).padStart(2, '0')).join(''));
        sync(); onPick(value);
      };
      let down = false;
      cv.onpointerdown = (e) => { down = true; cv.setPointerCapture(e.pointerId); pick(e); };
      cv.onpointermove = (e) => { if (down) pick(e); };
      cv.onpointerup = () => { down = false; };
    }
  };
  el.querySelectorAll('.subtabs button').forEach((b) => b.onclick = () => { pickerMode = b.dataset.m; draw(); });
  draw();
}

export function initCustomise(tabsEl, bodyEl, onChange) {
  let tab = 'acc', accSel = null, furPart = 'fur';
  const changed = () => { save(); onChange(); };

  tabsEl.innerHTML = TABS.map(([id, name]) => `<button data-t="${id}">${name}</button>`).join('');
  tabsEl.querySelectorAll('button').forEach((b) => b.onclick = () => { tab = b.dataset.t; audio.click(); render(); });

  const grid = (items, isOn, onTap, extra = () => '') =>
    `<div class="grid">${items.map((it) => `<button class="card ${isOn(it) ? 'on' : ''}" data-id="${it.id}"><span class="ic">${it.icon}</span><span class="nm">${it.name}</span>${extra(it)}</button>`).join('')}</div>`;

  function render() {
    const L = state.look;
    tabsEl.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
    bodyEl.innerHTML = '';
    if (tab === 'acc') {
      bodyEl.innerHTML = `<p class="hint">Outfits are free! Tap to wear, tap again to take off.</p>` +
        grid(ACCESSORIES, (a) => L.acc[a.slot] === a.id, null, () => `<span class="tag">FREE</span>`);
      bodyEl.querySelectorAll('.card').forEach((b) => b.onclick = () => {
        const a = accById[b.dataset.id]; L.acc[a.slot] = L.acc[a.slot] === a.id ? null : a.id; audio.click(); changed(); render();
      });
    } else if (tab === 'acccol') {
      const worn = Object.values(L.acc).filter(Boolean);
      if (!worn.length) { bodyEl.innerHTML = `<p class="hint">Put on an accessory first, then come back to colour it.</p>`; return; }
      if (!worn.includes(accSel)) accSel = worn[0];
      bodyEl.innerHTML = `<div class="chips">${worn.map((id) => `<button class="chip ${id === accSel ? 'on' : ''}" data-id="${id}">${accById[id].icon} ${accById[id].name}</button>`).join('')}</div><div class="pick"></div>`;
      bodyEl.querySelectorAll('.chip').forEach((b) => b.onclick = () => { accSel = b.dataset.id; render(); });
      colorPicker(bodyEl.querySelector('.pick'), L.accColors[accSel] || accById[accSel].color, (c) => { L.accColors[accSel] = c; changed(); });
    } else if (tab === 'fur') {
      const parts = [['fur', 'Fur'], ['skin', 'Ears, nose & tail'], ['pattern', 'Pattern']];
      bodyEl.innerHTML = `<div class="chips">${parts.map(([k, n]) => `<button class="chip ${k === furPart ? 'on' : ''}" data-k="${k}">${n}</button>`).join('')}</div><div class="pick"></div>`;
      bodyEl.querySelectorAll('.chip').forEach((b) => b.onclick = () => { furPart = b.dataset.k; render(); });
      colorPicker(bodyEl.querySelector('.pick'), L[furPart], (c) => { L[furPart] = c; changed(); });
    } else if (tab === 'hair') {
      bodyEl.innerHTML = grid(HAIRSTYLES, (h) => L.hair === h.id);
      bodyEl.querySelectorAll('.card').forEach((b) => b.onclick = () => { L.hair = b.dataset.id; audio.click(); changed(); render(); });
    } else if (tab === 'haircol') {
      bodyEl.innerHTML = `<div class="pick"></div>`;
      colorPicker(bodyEl.querySelector('.pick'), L.hairColor, (c) => { L.hairColor = c; changed(); });
    } else if (tab === 'size') {
      bodyEl.innerHTML = `
        <div class="size-row"><span>🐭</span><input type="range" min="0.7" max="1.4" step="0.01" value="${L.size}" class="size-slider" aria-label="Mouse size"><span style="font-size:1.8em">🐀</span></div>
        <div class="chips center">${[['Tiny', 0.75], ['Normal', 1], ['Chonky', 1.35]].map(([n, v]) => `<button class="chip" data-v="${v}">${n}</button>`).join('')}</div>`;
      const s = bodyEl.querySelector('.size-slider');
      s.oninput = () => { L.size = +s.value; changed(); };
      bodyEl.querySelectorAll('.chip').forEach((b) => b.onclick = () => { L.size = +b.dataset.v; s.value = L.size; audio.click(); changed(); });
    } else if (tab === 'design') {
      bodyEl.innerHTML = grid(DESIGNS, (d) => L.design === d.id) + `<p class="hint">Change the pattern colour in <b>Mouse colours → Pattern</b>.</p>`;
      bodyEl.querySelectorAll('.card').forEach((b) => b.onclick = () => { L.design = b.dataset.id; audio.click(); changed(); render(); });
    }
  }
  return { open() { render(); } };
}
