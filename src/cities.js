// What makes each city look like itself: roofs, trees, vehicles, street details and scenery.
import * as THREE from 'three';
import { mergeVertices } from '../lib/BufferGeometryUtils.js';
import { std, canvasTex, mixc, CURB, carModel } from './world.js';

const PI = Math.PI;

// ---- materials shared within one city (shared materials let the game draw many things in one go) ----
let cache = {};
export function resetKit() { cache = {}; }
export const km = (key, make) => (cache[key] ||= make());
export const mat = (c, o = {}) => km(c + JSON.stringify(o), () => std(c, o));
export const tex = (key, w, h, draw, rep) => km('t:' + key, () => canvasTex(w, h, draw, rep));
export const texMat = (key, w, h, draw, o = {}, rep) => km('m:' + key, () => new THREE.MeshStandardMaterial({ map: tex(key, w, h, draw, rep), roughness: 0.8, ...o }));
export const indexed = (g) => mergeVertices(g);

// a triangular roof: base width w (x), length d (z), height h, ridge along z
export function gableGeo(w, d, h) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
  return indexed(g);
}

// ---------- roofs ----------
export function roofAddon(w, L, x, z, bw, bd, top, rnd = Math.random) {
  const kind = L.roofs === 'mixed' ? (rnd() < 0.5 ? 'pitched' : 'flat') : L.roofs;
  const alongZ = bd >= bw, span = alongZ ? bw : bd, len = alongZ ? bd : bw, ry = alongZ ? 0 : PI / 2;
  const addGable = (m, h, over = 0.4, y = top) => {
    const r = w.mesh(gableGeo(span + over, len + over, h), m, x, y, z, { ry });
    w.col(x - bw / 2, x + bw / 2, z - bd / 2, z + bd / 2, y, y + h * 0.45);
    return r;
  };
  switch (kind) {
    case 'pitched': {
      addGable(mat(mixc(L.roof, '#000', 0.1), { roughness: 0.9 }), Math.min(4, span * 0.42));
      for (let i = 0; i < 1 + Math.floor(rnd() * 2); i++) {
        const cxo = (rnd() - 0.5) * (bw - 2), czo = (rnd() - 0.5) * (bd - 2);
        w.box(x + cxo, top, z + czo, 0.9, 2.6, 0.7, mat('#8a4a36'), { collide: false });
        for (let k = -1; k <= 1; k += 2) w.mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.4, 8), mat('#b5654a'), x + cxo + k * 0.2, top + 2.8, z + czo);
      }
    } break;
    case 'tiles': addGable(texMat('rooftile', 64, 64, (g) => { g.fillStyle = '#b5523b'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 0; y < 64; y += 8) g.fillRect(0, y, 64, 2); for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 1, 64); }, {}, [4, 4]), Math.min(2.2, span * 0.22)); break;
    case 'mansard': { // Paris: grey zinc roofs with little dormer windows
      const m = w.mesh(new THREE.CylinderGeometry(0.62, 0.72, 2.4, 4, 1), mat('#5f6d7c', { roughness: 0.5, metalness: 0.3 }), x, top + 1.2, z, { ry: PI / 4 });
      m.scale.set(bw * 1.0, 1, bd * 1.0);
      w.col(x - bw / 2, x + bw / 2, z - bd / 2, z + bd / 2, top, top + 2.4);
      for (let i = -1; i <= 1; i++) { const ox = alongZ ? 0 : i * bw * 0.28, oz = alongZ ? i * bd * 0.28 : 0;
        for (const s of [-1, 1]) { const dx = alongZ ? s * bw * 0.36 : ox, dz = alongZ ? oz : s * bd * 0.36; w.box(x + dx, top + 0.6, z + dz, 0.8, 1.1, 0.8, mat('#f1ebe0'), { collide: false }); } }
    } break;
    case 'chinese': case 'japanese': { // wide dark eaves with a ridge, gold tips in China
      const dark = mat(kind === 'chinese' ? '#3b3f46' : '#2f3035', { roughness: 0.8 });
      w.box(x, top, z, bw + 1.6, 0.25, bd + 1.6, dark, { collide: false });
      addGable(dark, Math.min(3, span * 0.35), 0.8, top + 0.2);
      if (kind === 'chinese') for (const sx of [-1, 1]) for (const sz of [-1, 1]) w.mesh(new THREE.ConeGeometry(0.2, 0.9, 6), mat('#c9a227', { metalness: 0.5 }), x + sx * (bw / 2 + 0.7), top + 0.55, z + sz * (bd / 2 + 0.7), { rz: sx * 0.6 });
    } break;
    case 'minarets': {
      w.box(x, top, z, bw, 0.6, 0.3, mat(L.walk), { collide: false }); // parapet
      if (rnd() < 0.3) w.mesh(new THREE.SphereGeometry(Math.min(bw, bd) * 0.22, 16, 10, 0, PI * 2, 0, PI / 2), mat('#e8dcc0'), x, top, z);
      if (rnd() < 0.25) { const mx = x + bw / 2 - 1, mz = z + bd / 2 - 1; w.mesh(new THREE.CylinderGeometry(0.5, 0.6, 8, 10), mat('#e6d6b4'), mx, top + 4, mz); w.mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.3, 12), mat('#c9b48c'), mx, top + 6, mz); w.mesh(new THREE.ConeGeometry(0.55, 1.6, 10), mat('#3f7a5a'), mx, top + 8.8, mz); }
      for (let i = 0; i < 2; i++) w.box(x + (rnd() - 0.5) * (bw - 2), top, z + (rnd() - 0.5) * (bd - 2), 1.2, 0.9, 1.2, mat('#d9d4c8'), { collide: false });
    } break;
    case 'watertowers':
      if (rnd() < 0.45) { // classic New York wooden water tank
        const tx = x + (rnd() - 0.5) * (bw - 3), tz = z + (rnd() - 0.5) * (bd - 3), wood = mat('#6b4a32', { roughness: 1 });
        for (const a of [-0.8, 0.8]) for (const b of [-0.8, 0.8]) w.mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 6), mat('#2a2a2a'), tx + a, top + 1.1, tz + b);
        w.mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.6, 16), wood, tx, top + 3.5, tz);
        w.mesh(new THREE.ConeGeometry(1.45, 1.2, 16), mat('#3a3a3a'), tx, top + 5.4, tz);
      } else w.box(x + (rnd() - 0.5) * (bw - 3), top, z + (rnd() - 0.5) * (bd - 3), 1.6, 1, 1.4, mat('#5a6068', { metalness: 0.4 }));
      break;
    default:
      if (rnd() < 0.5) w.box(x + (rnd() - 0.5) * (bw - 3), top, z + (rnd() - 0.5) * (bd - 3), 1.6, 1, 1.4, mat('#5a6068', { metalness: 0.4 }));
  }
}

