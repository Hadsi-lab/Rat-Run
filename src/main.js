// Wires everything together: screens, the menu rat preview, the game and the cutscene.
import * as THREE from 'three';
import { state, save, resetSave, gearOn } from './state.js';
import { GEAR, LEVELS } from './items.js';
import { buildRat, animateRat } from './rat.js';
import { initCustomise } from './customise.js';
import { Game } from './game.js';
import { Cutscene } from './cutscene.js';
import { setupControls } from './input.js';
import * as audio from './audio.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.LinearToneMapping;
renderer.setClearColor(0x000000, 0);

// ---------- menu preview (the rat on the home & customise screens) ----------
const pScene = new THREE.Scene();
const pCam = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
pScene.add(new THREE.HemisphereLight('#ffffff', '#bba070', 1.4));
const key = new THREE.DirectionalLight('#ffffff', 1.6); key.position.set(2, 4, 3); pScene.add(key);
const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1, 0.15, 40), new THREE.MeshStandardMaterial({ color: '#ffd447', roughness: 0.5 }));
pedestal.position.y = -0.075; pScene.add(pedestal);
let pRat = null, pYaw = 0.5, pDragging = false;
function refreshRat() {
  if (pRat) pScene.remove(pRat.root);
  const gear = Object.fromEntries(GEAR.map((g) => [g.id, gearOn(g.id)]));
  pRat = buildRat(state.look, gear); pScene.add(pRat.root);
}
refreshRat();

// ---------- screens ----------
let mode = 'menu';
const game = new Game({
  onCheese: (v, left) => { updateCheese(); popCheese(v); if (game.level?.moon) updateMoonLeft(left); },
  onKey: (idx) => keyFound(idx),
  hud: (o) => updateHud(o),
});
const cutscene = new Cutscene();

function show(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
  mode = id === 'hud' ? 'game' : id === 'cutscene' ? 'cutscene' : 'menu';
  if (mode === 'menu' && game.running) game.stop();
  if (id === 'customise') custom.open();
  if (id === 'shop') renderShop();
  if (id === 'levels') renderLevels();
  if (id === 'settings') renderSettings();
  updateCheese();
}
document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { audio.click(); show(b.dataset.go); }));

function updateCheese() { document.querySelectorAll('.cheese-count').forEach((e) => (e.textContent = state.cheese)); }

// home: tap the rat to customise
$('#home-slot').addEventListener('click', () => { audio.click(); show('customise'); });
$('#btn-play').addEventListener('click', () => { audio.click(); show('levels'); });

// customise: drag to spin the rat
const custom = initCustomise($('#cust-tabs'), $('#cust-body'), refreshRat);
{
  const slot = $('#cust-slot'); let lx = 0;
  slot.addEventListener('pointerdown', (e) => { pDragging = true; lx = e.clientX; slot.setPointerCapture(e.pointerId); });
  slot.addEventListener('pointermove', (e) => { if (pDragging) { pYaw += (e.clientX - lx) * 0.012; lx = e.clientX; } });
  slot.addEventListener('pointerup', () => { pDragging = false; });
}

// ---------- shop ----------
function renderShop() {
  $('#shop-grid').innerHTML = GEAR.map((g) => {
    const owned = state.owned[g.id], on = state.gear[g.id];
    const btn = owned ? `<span class="buy ${on ? 'on' : ''}">${on ? 'Using ✓' : 'Use'}</span>` : `<span class="buy price ${state.cheese < g.price ? 'poor' : ''}">🧀 ${g.price}</span>`;
    return `<button class="shop-card ${owned ? 'owned' : ''}" data-id="${g.id}"><span class="ic">${g.icon}</span><b>${g.name}</b><small>${g.desc}</small>${btn}</button>`;
  }).join('');
  document.querySelectorAll('.shop-card').forEach((b) => b.onclick = () => {
    const g = GEAR.find((x) => x.id === b.dataset.id);
    if (state.owned[g.id]) { state.gear[g.id] = !state.gear[g.id]; audio.click(); }
    else if (state.cheese >= g.price) { state.cheese -= g.price; state.owned[g.id] = true; state.gear[g.id] = true; audio.buy(); toast(`You bought the ${g.name}! ${g.icon}`); }
    else { audio.nope(); toast(`You need ${g.price - state.cheese} more cheese 🧀`); }
    save(); refreshRat(); renderShop(); updateCheese();
  });
}

