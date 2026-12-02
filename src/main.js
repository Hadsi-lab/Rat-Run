// Wires everything together: screens, the menu rat, the map, the game and the cutscene.
import * as THREE from 'three';
import { state, save, resetSave, itemOn, gearObj } from './state.js';
import { GEAR, LEVELS, OLD_ORDER } from './items.js';
import { buildRat, animateRat } from './rat.js';
import { initCustomise } from './customise.js';
import { Game } from './game.js';
import { Cutscene } from './cutscene.js';
import { Globe } from './globe.js';
import { setupControls } from './input.js';
import * as audio from './audio.js';
import { GREETINGS } from './ratfolk.js';
import { avatarURL, renderProfile, applyBackground, renderBackgroundEditor } from './profile.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
const PHONE = matchMedia('(pointer: coarse)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio, PHONE ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.setClearColor(0x000000, 0);

// ---------- menu rat ----------
const pScene = new THREE.Scene();
const pCam = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
pScene.add(new THREE.HemisphereLight('#ffffff', '#bba070', 1.4));
const keyLight = new THREE.DirectionalLight('#ffffff', 1.6); keyLight.position.set(2, 4, 3); pScene.add(keyLight);
const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.32, 0.1, 48), new THREE.MeshStandardMaterial({ color: '#6f9f4a', roughness: 1 }));
pedestal.position.y = -0.05; pedestal.receiveShadow = true; pScene.add(pedestal);
keyLight.castShadow = true; keyLight.shadow.mapSize.set(1024, 1024);
let pRat = null, pYaw = 0.5, pDragging = false;
function refreshRat() {
  if (pRat) pScene.remove(pRat.root);
  pRat = buildRat(state.look, gearObj()); pScene.add(pRat.root);
  if (pRat.board) { pRat.board.visible = false; pRat.baseY = 0; }
}
// saves from before the world tour got bigger: move progress onto the new route
if (state.route !== 2) {
  const id = OLD_ORDER[state.unlocked] || 'sydney', n = LEVELS.findIndex((L) => L.id === id);
  state.unlocked = Math.max(0, n); state.route = 2; save();
}
refreshRat();

// ---------- game, globe, cutscene ----------
let mode = 'menu', returnTo = 'home';
const game = new Game({
  onCheese: (v) => { updateCheese(); popCheese(v); },
  onKey: (idx) => keyFound(idx),
  onCaught: (kind) => chefCaught(kind),
  onBorder: (to, side, z) => crossBorder(to, side, z),
  onShop: () => openShopBar(),
  onHurt: (msg) => { toast(msg); updateCheese(); },
  hud: (o) => updateHud(o),
  toast: (m) => toast(m),
});
const cutscene = new Cutscene();
const globe = new Globe($('#map-labels'), (i) => { audio.click(); startLevel(i); });
globe.bind($('#map-slot'));

// ---------- screens ----------
function show(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
  mode = id === 'hud' ? 'game' : id === 'cutscene' ? 'cutscene' : id === 'loading' ? 'loading' : 'menu';
  document.body.classList.toggle('space', id === 'map');
  if (id === 'customise') custom.open();
  if (id === 'shop') renderShop();
  if (id === 'items') renderItems();
  if (id === 'settings') renderSettings();
  if (id === 'map') globe.refresh(state.unlocked);
  if (id === 'home') renderHome();
  if (id === 'background') renderBackgroundEditor($('#bg-body'));
  if (id === 'settings') renderProfile($('#profile-box'), () => {});
  updateCheese();
}
const inGame = () => game.running && !game.done;
// nav buttons remember where to come back to (home, or straight back into the game)
document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => {
  audio.click(); returnTo = b.closest('#hud') ? 'hud' : 'home'; show(b.dataset.go);
}));
document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => { audio.click(); goBack(); }));
function goBack() {
  if (returnTo === 'hud' && inGame()) { refreshGameItem(); show('hud'); } else show('home');
}

function updateCheese() { document.querySelectorAll('.cheese-count').forEach((e) => (e.textContent = state.cheese)); }