// ---------- trees ----------
const leafDraw = (base) => (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.14)'; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 3, 1.6, Math.random() * 3, 0, 7); g.fill(); } };
export function makeTree(w, x, z, s, kind, y = CURB) {
  const trunk = mat('#5c4230', { roughness: 1 });
  if (kind === 'palm') {
    let px = x, py = y, pz = z; const lean = Math.random() * PI * 2, k = 0.12 + Math.random() * 0.1;
    for (let i = 0; i < 7; i++) {
      const seg = w.mesh(new THREE.CylinderGeometry(0.17 * s, 0.22 * s, 1.0 * s, 8), mat('#8b6b4a', { roughness: 1 }), px, py + 0.5 * s, pz);
      seg.rotation.set(Math.sin(lean) * k * i * 0.3, 0, Math.cos(lean) * k * i * 0.3);
      px += Math.cos(lean) * k * i * 0.25 * s; pz += Math.sin(lean) * k * i * 0.25 * s; py += 0.95 * s;
    }
    const frond = texMat('palmleaf', 32, 32, leafDraw('#3f8a3a'), { side: THREE.DoubleSide });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2, f = w.mesh(new THREE.ConeGeometry(0.35 * s, 3.2 * s, 4, 1), frond, px + Math.cos(a) * 1.4 * s, py - 0.35 * s, pz + Math.sin(a) * 1.4 * s);
      f.scale.set(1, 1, 0.15); f.rotation.set(0, -a, PI / 2 + 0.45); f.rotateY(0);
      f.lookAt(px + Math.cos(a) * 4, py - 2.2 * s, pz + Math.sin(a) * 4); f.rotateX(PI / 2);
    }
    for (let i = 0; i < 3; i++) w.mesh(new THREE.SphereGeometry(0.2 * s, 8, 6), mat('#5a3d1e'), px + Math.cos(i * 2) * 0.3, py - 0.4 * s, pz + Math.sin(i * 2) * 0.3);
    w.col(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, y + 2.5 * s);
    return;
  }
  if (kind === 'pine') {
    w.mesh(new THREE.CylinderGeometry(0.15 * s, 0.25 * s, 2.2 * s, 8), trunk, x, y + 1.1 * s, z);
    const nm = texMat('pineleaf', 64, 64, leafDraw('#22513a'));
    for (let i = 0; i < 4; i++) w.mesh(new THREE.ConeGeometry((1.9 - i * 0.4) * s, 2.2 * s, 10), nm, x, y + (2 + i * 1.3) * s, z);
    w.col(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, y + 2 * s);
    return;
  }
  const leafC = { cherry: '#f2a7c3', plane: '#6a9a3a', normal: '#3f7d3a' }[kind] || '#3f7d3a';
  w.mesh(new THREE.CylinderGeometry(0.18 * s, 0.32 * s, 2.6 * s, 9), kind === 'plane' ? mat('#9c8f78', { roughness: 1 }) : trunk, x, y + 1.3 * s, z);
  const lm = texMat('leaf' + kind, 128, 128, leafDraw(leafC)), lm2 = texMat('leaf2' + kind, 128, 128, leafDraw(mixc(leafC, '#000', 0.15)));
  if (kind === 'cherry') { lm.emissive = new THREE.Color('#4a1f2e'); }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.7, r = i ? 0.9 * s : 0, rad = (i ? 1.1 : 1.5) * s * (0.85 + Math.random() * 0.3);
    w.mesh(new THREE.IcosahedronGeometry(rad, 2), i % 2 ? lm : lm2, x + Math.cos(a) * r, y + (3.1 + (i ? 0.2 : 0.7)) * s, z + Math.sin(a) * r);
  }
  w.col(x - 0.35 * s, x + 0.35 * s, z - 0.35 * s, z + 0.35 * s, 0, y + 2 * s);
}

// ---------- vehicles (built pointing along +z) ----------
const V = {};
const vmat = (c, o = {}) => (V[c + JSON.stringify(o)] ||= new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.35, metalness: 0.4, clearcoat: 0.8, ...o }));
const keepV = (m) => { m.userData.keep = true; return m; };
function part(g, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(geo, keepV(m)); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; }
function wheels(g, xs, zs, r = 0.45) { for (const x of xs) for (const z of zs) part(g, new THREE.CylinderGeometry(r, r, 0.3, 16), vmat('#151515', { metalness: 0, clearcoat: 0, roughness: 0.9 }), x, r, z, 0, 0, PI / 2); }
function windowBand(len, color, wins) {
  return canvasTex(256, 32, (g, w, h) => { g.fillStyle = color; g.fillRect(0, 0, w, h); for (let i = 0; i < wins; i++) { const gr = g.createLinearGradient(0, 2, 0, h - 2); gr.addColorStop(0, '#9fc2d9'); gr.addColorStop(1, '#22313f'); g.fillStyle = gr; g.fillRect(i * (w / wins) + 3, 3, w / wins - 6, h - 6); } });
}
const CAR_COLORS = ['#e63946', '#457b9d', '#f4a261', '#2a9d8f', '#ffffff', '#ffb703', '#8338ec', '#1d3557', '#adb5bd', '#222222'];
export function vehicleModel(kind, L) {
  let g, hl = 2.4, hw = 1.1, parkable = true;
  const sign = (gr, color, y = 1.7) => part(gr, new THREE.BoxGeometry(0.7, 0.3, 0.3), vmat(color, { emissive: color, emissiveIntensity: 0.4 }), 0, y, -0.2);
  switch (kind) {
    case 'nytaxi': g = carModel('#f7c600'); sign(g, '#ffffff'); break;
    case 'jptaxi': g = carModel('#3a3f6b'); sign(g, '#ffd23f'); break;
    case 'egtaxi': g = carModel('#f4f4f4'); part(g, new THREE.BoxGeometry(2.02, 0.2, 4.62), vmat('#111111'), 0, 0.9, 0); break;
    case 'blackcab': g = carModel('#151515'); part(g, new THREE.BoxGeometry(1.7, 0.5, 2.0), vmat('#151515'), 0, 1.75, -0.3); sign(g, '#ffb703', 2.1); break;
    case 'jeep': g = carModel(['#2a9d8f', '#e76f51', '#e9c46a'][Math.floor(Math.random() * 3)]); break;
    case 'bus': { // red London double-decker
      g = new THREE.Group(); parkable = false; hl = 4.9; hw = 1.35;
      const red = vmat('#c8102e'), band = new THREE.MeshStandardMaterial({ map: windowBand(9.6, '#c8102e', 6), roughness: 0.5 }); keepV(band);
      part(g, new THREE.BoxGeometry(2.5, 4.2, 9.6), red, 0, 2.55, 0);
      for (const y of [2.1, 4.0]) for (const s of [-1, 1]) part(g, new THREE.PlaneGeometry(9.2, 0.9), band, s * 1.26, y, 0, 0, s * PI / 2);
      part(g, new THREE.BoxGeometry(2.3, 0.4, 0.05), vmat('#111', { emissive: '#ff8c00', emissiveIntensity: 0.8 }), 0, 4.3, 4.82);
      wheels(g, [-1.15, 1.15], [-3.4, 3.2], 0.5);
    } break;
    case 'citybus': {
      g = new THREE.Group(); parkable = false; hl = 4.8; hw = 1.35; const c = L?.id === 'rio' || L?.id === 'saopaulo' ? '#f2f2f2' : L?.id === 'beijing' ? '#2b7bb9' : '#f4f4f4';
      const band = new THREE.MeshStandardMaterial({ map: windowBand(9.4, c, 6), roughness: 0.5 }); keepV(band);
      part(g, new THREE.BoxGeometry(2.5, 2.9, 9.4), vmat(c), 0, 1.9, 0);
      for (const s of [-1, 1]) part(g, new THREE.PlaneGeometry(9.0, 1.0), band, s * 1.26, 2.2, 0, 0, s * PI / 2);
      part(g, new THREE.BoxGeometry(2.52, 0.4, 9.42), vmat(L?.id === 'rio' ? '#f6d55c' : '#e63946'), 0, 0.95, 0);
      wheels(g, [-1.15, 1.15], [-3.3, 3.1], 0.5);
    } break;
    case 'tram': {
      g = new THREE.Group(); parkable = false; hl = 6.2; hw = 1.3;
      const c = L?.id === 'oslo' ? '#2b5fa8' : L?.id === 'lyon' ? '#d9d9d9' : '#3d8f4f', c2 = L?.id === 'melbourne' ? '#f2c94c' : '#ffffff';
      const band = new THREE.MeshStandardMaterial({ map: windowBand(12, c, 8), roughness: 0.5 }); keepV(band);
      part(g, new THREE.BoxGeometry(2.4, 2.8, 12.4), vmat(c), 0, 1.9, 0);
      for (const s of [-1, 1]) part(g, new THREE.PlaneGeometry(12, 1.1), band, s * 1.21, 2.3, 0, 0, s * PI / 2);
      part(g, new THREE.BoxGeometry(2.42, 0.35, 12.42), vmat(c2), 0, 1.0, 0);
      part(g, new THREE.BoxGeometry(0.1, 1.2, 1.4), vmat('#333'), 0, 3.8, 0, 0, 0, 0.5);
      wheels(g, [-1.0, 1.0], [-4.5, 4.5], 0.4);
    } break;
    case 'tuktuk': {
      g = new THREE.Group(); hl = 1.5; hw = 0.8;
      const c = L?.country === 'Egypt' ? '#2a6fb5' : '#2a9d8f';
      part(g, new THREE.BoxGeometry(1.4, 0.9, 2.6), vmat(c), 0, 0.85, 0);
      part(g, new THREE.BoxGeometry(1.45, 0.08, 2.4), vmat('#ffd23f'), 0, 2.15, -0.1);
      for (const x of [-0.65, 0.65]) part(g, new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), vmat('#222'), x, 1.7, 0.9);
      part(g, new THREE.CylinderGeometry(0.33, 0.33, 0.2, 12), vmat('#151515', { metalness: 0 }), 0, 0.33, 1.1, 0, 0, PI / 2);
      wheels(g, [-0.7, 0.7], [-0.8], 0.33);
    } break;
    case 'scooter': {
      g = new THREE.Group(); hl = 0.9; hw = 0.4; parkable = false;
      const c = ['#e63946', '#a8dadc', '#f1c40f', '#2a9d8f'][Math.floor(Math.random() * 4)];
      part(g, new THREE.BoxGeometry(0.4, 0.5, 1.5), vmat(c), 0, 0.65, 0);
      part(g, new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), vmat('#333'), 0, 1.2, 0.6, -0.3);
      wheels(g, [0], [-0.6, 0.6], 0.28);
      // rider
      part(g, new THREE.BoxGeometry(0.5, 0.8, 0.35), vmat(CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)], { metalness: 0 }), 0, 1.4, -0.1);
      part(g, new THREE.SphereGeometry(0.22, 12, 10), vmat('#ffffff'), 0, 2.0, -0.05);
    } break;
    default: g = carModel(CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)]);
  }
  return { g, hl, hw, parkable };
}