// ---------- level select ----------
function renderLevels() {
  const byCountry = [];
  LEVELS.forEach((L, i) => { let c = byCountry.find((x) => x.name === L.country); if (!c) byCountry.push(c = { name: L.country, flag: L.flag, levels: [] }); c.levels.push([L, i]); });
  $('#level-list').innerHTML = byCountry.map((c) => `
    <div class="country"><h3>${c.flag} ${c.name}</h3><div class="cities">${c.levels.map(([L, i]) => {
      const locked = i > state.unlocked;
      return `<button class="city ${locked ? 'locked' : ''} ${i === state.unlocked ? 'current' : ''}" data-i="${i}" ${locked ? 'disabled' : ''}>
        <span class="ic">${locked ? '🔒' : L.moon ? '🌕' : i < state.unlocked ? '🔑' : '🏙️'}</span><b>${L.city}</b>${i === state.unlocked && !L.moon ? '<small>Find the key!</small>' : ''}</button>`;
    }).join('')}</div></div>`).join('');
  document.querySelectorAll('.city:not(.locked)').forEach((b) => b.onclick = () => { audio.click(); startLevel(+b.dataset.i); });
}

function startLevel(i) {
  hideOverlay();
  show('hud');
  game.start(i);
  resize();
  const L = LEVELS[i];
  if (L.moon) showBanner('🌕 The Cheese Moon!', 'You made it! The whole moon is cheese. Collect every last bit!');
  else showBanner(`${L.flag} ${L.city}, ${L.country}`, 'Collect cheese and find the hidden key 🔑');
}

// ---------- HUD ----------
function updateHud(o) {
  if (o.level) {
    $('#hud-level').textContent = `${o.level.flag} ${o.level.city}`;
    $('#hud-sniff').classList.toggle('hidden', !o.gear.sniffer || o.level.moon);
    $('#hud-fuel').classList.toggle('hidden', !o.gear.jetpack);
    $('#hud-moon').classList.toggle('hidden', o.moonLeft == null);
    if (o.moonLeft != null) updateMoonLeft(o.moonLeft);
  }
  if (o.fuel != null) $('#hud-fuel i').style.width = `${o.fuel * 100}%`;
  if (o.sniff != null) {
    const d = o.sniff, [txt, cls] = d < 12 ? ['🔥 HOT!', 'hot'] : d < 30 ? ['🙂 Warm', 'warm'] : d < 60 ? ['🧊 Cool', 'cool'] : ['🥶 Cold', 'cold'];
    const el = $('#hud-sniff'); el.textContent = `👃 ${txt}`; el.className = `pill sniff ${cls}`;
  }
}
function updateMoonLeft(left) {
  $('#hud-moon').textContent = `🌕 ${left} left`;
  if (left === 0 && !state.moonDone) {
    state.moonDone = true; save();
    setTimeout(() => overlay(`<h2>🏆 You beat Rat Run!</h2><p>You ate the whole cheese moon. Legend.</p><button class="big-btn" data-act="home">Home</button><button class="big-btn alt" data-act="resume">Keep playing</button>`), 600);
  }
}
function popCheese(v) {
  const el = document.createElement('div'); el.className = 'pop'; el.textContent = `+${v} 🧀`;
  $('#hud').appendChild(el); setTimeout(() => el.remove(), 800);
  const pill = $('#hud .cheese-pill'); pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
}

let bannerT = null;
function showBanner(title, sub) {
  const b = $('#banner'); b.innerHTML = `<b>${title}</b><span>${sub}</span>`; b.classList.add('show');
  clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('show'), 3500);
}
let toastT = null;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200); }

// ---------- overlay (pause, key found, travel) ----------
function overlay(html) {
  const o = $('#overlay'); o.querySelector('.card').innerHTML = html; o.classList.remove('hidden'); game.paused = true;
  o.querySelectorAll('[data-act]').forEach((b) => b.onclick = () => {
    audio.click(); const a = b.dataset.act;
    if (a === 'resume') { hideOverlay(); }
    if (a === 'home') { hideOverlay(); show('home'); }
    if (a === 'reset') { hideOverlay(); doReset(); }
  });
}
function hideOverlay() { $('#overlay').classList.add('hidden'); game.paused = false; }
$('#btn-pause').addEventListener('click', () => { audio.click(); overlay(`<h2>Paused</h2><button class="big-btn" data-act="resume">▶ Resume</button><button class="big-btn alt" data-act="home">🏠 Home</button>`); });