// ---------- home / pause ----------
function renderHome() {
  const L = inGame() ? game.level : LEVELS[state.unlocked];
  $('#btn-resume').textContent = !inGame() && state.unlocked === 0 && state.cheese === 0 ? 'PLAY' : 'RESUME';
  $('#home-where').textContent = inGame() ? `You're in ${L.flag} ${L.city}` : `Next: ${L.flag} ${L.city}`;
  $('#home-avatar').src = avatarURL();
  $('#home-name').textContent = state.profile.name || 'Name me ✏️';
}
$('#home-slot').addEventListener('click', () => { audio.click(); returnTo = 'home'; show('customise'); });
$('#btn-resume').addEventListener('click', () => {
  audio.click();
  if (inGame()) { refreshGameItem(); show('hud'); } else startLevel(state.unlocked);
});
$('#btn-pause').addEventListener('click', () => {
  audio.click();
  overlay(`<div class="big-emoji">⏸️</div><h2>Paused</h2><button class="big-btn" data-act="resume">▶ Resume</button><button class="big-btn alt" data-act="home">🏠 Home</button>`);
});

const custom = initCustomise($('#cust-tabs'), $('#cust-body'), refreshRat);
{
  const slot = $('#cust-slot'); let lx = 0;
  slot.addEventListener('pointerdown', (e) => { pDragging = true; lx = e.clientX; slot.setPointerCapture(e.pointerId); });
  slot.addEventListener('pointermove', (e) => { if (pDragging) { pYaw += (e.clientX - lx) * 0.012; lx = e.clientX; } });
  slot.addEventListener('pointerup', () => { pDragging = false; });
}

// ---------- shop & items ----------
function renderShop() {
  $('#shop-grid').innerHTML = GEAR.map((g) => {
    const owned = state.owned[g.id];
    const btn = owned ? `<span class="buy on">Owned ✓</span>` : `<span class="buy price ${state.cheese < g.price ? 'poor' : ''}">🧀 ${g.price}</span>`;
    return `<button class="shop-card ${owned ? 'owned' : ''}" data-id="${g.id}"><span class="ic">${g.icon}</span><b>${g.name}</b><small>${g.desc}</small>${btn}</button>`;
  }).join('');
  document.querySelectorAll('#shop-grid .shop-card').forEach((b) => b.onclick = () => { buyGear(b.dataset.id); renderShop(); });
}
function buyGear(id) {
  const g = GEAR.find((x) => x.id === id);
  if (state.owned[g.id]) { state.item = g.id; save(); refreshRat(); refreshGameItem(); audio.click(); say(`Your ${g.name} is ready on the ITEM button!`); return; }
  if (state.cheese >= g.price) { state.cheese -= g.price; state.owned[g.id] = true; state.item = g.id; audio.buy(); say(`One ${g.name}, coming up! Enjoy! ${g.icon}`); toast(`You bought the ${g.name}! It's on your ITEM button.`); }
  else { audio.nope(); say(`Ooh, you need ${g.price - state.cheese} more cheese for that one.`); }
  save(); refreshRat(); refreshGameItem(); updateCheese();
  if (game.shopMode) renderShopBar();
}