// ---------- street details ----------
export function prop(w, kind, x, z, face = 0) {
  const r = face; // rotation towards the street
  const at = (dx, dz) => [x + Math.cos(r) * dx + Math.sin(r) * dz, z - Math.sin(r) * dx + Math.cos(r) * dz];
  const solid = (hw, hd, h) => w.col(x - hw, x + hw, z - hd, z + hd, 0, CURB + h);
  const y = CURB;
  switch (kind) {
    case 'phonebox': {
      w.mesh(new THREE.BoxGeometry(1.1, 2.6, 1.1), mat('#c8102e', { roughness: 0.4 }), x, y + 1.3, z);
      const pane = texMat('phonepane', 32, 64, (g) => { g.fillStyle = '#c8102e'; g.fillRect(0, 0, 32, 64); g.fillStyle = '#cfe3ee'; for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) g.fillRect(3 + i * 9.5, 10 + j * 7.5, 7.5, 6); g.fillStyle = '#111'; g.fillRect(4, 2, 24, 6); });
      for (let i = 0; i < 4; i++) { const a = i * PI / 2; w.mesh(new THREE.PlaneGeometry(0.9, 2.2), pane, x + Math.sin(a) * 0.56, y + 1.2, z + Math.cos(a) * 0.56, { ry: a }); }
      w.mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.3, 4), mat('#c8102e'), x, y + 2.75, z, { ry: PI / 4 });
      solid(0.55, 0.55, 2.9); break;
    }
    case 'postbox': w.mesh(new THREE.CylinderGeometry(0.32, 0.34, 1.3, 14), mat('#c8102e', { roughness: 0.4 }), x, y + 0.65, z); w.mesh(new THREE.SphereGeometry(0.33, 14, 8, 0, PI * 2, 0, PI / 2), mat('#c8102e'), x, y + 1.3, z); w.box(x, y + 1.0, z + 0.3, 0.35, 0.05, 0.05, mat('#111'), { collide: false }); solid(0.32, 0.32, 1.6); break;
    case 'hydrant': w.mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.7, 10), mat('#d62828'), x, y + 0.35, z); w.mesh(new THREE.SphereGeometry(0.2, 10, 8), mat('#d62828'), x, y + 0.72, z); w.mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 8), mat('#d62828'), x, y + 0.45, z, { rz: PI / 2 }); solid(0.22, 0.22, 0.9); break;
    case 'mailbox': w.box(x, y, z, 0.6, 1.1, 0.6, mat('#1f4ea1'), { collide: false }); w.mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.6, 12, 1, false, 0, PI), mat('#1f4ea1'), x, y + 1.1, z, { rz: PI / 2 }); solid(0.3, 0.3, 1.4); break;
    case 'hotdog': {
      w.box(x, y + 0.3, z, 1.6, 0.9, 0.9, mat('#d9d9d9', { metalness: 0.5 }), { collide: false });
      for (const s of [-0.6, 0.6]) w.mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.1, 12), mat('#222'), x + s, y + 0.25, z + 0.46, { rx: PI / 2 });
      w.mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), mat('#555'), x, y + 1.6, z);
      const um = texMat('hotdogumb', 64, 8, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f6c90e' : '#2b6cb0'; g.fillRect(i * 8, 0, 8, 8); } });
      w.mesh(new THREE.ConeGeometry(1.3, 0.6, 8), um, x, y + 2.6, z);
      solid(0.8, 0.45, 1.2); w.cheese(x, z, { y: y + 1.2 }); break;
    }
    case 'vending': {
      const c = ['#e63946', '#2a6fb5', '#f4f4f4'][Math.floor(Math.random() * 3)];
      const [fx, fz] = at(0, 0.41);
      w.box(x, y, z, 1.0, 2.0, 0.8, mat(c), { collide: false });
      w.mesh(new THREE.PlaneGeometry(0.8, 1.1), mat('#bfe6ff', { emissive: '#9ad6ff', emissiveIntensity: 0.7 }), fx, y + 1.3, fz, { ry: r });
      solid(0.5, 0.5, 2.0); break;
    }
    case 'stonelantern': {
      const st = mat('#8f8a82', { roughness: 1 });
      w.mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.3, 6), st, x, y + 0.15, z);
      w.mesh(new THREE.CylinderGeometry(0.12, 0.15, 1.0, 6), st, x, y + 0.8, z);
      w.box(x, y + 1.3, z, 0.6, 0.5, 0.6, st, { collide: false });
      w.mesh(new THREE.ConeGeometry(0.6, 0.45, 6), st, x, y + 2.0, z);
      solid(0.4, 0.4, 2.0); break;
    }
    case 'lanterns': {
      w.mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.4, 8), mat('#5b1a12'), x, y + 1.7, z);
      const lm = mat('#e02020', { emissive: '#ff2a1a', emissiveIntensity: 0.6, roughness: 0.6 });
      for (let i = 0; i < 2; i++) { const [lx, lz] = at(i ? 0.5 : -0.5, 0); w.box(lx, y + 3.2, lz, 0.05, 0.3, 0.05, mat('#222'), { collide: false }); const l = w.mesh(new THREE.SphereGeometry(0.3, 12, 10), lm, lx, y + 2.85, lz); l.scale.set(1, 1.25, 1); }
      w.box(x, y + 3.3, z, 1.2, 0.06, 0.06, mat('#5b1a12'), { collide: false });
      solid(0.1, 0.1, 3.4); break;
    }
    case 'stall': {
      const cloth = ['#c1121f', '#2a6f97', '#e09f3e', '#386641'][Math.floor(Math.random() * 4)];
      w.box(x, y + 0.9, z, 2.2, 0.12, 1.3, mat('#8b5a2b'), { collide: false });
      for (const a of [-1, 1]) for (const b of [-1, 1]) w.mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), mat('#6b4a32'), x + a * 1.05, y + 1.2, z + b * 0.6);
      const canvas = texMat('stall' + cloth, 64, 8, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? cloth : '#f4f1ea'; g.fillRect(i * 8, 0, 8, 8); } });
      w.mesh(gableGeo(1.6, 2.5, 0.5), canvas, x, y + 2.4, z, { ry: PI / 2 });
      for (let i = 0; i < 5; i++) w.mesh(new THREE.SphereGeometry(0.16, 8, 6), mat(['#f4a261', '#e9c46a', '#2a9d8f', '#e76f51', '#a7c957'][i]), x - 0.8 + i * 0.4, y + 1.12, z + (i % 2 ? 0.25 : -0.25));
      w.col(x - 1.1, x + 1.1, z - 0.65, z + 0.65, 0.7, y + 1.0);
      w.cheese(x + 0.6, z, { y: y + 0.96 }); break;
    }
    case 'camel': {
      const c = mat('#c49a62', { roughness: 1 });
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = r + PI / 2; w.static.add(g);
      const add = (geo, px, py, pz, sx = 1, sy = 1, sz = 1, rx = 0) => { const m = new THREE.Mesh(geo, c); m.position.set(px, py, pz); m.scale.set(sx, sy, sz); m.rotation.x = rx; m.castShadow = true; g.add(m); };
      add(new THREE.SphereGeometry(1, 14, 10), 0, 2.1, 0, 0.7, 0.6, 1.3);
      add(new THREE.SphereGeometry(0.6, 12, 10), 0, 2.7, -0.1, 1, 1, 1.1);
      add(new THREE.CylinderGeometry(0.22, 0.3, 1.4, 8), 0, 2.9, 1.3, 1, 1, 1, 0.7);
      add(new THREE.SphereGeometry(0.35, 10, 8), 0, 3.5, 1.85, 0.8, 0.8, 1.4);
      for (const a of [-0.35, 0.35]) for (const b of [-0.8, 0.8]) add(new THREE.CylinderGeometry(0.1, 0.08, 1.7, 6), a, 0.85, b);
      solid(0.9, 0.9, 2.4); break;
    }
    case 'cow': {
      const c = mat('#f2ede4', { roughness: 1 }), dark = mat('#3a2f28');
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = r + PI / 2; w.static.add(g);
      const add = (geo, m, px, py, pz, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.scale.set(sx, sy, sz); o.castShadow = true; g.add(o); };
      add(new THREE.SphereGeometry(1, 14, 10), c, 0, 1.5, 0, 0.6, 0.6, 1.2);
      add(new THREE.SphereGeometry(0.4, 12, 10), c, 0, 1.6, 1.4, 0.8, 0.9, 1.1);
      add(new THREE.SphereGeometry(0.28, 10, 8), mat('#e8a0a0'), 0, 1.45, 1.75, 0.9, 0.7, 0.6);
      add(new THREE.SphereGeometry(0.35, 10, 8), c, 0, 2.05, 0.3, 0.9, 0.9, 1);           // hump
      for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.4, 6), dark); h.position.set(s * 0.25, 2.0, 1.3); h.rotation.z = -s * 0.6; g.add(h); }
      for (const a2 of [-0.3, 0.3]) for (const b of [-0.8, 0.8]) add(new THREE.CylinderGeometry(0.09, 0.08, 1.2, 6), c, a2, 0.6, b);
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 4), dark); tail.position.set(0, 1.2, -1.2); tail.rotation.x = 0.3; g.add(tail);
      solid(0.8, 0.8, 1.9); break;
    }
    case 'cafetables':
      for (const dx of [-0.9, 0.9]) {
        const [tx, tz] = at(dx, 0);
        w.mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 14), mat('#f4f1ea'), tx, y + 0.95, tz);
        w.mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.95, 6), mat('#333'), tx, y + 0.47, tz);
        w.col(tx - 0.4, tx + 0.4, tz - 0.4, tz + 0.4, y + 0.85, y + 1.0);
        for (const s of [-1, 1]) { const [chx, chz] = at(dx + s * 0.6, 0); w.box(chx, y + 0.6, chz, 0.4, 0.05, 0.4, mat('#8b5a2b'), { collide: false }); }
      }
      w.cheese(...at(-0.9, 0), { y: y + 1.0 }); break;
    case 'bike': {
      const [ax, az] = at(-0.5, 0), [bx, bz] = at(0.5, 0), frame = mat(['#e63946', '#3a86ff', '#2a9d8f', '#111'][Math.floor(Math.random() * 4)]);
      for (const [wx, wz] of [[ax, az], [bx, bz]]) w.mesh(new THREE.TorusGeometry(0.33, 0.03, 6, 18), mat('#1a1a1a'), wx, y + 0.35, wz, { ry: r + PI / 2 });
      w.mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 6), frame, x, y + 0.6, z, { rz: PI / 2, ry: r });
      w.mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), frame, bx, y + 0.85, bz);
      break;
    }
    case 'morris': w.mesh(new THREE.CylinderGeometry(0.6, 0.6, 2.8, 16), texMat('morris', 64, 64, (g) => { g.fillStyle = '#1f5f3f'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 6; i++) { g.fillStyle = ['#f4a261', '#e9c46a', '#e76f51', '#f1faee', '#a8dadc', '#ffd23f'][i]; g.fillRect(4 + (i % 3) * 20, 8 + Math.floor(i / 3) * 26, 16, 22); } }), x, y + 1.4, z); w.mesh(new THREE.SphereGeometry(0.65, 14, 8, 0, PI * 2, 0, PI / 2), mat('#1f5f3f'), x, y + 2.8, z); solid(0.6, 0.6, 3.4); break;
    case 'scooterparked': { const v = vehicleModel('scooter'); v.g.children.slice(-2).forEach((c) => c.removeFromParent()); v.g.position.set(x, y, z); v.g.rotation.y = r; w.static.add(v.g); break; }
    case 'gondolapole': w.mesh(new THREE.CylinderGeometry(0.1, 0.1, 3, 8), texMat('gpole', 8, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#1d3557' : '#f1faee'; g.fillRect(0, i * 8, 8, 8); } }), x, y + 1.5, z); solid(0.1, 0.1, 3); break;
    case 'flowerbox': w.box(x, y, z, 1.4, 0.5, 0.5, mat('#6b4a32'), { collide: true }); for (let i = 0; i < 5; i++) w.mesh(new THREE.SphereGeometry(0.16, 8, 6), mat(['#e63946', '#ffd23f', '#f4f1ea', '#ff6fa8', '#8338ec'][i]), x - 0.5 + i * 0.25, y + 0.62, z); break;
    case 'boatcrate': w.box(x, y, z, 1.2, 0.8, 1.2, mat('#7a5232'), {}); w.mesh(new THREE.TorusGeometry(0.35, 0.08, 8, 16), mat('#e63946'), x, y + 0.85, z, { rx: PI / 2 }); break;
    case 'surfboards':
      for (let i = 0; i < 3; i++) { const [sx2, sz2] = at(-0.5 + i * 0.5, 0); const b = w.mesh(new THREE.SphereGeometry(1, 14, 10), mat(['#ff6fa8', '#2a9d8f', '#ffd23f'][i]), sx2, y + 1.1, sz2, { rx: -0.25 }); b.scale.set(0.22, 1.1, 0.05); b.rotation.y = r; }
      w.box(x, y, z, 1.6, 0.25, 0.4, mat('#8b5a2b'), {}); break;
    case 'tiki': {
      w.mesh(new THREE.CylinderGeometry(0.35, 0.4, 2.2, 10), texMat('tiki', 32, 64, (g) => { g.fillStyle = '#7a4b2a'; g.fillRect(0, 0, 32, 64); g.fillStyle = '#2b1a0e'; g.fillRect(6, 12, 6, 6); g.fillRect(20, 12, 6, 6); g.fillRect(8, 30, 16, 8); g.fillRect(4, 48, 24, 3); }), x, y + 1.1, z);
      const [tx, tz] = at(0.9, 0); w.mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), mat('#6b4a32'), tx, y + 1.3, tz);
      w.mesh(new THREE.ConeGeometry(0.15, 0.5, 8), mat('#ff9f1c', { emissive: '#ff6b00', emissiveIntensity: 1.5 }), tx, y + 2.85, tz);
      solid(0.4, 0.4, 2.2); break;
    }
    case 'coconut': w.box(x, y, z, 1.2, 0.9, 0.7, mat('#2a9d8f'), {}); for (let i = 0; i < 4; i++) w.mesh(new THREE.SphereGeometry(0.2, 10, 8), mat('#5c8a2f'), x - 0.4 + i * 0.27, y + 1.05, z); w.cheese(x, z, { y: y + 0.9 }); break;
    default: // bin
      w.mesh(new THREE.CylinderGeometry(0.35, 0.3, 0.9, 12), mat('#3d5a80'), x, y + 0.45, z); solid(0.35, 0.35, 0.9);
  }
}