function keyFound(idx) {
  const next = idx + 1, L = LEVELS[idx], N = LEVELS[next];
  if (next > state.unlocked) { state.unlocked = next; save(); }
  overlay(`<div class="big-emoji spin">🔑</div><h2>You found the key!</h2><p>${N.moon ? 'It unlocks… a spaceship?!' : `It unlocks ${N.city}${N.country !== L.country ? `, ${N.country}` : ''}!`}</p>`);
  setTimeout(() => travel(L, N, next), 2600);
}
function travel(L, N, next) {
  if (N.moon) {
    hideOverlay(); game.stop(); show('cutscene'); audio.whoosh();
    cutscene.start(state.look, () => startLevel(next)); resize();
    return;
  }
  const plane = N.country !== L.country;
  audio.whoosh();
  overlay(`<div class="travel ${plane ? 'plane' : 'train'}"><span>${plane ? '✈️' : '🚆'}</span></div>
    <h2>${plane ? `Flying to ${N.flag} ${N.country}` : `Taking the train`}</h2><p>Next stop: <b>${N.city}</b></p>`);
  setTimeout(() => startLevel(next), 2800);
}
$('#cutscene').addEventListener('click', () => cutscene.skip());

// ---------- settings ----------
function renderSettings() {
  const s = state.settings;
  $('#set-track').innerHTML = audio.TRACK_NAMES.map((n) => `<option ${n === s.track ? 'selected' : ''}>${n}</option>`).join('');
  $('#set-volume').value = s.volume; $('#set-bright').value = s.brightness;
}
$('#set-track').addEventListener('change', (e) => { state.settings.track = e.target.value; save(); audio.initAudio(); audio.playTrack(e.target.value); });
$('#set-volume').addEventListener('input', (e) => { state.settings.volume = +e.target.value; save(); audio.setVolume(+e.target.value); });
$('#set-bright').addEventListener('input', (e) => { state.settings.brightness = +e.target.value; save(); applyBrightness(); });
$('#set-reset').addEventListener('click', () => {
  overlay(`<h2>Start over?</h2><p>This deletes your cheese, gear and unlocked cities.</p><button class="big-btn" data-act="reset">Yes, start over</button><button class="big-btn alt" data-act="resume">No, keep my stuff</button>`);
});
function doReset() { resetSave(); refreshRat(); renderSettings(); updateCheese(); applyBrightness(); audio.setVolume(state.settings.volume); audio.playTrack(state.settings.track); toast('Fresh start!'); }
function applyBrightness() { renderer.toneMappingExposure = state.settings.brightness; }
applyBrightness();
audio.setVolume(state.settings.volume);
audio.playTrack(state.settings.track); // starts once audio is unlocked by a tap

// browsers need a tap before sound can play
addEventListener('pointerdown', () => { audio.initAudio(); }, { once: false, passive: true });
addEventListener('keydown', () => { audio.initAudio(); });

setupControls({ move: $('#joy-move'), look: $('#joy-look'), jump: $('#btn-jump'), lookArea: $('#look-area') });

// ---------- render loop ----------
let W = 0, Hh = 0;
function resize() {
  W = innerWidth; Hh = innerHeight; renderer.setSize(W, Hh, false);
  game.resize(W, Hh); cutscene.resize(W, Hh);
}
addEventListener('resize', resize); resize();

let last = performance.now(), tt = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; tt += dt;
  if (innerWidth !== W || innerHeight !== Hh) resize();
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, W, Hh);
  if (mode === 'game') {
    game.update(dt);
    renderer.render(game.scene, game.camera);
  } else if (mode === 'cutscene') {
    cutscene.update(dt);
    renderer.render(cutscene.scene, cutscene.camera);
  } else {
    renderer.clear();
    const slot = document.querySelector('.screen.active .preview-slot');
    if (slot && pRat) {
      const r = slot.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        if (!pDragging && !slot.id.startsWith('cust')) pYaw += dt * 0.6;
        pRat.root.rotation.y = pYaw; pedestal.rotation.y = pYaw;
        animateRat(pRat, tt, 0, false, { wave: true });
        const s = state.look.size || 1;
        pCam.aspect = r.width / r.height; pCam.position.set(0, 0.9 * s, 4.6 * Math.max(1, s * 0.9) / Math.min(1, pCam.aspect * 1.1)); pCam.lookAt(0, 0.7 * s, 0); pCam.updateProjectionMatrix();
        const y = Hh - r.bottom;
        renderer.setScissorTest(true);
        renderer.setScissor(r.left, y, r.width, r.height); renderer.setViewport(r.left, y, r.width, r.height);
        renderer.render(pScene, pCam);
      }
    }
  }
  requestAnimationFrame(frame);
}
show('home');
requestAnimationFrame(frame);

// handy for testing in the browser console
window.ratrun = { state, game, startLevel, show };