// ---------- the market stall in the city ----------
function say(text) { const s = $('#shop-speech'); if (s) s.textContent = text; }
function renderShopBar() {
  $('#shopbar-items').innerHTML = GEAR.map((g) => {
    const owned = state.owned[g.id], on = state.item === g.id;
    const btn = owned ? `<span class="buy ${on ? 'on' : ''}">${on ? 'Using ✓' : 'Use'}</span>` : `<span class="buy price ${state.cheese < g.price ? 'poor' : ''}">🧀 ${g.price}</span>`;
    return `<button class="shop-card ${on ? 'selected' : ''}" data-id="${g.id}"><span class="ic">${g.icon}</span><b>${g.name}</b><small>${g.desc}</small>${btn}</button>`;
  }).join('');
  document.querySelectorAll('#shopbar-items .shop-card').forEach((b) => b.onclick = () => buyGear(b.dataset.id));
  updateCheese();
}
function openShopBar() {
  $('#hud').classList.add('shopping'); $('#shopbar').classList.remove('hidden'); $('#banner').classList.remove('show');
  say(GREETINGS[game.level.country] || 'Welcome! Take a look!'); renderShopBar(); audio.squeak?.();
}
function closeShopBar() { $('#hud').classList.remove('shopping'); $('#shopbar').classList.add('hidden'); }
function goShopping() {
  if (inGame()) { show('hud'); if (game.enterShop() || game.shopMode) openShopBar(); }
  else startLevel(state.unlocked, { shop: true });
}
$('#btn-shop-hud').addEventListener('click', () => { audio.click(); goShopping(); });
$('#btn-shop-home').addEventListener('click', () => { audio.click(); goShopping(); });
$('#btn-leave-shop').addEventListener('click', () => { audio.click(); game.leaveShop(); closeShopBar(); });
// tap the gear laid out on the counter to buy it
$('#look-area').addEventListener('pointerup', (e) => {
  if (!game.shopMode) return;
  const id = game.pickShopItem((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  if (id) buyGear(id);
});
function renderItems() {
  $('#items-grid').innerHTML = GEAR.map((g) => {
    const owned = state.owned[g.id], on = state.item === g.id;
    return `<button class="shop-card ${owned ? '' : 'locked'} ${on ? 'selected' : ''}" data-id="${g.id}" ${owned ? '' : 'disabled'}><span class="ic">${g.icon}</span><b>${g.name}</b><small>${g.desc}</small><span class="buy ${on ? 'on' : ''}">${owned ? (on ? 'On ITEM ✓' : 'Use this') : `🔒 Shop 🧀${g.price}`}</span></button>`;
  }).join('');
  document.querySelectorAll('#items-grid .shop-card:not(.locked)').forEach((b) => b.onclick = () => {
    state.item = state.item === b.dataset.id ? null : b.dataset.id; save(); audio.click(); refreshRat(); renderItems();
  });
}
// swap the rat in the game when the item changed in a menu
function refreshGameItem() {
  if (!inGame() || game.item === itemOn()) return;
  game.scene.remove(game.rat.root);
  game.rat = buildRat(state.look, gearObj()); game.scene.add(game.rat.root);
  game.item = itemOn(); game.setRiding(false);
  updateHud({ level: game.level, item: game.item, hasKey: game.hasKey });
}

// ---------- loading & starting cities ----------
function startLevel(i, opts = {}) {
  hideOverlay(); closeShopBar();
  show('loading');
  const t0 = performance.now();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    try { game.start(i); } catch (e) { console.error(e); toast('Oops, that city didn\'t load. Try again!'); show('home'); return; }
    resize();
    setTimeout(() => {
      show('hud');
      const L = LEVELS[i];
      if (opts.shop && game.enterShop()) { openShopBar(); return; }
      if (L.moon) {
        // reaching the moon means you've beaten the game
        const first = !state.moonDone; state.moonDone = true; save();
        if (first) setTimeout(() => overlay(`<div class="big-emoji spin">🏆</div><h2>You beat Rat Run!</h2><p>${state.profile.name ? state.profile.name + ', you' : 'You'} made it all the way around the world to the Cheese Moon! Have a wander and munch whatever you like.</p><button class="big-btn" data-act="resume">🧀 Explore the moon</button><button class="big-btn alt" data-act="home">🏠 Home</button>`), 900);
        else showBanner('🌕 The Cheese Moon', 'Welcome back! Munch away.');
      }
      else if (game.hasKey) showBanner(`${L.flag} ${L.city}, ${L.country}`, 'Find the hidden key 🔑 and watch out for the chef!');
      else showBanner(`${L.flag} ${L.city}, ${L.country}`, 'You already found this key. Grab cheese, dodge the chef!');
    }, Math.max(0, 1300 - (performance.now() - t0)));
  }));
}