// ---------- scenery beyond the edge of the city ----------
// returns how far south the rat may walk (beaches extend the playable area)
export function scenery(w, L, ctx) {
  const { HALF, T, waterMat } = ctx;
  let south = HALF;
  const big = (geo, m, x, y, z, o) => { const me = w.mesh(geo, m, x, y, z, { cast: false, ...o }); return me; };
  const sand = texMat('sand', 128, 128, (g) => { g.fillStyle = '#e8d2a0'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 4000; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.12)'; g.fillRect(Math.random() * 128, Math.random() * 128, 1.5, 1.5); } }, { roughness: 1 }, [30, 6]);
  const sea = km('sea', () => new THREE.MeshPhysicalMaterial({ color: '#1f7fa8', roughness: 0.08, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.92 }));
  const waterSouth = (from) => {
    const ocean = big(new THREE.PlaneGeometry(T + 700, 500), sea, 0, 0.04, from + 250, { rx: -PI / 2 }); ocean.userData.noMerge = true;
    w.anim.push((t) => { ocean.position.y = 0.04 + Math.sin(t * 0.8) * 0.03; });
  };
  const t = L.terrain;
  if (t === 'beach') {
    const beach = big(new THREE.PlaneGeometry(T + 120, 24), sand, 0, 0.02, HALF + 12, { rx: -PI / 2 }); beach.receiveShadow = true;
    if (L.id === 'rio') { // Copacabana's wavy black-and-white promenade
      const wave = texMat('copa', 128, 64, (g) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#1b1b1b'; g.lineWidth = 9; for (let y = -16; y < 80; y += 32) { g.beginPath(); for (let x = 0; x <= 128; x += 4) g.lineTo(x, y + Math.sin(x / 128 * PI * 4) * 10); g.stroke(); } }, { roughness: 0.9 }, [T / 8, 1]);
      big(new THREE.PlaneGeometry(T, 4), wave, 0, 0.03, HALF + 2, { rx: -PI / 2 });
    }
    const foam = mat('#f4fbff', { roughness: 0.4, transparent: true, opacity: 0.8 });
    const shore = big(new THREE.PlaneGeometry(T + 120, 1.2), foam, 0, 0.05, HALF + 21.5, { rx: -PI / 2 }); shore.userData.noMerge = true;
    w.anim.push((tt) => { shore.position.z = HALF + 21.5 + Math.sin(tt * 0.9) * 0.6; });
    waterSouth(HALF + 22);
    // palms, umbrellas, towels, surfboards and a lifeguard tower
    for (let x = -HALF + 6; x < HALF - 4; x += 9) {
      if (Math.random() < 0.55) makeTree(w, x + Math.random() * 3, HALF + 6 + Math.random() * 3, 1 + Math.random() * 0.3, 'palm', 0);
      if (Math.random() < 0.6) {
        const ux = x + 4, uz = HALF + 12 + Math.random() * 5, c = ['#e63946', '#ffd23f', '#2a9d8f', '#ff6fa8'][Math.floor(Math.random() * 4)];
        w.mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), mat('#ddd'), ux, 1.3, uz);
        w.mesh(new THREE.ConeGeometry(1.6, 0.6, 10), texMat('umb' + c, 64, 8, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c : '#f4f1ea'; g.fillRect(i * 8, 0, 8, 8); } }), ux, 2.7, uz);
        w.box(ux + 1.2, 0.02, uz + 0.4, 0.9, 0.05, 1.8, mat(c), { collide: false, cast: false });
        w.cheese(ux + 1.2, uz + 0.4, { y: 0.07, gold: Math.random() < 0.2 });
      }
    }
    const lx = 10, lz = HALF + 15, wood = mat('#f4f1ea');
    for (const a of [-0.8, 0.8]) for (const b of [-0.8, 0.8]) w.mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 6), wood, lx + a, 1.2, lz + b);
    w.box(lx, 2.4, lz, 2.2, 0.15, 2.2, wood); w.box(lx, 2.55, lz, 1.9, 1.3, 1.9, mat('#e63946'), { collide: false });
    w.mesh(gableGeo(2.4, 2.4, 0.6), mat('#f4f1ea'), lx, 3.85, lz);
    for (let i = 0; i < 4; i++) w.box(lx - 1.5, i * 0.6, lz + 1.6 - i * 0.6, 0.8, 0.6, 0.6, wood); // ladder steps up
    w.cheese(lx, lz, { y: 2.55, gold: true });
    for (let i = 0; i < 14; i++) w.cheese(-HALF + 8 + Math.random() * (T - 16), HALF + 4 + Math.random() * 15, { y: 0 });
    south = HALF + 20;
  } else if (t === 'harbour' || t === 'fjord' || t === 'lagoon') {
    // a stone quay along the south edge and water beyond it
    w.box(0, 0, HALF + 1.2, T + 60, 0.15, 2.4, mat('#9c968c'), { collide: false, cast: false });
    for (let x = -HALF; x <= HALF; x += 3) w.mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.5, 8), mat('#2b2b2b'), x, 0.4, HALF + 2.2);
    waterSouth(HALF + 2.4);
    for (let i = 0; i < 4; i++) { // boats bobbing in the water
      const b = new THREE.Group(); const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 6), mat(['#f4f1ea', '#c1121f', '#1d3557'][i % 3])); hull.position.y = 0.4; b.add(hull);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 2), mat('#f4f1ea')); cab.position.set(0, 1.4, -0.5); b.add(cab);
      if (L.id === 'venice') { hull.scale.set(0.6, 0.5, 1.6); cab.visible = false; hull.material = mat('#111'); }
      b.position.set(-HALF + 20 + i * 38, 0, HALF + 14 + (i % 2) * 18); b.rotation.y = 0.3 * i; w.group.add(b);
      w.anim.push((tt) => { b.position.y = Math.sin(tt * 1.2 + i) * 0.15; b.rotation.z = Math.sin(tt * 0.9 + i) * 0.05; });
    }
  }
  if (t === 'desert') {
    // sand dunes all around
    const duneM = texMat('dune', 64, 64, (g) => { g.fillStyle = '#e2c48c'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 600; i++) { g.fillStyle = 'rgba(160,110,40,0.12)'; g.fillRect(Math.random() * 64, Math.random() * 64, 3, 1); } }, { roughness: 1 });
    for (let i = 0; i < 36; i++) { const a = (i / 36) * PI * 2, d = HALF + 40 + Math.random() * 60; const m = big(new THREE.SphereGeometry(20 + Math.random() * 20, 16, 8, 0, PI * 2, 0, PI / 2), duneM, Math.cos(a) * d, -2, Math.sin(a) * d); m.scale.y = 0.3; }
  }
  return south;
}

// Big things far away on the north side: mountains, hills, the Great Wall, Sugarloaf...
export function backdrop(w, L, ctx) {
  const { HALF } = ctx, kind = L.backdrop;
  if (!kind) return false;
  const far = (geo, m, x, y, z, o) => w.mesh(geo, m, x, y, z, { cast: false, ...o });
  const rock = mat('#6b6f73', { roughness: 1 }), green = mat('#4f7a3a', { roughness: 1 }), snow = mat('#f4f7fb', { roughness: 0.8 });
  if (kind === 'mountains' || kind === 'hills' || kind === 'greatwall') {
    for (let i = 0; i < 12; i++) {
      const x = -HALF - 60 + i * ((2 * HALF + 120) / 11) + (Math.random() - 0.5) * 20, z = -HALF - 60 - Math.random() * 60;
      if (kind === 'mountains') {
        const h = 55 + Math.random() * 45, r = 35 + Math.random() * 20;
        far(new THREE.ConeGeometry(r, h, 7), rock, x, h / 2, z);
        far(new THREE.ConeGeometry(r * 0.35, h * 0.35, 7), snow, x, h * 0.83, z);
        far(new THREE.ConeGeometry(r * 1.1, h * 0.45, 9), green, x + 10, h * 0.22, z + 15);
      } else { const m = far(new THREE.SphereGeometry(30 + Math.random() * 25, 16, 10, 0, PI * 2, 0, PI / 2), green, x, 0, z); m.scale.y = 0.45 + Math.random() * 0.2; }
    }
    if (kind === 'greatwall') { // the wall snaking along the hilltops with watchtowers
      const wm = mat('#a8977a', { roughness: 1 }); let px = -HALF - 80, pz = -HALF - 55;
      for (let i = 0; i < 26; i++) {
        const nx = px + 12, nz = -HALF - 55 - Math.sin(i * 0.6) * 18, ny = 8 + Math.sin(i * 0.9) * 5;
        const len = Math.hypot(nx - px, nz - pz), seg = far(new THREE.BoxGeometry(2.5, 3, len), wm, (px + nx) / 2, ny, (pz + nz) / 2);
        seg.rotation.y = Math.atan2(nx - px, nz - pz);
        if (i % 4 === 0) far(new THREE.BoxGeometry(5, 7, 5), wm, nx, ny + 2, nz);
        px = nx; pz = nz;
      }
    }
    return true;
  }
  if (kind === 'dunes') return false; // handled by terrain
  if (kind === 'diamondhead') {
    const m = far(new THREE.CylinderGeometry(45, 80, 45, 18, 1, true), mat('#8a7d52', { roughness: 1, side: THREE.DoubleSide }), HALF + 20, 22, -HALF - 90);
    far(new THREE.CylinderGeometry(70, 85, 8, 18), green, HALF + 20, 4, -HALF - 90);
    m.rotation.z = 0.05; return true;
  }
  if (kind === 'sugarloaf') {
    const sl = far(new THREE.SphereGeometry(30, 20, 14), mat('#5f6a5a', { roughness: 0.9 }), HALF + 10, 18, -HALF - 80); sl.scale.set(0.8, 1.7, 0.8);
    far(new THREE.SphereGeometry(25, 16, 10), green, HALF - 30, 5, -HALF - 70).scale.set(1, 0.6, 1);
    // Corcovado mountain with the Christ the Redeemer statue on top
    const cx = -HALF + 30, cz = -HALF - 110, peak = 70;
    far(new THREE.ConeGeometry(45, peak, 9), mat('#3f6b3a', { roughness: 1 }), cx, peak / 2 - 2, cz);
    const stone = mat('#e8e4dc', { roughness: 0.7 });
    far(new THREE.BoxGeometry(3, 4, 3), stone, cx, peak, cz);
    far(new THREE.CylinderGeometry(1.4, 2.4, 12, 10), stone, cx, peak + 8, cz);
    far(new THREE.BoxGeometry(18, 1.6, 1.6), stone, cx, peak + 12.5, cz);
    far(new THREE.SphereGeometry(1.3, 12, 10), stone, cx, peak + 15, cz);
    // cable car line to Sugarloaf
    const line = far(new THREE.CylinderGeometry(0.08, 0.08, 120, 4), mat('#222'), HALF - 20, 30, -HALF - 40, { rx: PI / 2 + 0.25 });
    line.rotation.z = 0.5;
    return true;
  }
  if (kind === 'harbourbridge') return false;
  return false;
}