// ---------- HUD ----------
function updateHud(o) {
  if (o.level) {
    $('#hud-level').textContent = `${o.level.flag} ${o.level.city}`;
    $('#hud-moon').classList.add('hidden');
    const g = GEAR.find((x) => x.id === o.item);
    $('#item-icon').textContent = g ? g.icon : '—';
    $('#btn-item').classList.toggle('empty', !g);
    $('#hud-fuel').classList.toggle('hidden', o.item !== 'jetpack');
  }
  if (o.fuel != null) $('#hud-fuel i').style.width = `${o.fuel * 100}%`;
  const sn = $('#hud-sniff');
  if (o.sniff !== undefined) {
    if (o.sniff == null) sn.classList.add('hidden');
    else {
      const d = o.sniff, [txt, cls] = d < 12 ? ['🔥 HOT!', 'hot'] : d < 30 ? ['🙂 Warm', 'warm'] : d < 60 ? ['🧊 Cool', 'cool'] : ['🥶 Cold', 'cold'];
      sn.textContent = `👃 ${txt}`; sn.className = `pill sniff ${cls}`;
    }
  }
  if (o.itemState) {
    const s = o.itemState, b = $('#btn-item');
    b.style.setProperty('--cd', s.cool > 0 ? `${(s.cool / s.max) * 360}deg` : '0deg');
    b.classList.toggle('active', s.riding || s.magnet > 0);
  }
  if (o.duck !== undefined) $('#btn-duck').classList.toggle('active', o.duck);
  if (o.pov !== undefined) $('#btn-pov').classList.toggle('active', o.pov);
  if (o.chasing !== undefined) $('#hud').classList.toggle('danger', o.chasing);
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
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400); }

// ---------- overlay ----------
function overlay(html) {
  const o = $('#overlay'); o.querySelector('.card').innerHTML = html; o.classList.remove('hidden'); game.paused = true;
  $('#banner').classList.remove('show');
  o.querySelectorAll('[data-act]').forEach((b) => b.onclick = () => {
    audio.click(); const a = b.dataset.act;
    if (a === 'resume') hideOverlay();
    if (a === 'home') { hideOverlay(); show('home'); }
    if (a === 'reset') { hideOverlay(); doReset(); }
    if (a === 'retry') {
      const lost = game.caught(); hideOverlay(); updateCheese();
      if (lost) toast(`-${lost} 🧀`);
      showBanner(`${game.level.flag} ${game.level.city}`, 'Back to the start. Be sneaky this time!');
    }
  });
}
function hideOverlay() { $('#overlay').classList.add('hidden'); game.paused = false; }

function chefCaught(kind) {
  const lost = Math.min(state.cheese, game.cityCheese);
  const who = { cat: ['🐱', 'A cat got you!'], cook: ['🧑‍🍳', 'The cook got you!'] }[kind] || ['👨‍🍳', 'The chef got you!'];
  overlay(`<div class="big-emoji">${who[0]}</div><h2>${who[1]}</h2>
    <p>You lose everything from ${game.level.city}${lost ? `, including <b>${lost} 🧀</b>` : ''}. Your gear is safe.</p>
    <button class="big-btn" data-act="retry">Try again</button>`);
}