// ================= Sydney Harbour =================
// The city's south edge becomes the waterfront (Circular Quay / The Rocks). The Opera House sits out on
// Bennelong Point, and the Harbour Bridge carries a road (and you!) over the water to North Sydney.
export function sydneyHarbour(w, L, { HALF, T }) {
  const Y = CURB;
  const PROM = HALF + 14, NORTH = HALF + 74, END = HALF + 112;           // waterfront, far shore, far edge
  const BX = -48, DECK = 4.2;                                              // bridge on the x = -48 road
  const OX = 42, OW = 24, OTIP = HALF + 42;                                // Bennelong Point
  const pave = texMat('sydpave', 128, 128, (g) => { g.fillStyle = '#d9c9a8'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(0,0,0,0.18)'; for (let i = 0; i <= 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); } }, { roughness: 0.9 }, [30, 4]);
  const sandstone = mat('#c9a87a', { roughness: 0.9 }), granite = mat('#b8ad9c', { roughness: 1 });
  const steel = mat('#7f8c8d', { roughness: 0.55, metalness: 0.5 }), rail = mat('#55606a', { metalness: 0.4 });
  const sea = km('sea', () => new THREE.MeshPhysicalMaterial({ color: '#1f7fa8', roughness: 0.08, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.92 }));

  // --- land: the waterfront promenade, Bennelong Point and North Sydney ---
  w.box(0, 0, (HALF + PROM) / 2, T, Y, PROM - HALF, pave, { cast: false });
  w.box(OX, 0, (PROM + OTIP) / 2, OW, Y, OTIP - PROM, pave, { cast: false });
  w.box(0, 0, (NORTH + END) / 2, T, Y, END - NORTH, pave, { cast: false });
  for (const [z0, z1, x0, x1] of [[PROM, PROM, -HALF, HALF], [NORTH, NORTH, -HALF, HALF]]) w.box((x0 + x1) / 2, 0, z0, x1 - x0, 0.6, 0.4, sandstone, { collide: false }); // sea walls
  for (let x = -HALF + 4; x < HALF; x += 4) w.mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6), rail, x, Y + 0.5, PROM - 0.3);
  w.box(0, Y + 1, PROM - 0.3, T, 0.06, 0.06, rail, { collide: false });
  // water fills the harbour between the shores
  const water = w.mesh(new THREE.PlaneGeometry(T + 200, NORTH - PROM), sea, 0, 0.03, (PROM + NORTH) / 2, { rx: -PI / 2, cast: false }); water.userData.noMerge = true;
  w.anim.push((t) => { water.position.y = 0.03 + Math.sin(t * 0.8) * 0.02; });
  const far = w.mesh(new THREE.PlaneGeometry(T + 600, 400), sea, 0, 0.02, END + 200, { rx: -PI / 2, cast: false }); far.userData.noMerge = true;
  const waterZones = [
    { minX: -HALF - 40, maxX: OX - OW / 2, minZ: PROM, maxZ: NORTH },
    { minX: OX + OW / 2, maxX: HALF + 40, minZ: PROM, maxZ: NORTH },
    { minX: OX - OW / 2, maxX: OX + OW / 2, minZ: OTIP, maxZ: NORTH },
  ];

  // --- Circular Quay: ferry wharves with ferries tied up ---
  for (const x of [-12, 0, 12]) {
    w.box(x, 0, PROM + 6, 4, 0.5, 12, mat('#8b6b4a'), {});
    w.box(x, 0.5, PROM + 2, 3.6, 2.6, 2.4, mat('#e8e2d6'), {});
    w.mesh(gableGeo(4.2, 3, 1.2), mat('#3f7a5a'), x, 3.1, PROM + 2);
    w.cheese(x, PROM + 9, { y: 0.5, gold: x === 0 });
    const ferry = new THREE.Group(); ferry.position.set(x + 4.2, 0, PROM + 8); w.group.add(ferry);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3, 1.2, 9), mat('#2f6b3a')); hull.position.y = 0.4; ferry.add(hull);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.6, 6.5), mat('#f2d05a')); deck.position.y = 1.8; ferry.add(deck);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.2, 7), mat('#2f6b3a')); top.position.y = 2.7; ferry.add(top);
    w.anim.push((t) => { ferry.position.y = Math.sin(t * 1.1 + x) * 0.08; });
  }

  // --- the Opera House on Bennelong Point, facing out over the harbour ---
  const podTop = Y + 1.6, pz0 = PROM + 6, pz1 = OTIP - 2;
  w.box(OX, Y, (pz0 + pz1) / 2, OW - 3, podTop - Y, pz1 - pz0, sandstone);
  for (let i = 0; i < 5; i++) w.box(OX, Y, pz0 - 0.5 - i * 0.7, 14, (podTop - Y) * (5 - i) / 5.2, 0.7, sandstone); // the big steps up from the city
  const tile = texMat('operatile', 64, 64, (g) => { g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(120,120,110,0.25)'; for (let i = 0; i < 64; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } }, { side: THREE.DoubleSide, roughness: 0.3 });
  const glass = mat('#5f7f8f', { roughness: 0.1, metalness: 0.4 });
  // a sail: a slice of a sphere, wide at the base and curving up to a point (dir: +1 opens to the harbour, -1 back to the city)
  const sail = (x, z, r, dir, lean = 0.32) => {
    const g = new THREE.Group(); g.position.set(x, podTop, z); w.static.add(g);
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 26, 14, dir > 0 ? PI / 2 - 0.48 : -PI / 2 - 0.48, 0.96, 0, PI / 2), tile);
    s.scale.set(0.9, 1.75, 1.15); s.rotation.x = dir * lean; s.castShadow = true; g.add(s);
  };
  for (const hx of [OX - 4.5, OX + 4.5]) { // two halls side by side, sails getting bigger towards the water
    const base = hx < OX ? 0 : 1.2;
    [[pz0 + 4 + base, 3.8], [pz0 + 8 + base, 5.0], [pz0 + 12.5 + base, 6.4]].forEach(([z, r]) => { sail(hx, z, r, 1); sail(hx, z - 1.2, r * 0.7, -1); });
    w.box(hx, podTop, pz0 + 16 + base, 6, 3.5, 0.3, glass, { collide: false }); // glass wall facing the harbour
  }
  sail(OX + 9, pz0 + 2, 2.6, 1); sail(OX + 9, pz0 + 1.2, 2, -1);           // the little restaurant sails
  w.col(OX - 8, OX + 8, pz0 + 2, pz0 + 17.5, podTop, podTop + 8);
  for (let i = 0; i < 8; i++) w.cheese(OX - 9 + (i % 2) * 18, pz0 + 2 + Math.floor(i / 2) * 4, { y: podTop, gold: i === 7 });
  for (let i = 0; i < 5; i++) w.cheese(OX - 6 + i * 3, OTIP - 1, { y: Y });

  // --- the Sydney Harbour Bridge ---
  const deckY = (z) => z < HALF + 1 ? 0 : z < PROM ? Y + (DECK - Y) * (z - HALF - 1) / (PROM - HALF - 1) : z <= NORTH ? DECK : z < NORTH + 13 ? DECK - (DECK - Y) * (z - NORTH) / 13 : 0;
  // ramps (small steps, so you can just run up them)
  for (let z = HALF + 1; z < PROM; z += 0.9) { const top = deckY(z + 0.9); w.box(BX, 0, z + 0.45, 11, top, 0.9, mat('#6b6b6b'), { cast: false }); }
  for (let z = NORTH; z < NORTH + 13; z += 0.9) { const top = deckY(z); w.box(BX, 0, z + 0.45, 11, top, 0.9, mat('#6b6b6b'), { cast: false }); }
  // road deck with footpaths and railings
  w.box(BX, DECK - 0.6, (PROM + NORTH) / 2, 11, 0.6, NORTH - PROM, mat('#5a5a5a'));
  for (const s of [-1, 1]) { w.box(BX + s * 5.5, DECK, (PROM + NORTH) / 2, 0.15, 1.0, NORTH - PROM, rail); }
  for (let z = PROM + 2; z < NORTH; z += 3) w.box(BX, DECK - 0.01, z, 0.15, 0.02, 1.5, mat('#f2f2ee'), { collide: false, cast: false });
  // stone pylons at both ends
  for (const z of [PROM - 1, NORTH + 1]) for (const s of [-1, 1]) {
    w.box(BX + s * 8.5, 0, z, 5, 26, 6, granite, { collide: true });
    w.box(BX + s * 8.5, 26, z, 5.6, 1, 6.6, granite, { collide: false });
  }
  // the coat-hanger arch with hangers down to the deck (the left chord is climbable!)
  // the arch's top surface; the left side is a walkway you can climb like the real Bridge Climb
  const span = NORTH - PROM, rise = 18, arch = (z) => DECK + Math.sin(PI * (z - PROM) / span) * rise;
  const segs = 70;
  for (let i = 0; i < segs; i++) {
    const z0 = PROM + (i / segs) * span, z1 = PROM + ((i + 1) / segs) * span, y0 = arch(z0), y1 = arch(z1);
    for (const s of [-1, 1]) {
      const x = BX + s * 4.6, len = Math.hypot(z1 - z0, y1 - y0);
      w.mesh(new THREE.BoxGeometry(1.1, 1.3, len + 0.1), steel, x, (y0 + y1) / 2 - 0.65, (z0 + z1) / 2, { rx: -Math.atan2(y1 - y0, z1 - z0) });
      if (i % 4 === 0 && i) w.mesh(new THREE.CylinderGeometry(0.12, 0.12, (y0 + y1) / 2 - DECK, 6), steel, x, DECK + ((y0 + y1) / 2 - DECK) / 2, (z0 + z1) / 2);
    }
    if (i % 5 === 0 && i > 3 && i < segs - 3) w.box(BX, (y0 + y1) / 2 - 0.4, (z0 + z1) / 2, 9.2, 0.25, 0.25, steel, { collide: false }); // cross braces
  }
  // small steps along the left arch, each low enough to walk up
  const steps = 160;
  for (let i = 0; i < steps; i++) {
    const z0 = PROM + (i / steps) * span, z1 = PROM + ((i + 1) / steps) * span, top = Math.max(arch(z0), arch(z1));
    w.col(BX - 4.6 - 0.6, BX - 4.6 + 0.6, z0, z1, top - 0.7, top);
  }
  // flags flying on the very top, and gold cheese for climbers
  const topY = arch(PROM + span / 2);
  w.mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 6), rail, BX - 4.6, topY + 2, PROM + span / 2);
  w.box(BX - 4.6 + 0.6, topY + 2.6, PROM + span / 2, 1.2, 0.7, 0.05, mat('#1d3f8a'), { collide: false });
  for (const k of [0.35, 0.5, 0.65]) w.cheese(BX - 4.6, PROM + span * k, { y: arch(PROM + span * k) + 0.7, gold: true });
  for (let i = 0; i < 6; i++) w.cheese(BX + (i % 2 ? 2.5 : -2.5), PROM + 6 + i * 9, { y: DECK });

  // --- North Sydney: towers, trees and a smiling fun-park entrance ---
  const towerCols = ['#9ec9e2', '#c9d6df', '#e8d2a6', '#8fa8bf'];
  for (let i = 0; i < 9; i++) {
    const x = -HALF + 14 + i * 19, z = NORTH + 24 + (i % 2) * 6, h = 10 + ((i * 7) % 5) * 5;
    if (Math.abs(x - BX) < 10 || Math.abs(x - 10) < 9) continue;
    w.box(x, Y, z, 9, h, 9, mat(towerCols[i % 4], { metalness: 0.3, roughness: 0.4 }), { block: true });
  }
  for (let x = -HALF + 6; x < HALF; x += 12) if (Math.abs(x - BX) > 8) makeTree(w, x, NORTH + 15, 0.9, 'normal');
  // fun park face and a little Ferris wheel
  const face = texMat('lunaface', 128, 128, (g) => { g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(42, 48, 9, 0, 7); g.arc(86, 48, 9, 0, 7); g.fill(); g.fillStyle = '#c1121f'; g.beginPath(); g.arc(64, 70, 38, 0.1, PI - 0.1); g.fill(); g.fillStyle = '#fff'; g.fillRect(36, 70, 56, 10); }, { side: THREE.DoubleSide, emissive: '#3a2a00', emissiveIntensity: 0.3 });
  for (const s of [-1, 1]) w.box(10 + s * 4, Y, NORTH + 8, 1.5, 9, 1.5, mat('#f2f0ea'));
  w.mesh(new THREE.CircleGeometry(4.5, 32), face, 10, Y + 9.5, NORTH + 7.2, { ry: PI });
  const wheel = new THREE.Group(); wheel.position.set(22, 9, NORTH + 20); w.group.add(wheel);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(7, 0.15, 8, 48), mat('#e63946')); wheel.add(rim);
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; const c = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat(['#ffd23f', '#2a9d8f', '#e63946'][i % 3])); c.position.set(Math.cos(a) * 7, Math.sin(a) * 7, 0); wheel.add(c); }
  w.anim.push((t) => { wheel.rotation.z = t * 0.2; });
  for (const s of [-1, 1]) { const leg = w.mesh(new THREE.CylinderGeometry(0.2, 0.25, 10, 6), mat('#f2f0ea'), 22 + s * 2.4, Y + 4.8, NORTH + 20); leg.rotation.z = s * 0.22; }
  for (let i = 0; i < 14; i++) w.cheese(-HALF + 8 + i * 12, NORTH + 10 + (i % 3) * 3, { gold: i === 9 });
  // far-shore skyline so North Sydney feels like a real place
  for (let x = -HALF - 20; x < HALF + 20; x += 11) { const h = 14 + ((x * 13) % 7 + 7) * 3; w.box(x, 0, END + 8 + ((x * 7) % 5 + 5), 8, h, 8, mat(towerCols[Math.abs(Math.round(x)) % 4]), { collide: false, cast: false }); }

  return { south: END - 1, water: waterZones, bridge: { x: BX, deckY, end: END - 2 } };
}