function keyFound(idx) {
  const next = idx + 1, L = LEVELS[idx], N = LEVELS[next];
  if (next > state.unlocked) { state.unlocked = next; save(); }
  if (!N.moon && N.country === L.country) { // same country: the border opens and you walk there yourself
    game.keyTaken();
    overlay(`<div class="big-emoji spin">🔑</div><h2>You found the key!</h2><p>The border to <b>${N.city}</b> is open. Run to the east edge of ${L.city} and walk through!</p><button class="big-btn" data-act="resume">Let's go!</button>`);
    return;
  }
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
    <h2>${plane ? `Flying to ${N.flag} ${N.country}` : 'Taking the train'}</h2><p>Next stop: <b>${N.city}</b></p>`);
  setTimeout(() => startLevel(next), 2800);
}
$('#cutscene').addEventListener('click', () => cutscene.skip());

// walking through a border: a quick fade, no loading screen
function crossBorder(to, side, z) {
  const f = $('#fade'); f.classList.add('on');
  setTimeout(() => {
    game.start(to, { side, z }); resize();
    const L = LEVELS[to];
    showBanner(`${L.flag} Welcome to ${L.city}!`, game.hasKey ? 'Find the hidden key 🔑 and watch out for the chef!' : 'Explore, grab cheese, dodge the chef!');
    requestAnimationFrame(() => f.classList.remove('on'));
  }, 260);
}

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
function doReset() { resetSave(); applyBackground(); game.stop(); refreshRat(); renderSettings(); updateCheese(); applyBrightness(); audio.setVolume(state.settings.volume); audio.playTrack(state.settings.track); returnTo = 'home'; toast('Fresh start!'); }
function applyBrightness() { renderer.toneMappingExposure = state.settings.brightness * 1.1; }
applyBrightness();
applyBackground();
audio.setVolume(state.settings.volume);
audio.playTrack(state.settings.track); // starts once audio is unlocked by a tap
addEventListener('pointerdown', () => { audio.initAudio(); }, { passive: true });
addEventListener('keydown', () => { audio.initAudio(); });

setupControls({ move: $('#joy-move'), look: $('#joy-look'), jump: $('#btn-jump'), lookArea: $('#look-area'), item: $('#btn-item'), duck: $('#btn-duck'), pov: $('#btn-pov') });

// ---------- render loop ----------
let W = 0, Hh = 0;
function resize() {
  W = innerWidth; Hh = innerHeight; renderer.setSize(W, Hh, false);
  game.resize(W, Hh); cutscene.resize(W, Hh);
}
addEventListener('resize', resize); resize();

function renderSlot(slot, dt, t) {
  const r = slot.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return;
  const y = Hh - r.bottom;
  renderer.setScissorTest(true);
  renderer.setScissor(r.left, y, r.width, r.height); renderer.setViewport(r.left, y, r.width, r.height);
  if (slot.dataset.scene === 'globe') { globe.render(renderer, r, dt, t); return; }
  if (!pDragging && !slot.id.startsWith('cust')) pYaw += dt * 0.5;
  pRat.root.rotation.y = pYaw; pedestal.rotation.y = pYaw;
  animateRat(pRat, t, 0, false, { wave: true });
  const s = state.look.size || 1;
  pCam.aspect = r.width / r.height;
  pCam.position.set(0, 0.85 * s, (3.1 * s) / Math.min(1, pCam.aspect * 1.05)); pCam.lookAt(0, 0.32 * s, -0.2 * s); pCam.updateProjectionMatrix();
  renderer.render(pScene, pCam);
}

let last = performance.now(), tt = 0;
function frame(now) {
  requestAnimationFrame(frame);                // keep going even if one frame goes wrong
  if (glLost) return;
  try { drawFrame(now); } catch (e) { console.error(e); }
}
function drawFrame(now) {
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
    if (slot && pRat) renderSlot(slot, dt, tt);
  }
}

// If the phone runs low on memory it can wipe the 3D view. Catch that and rebuild instead of staying blank.
let glLost = false, lostTimer = null;
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault(); glLost = true;
  if (game.running) game.paused = true;
  clearTimeout(lostTimer);
  lostTimer = setTimeout(() => overlay(`<div class="big-emoji">🐀</div><h2>The screen needs a refresh</h2><p>Your phone ran low on memory. Your cheese and cities are saved.</p><button class="big-btn" id="btn-reload">Reload the game</button>`) || $('#btn-reload')?.addEventListener('click', () => location.reload()), 2500);
});
canvas.addEventListener('webglcontextrestored', () => {
  clearTimeout(lostTimer); glLost = false;
  refreshRat();
  if (game.running && !game.done) { const i = game.idx; game.start(i); resize(); hideOverlay(); toast('Back in action!'); }
});
requestAnimationFrame(frame);
// the loading screen shows first, then the home screen
setTimeout(() => show('home'), 1800);

// handy for testing in the browser console
window.ratrun = { state, game, startLevel, show, cutscene };

// install as an app (works on the real website; quietly skipped anywhere it isn't allowed)
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
