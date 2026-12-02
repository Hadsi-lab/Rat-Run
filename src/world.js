// Builds the cities and the cheese moon: buildings, streets, props, cheese and the hidden key.
import * as THREE from 'three';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import { enterableBuilding } from './interior.js';
import { resetKit, roofAddon, makeTree, vehicleModel, prop, scenery, backdrop, sydneyHarbour, mat as kmat } from './cities.js';
import { LANDMARKS, setLandmarkMaterials } from './landmarks.js';

export function mulberry32(a) { return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const PI = Math.PI;
const N = 5, B = 22, S = 10;             // blocks per side, block size, street width
const T = N * B + (N + 1) * S, HALF = T / 2;
let curL = null;
const blockC = (i) => -HALF + S + B / 2 + i * (B + S);
const streetC = (k) => -HALF + S / 2 + k * (B + S);
export const CURB = 0.15;

const box1 = new THREE.BoxGeometry(1, 1, 1);
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });

// ---------- textures ----------
let winCanvas = null;
function windowTexture(rx, ry) {
  if (!winCanvas) {
    winCanvas = document.createElement('canvas'); winCanvas.width = winCanvas.height = 64;
    const g = winCanvas.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#e4e4e4'; g.fillRect(14, 8, 36, 46);
    g.fillStyle = '#3a4d66'; g.fillRect(17, 11, 30, 40);
    g.fillStyle = '#6f8fb3'; g.fillRect(17, 11, 30, 11);
    g.fillStyle = '#e4e4e4'; g.fillRect(31, 11, 2, 40);
  }
  const t = new THREE.CanvasTexture(winCanvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export const mixc = (a, b, k) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
export function canvasTex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8; return t;
}
function speckle(g, w, h, n, dark = 0.12, light = 0.08, size = 2) {
  for (let i = 0; i < n; i++) { g.fillStyle = Math.random() < 0.5 ? `rgba(0,0,0,${Math.random() * dark})` : `rgba(255,255,255,${Math.random() * light})`; g.fillRect(Math.random() * w, Math.random() * h, size, size); }
}
const asphaltTex = (base) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, 0.25, 0.12, 1.5);
  for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - 0.5) * 40; y += (Math.random() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); } });
const paverTex = (base) => canvasTex(256, 256, (g, w, h) => {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = mixc(base, Math.random() < 0.5 ? '#000' : '#fff', Math.random() * 0.08); g.fillRect(x * 64, y * 64, 64, 64); }
  speckle(g, w, h, 4000, 0.15, 0.1, 1.5); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } });
const grassTex = () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5a8f3c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { g.fillStyle = ['#4a7d30', '#6aa548', '#7fb85a', '#3f6e2a'][i % 4]; g.fillRect(Math.random() * w, Math.random() * h, 1, 3); } });
const leafTex = (base) => canvasTex(128, 128, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 700; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.25)' : 'rgba(200,255,150,0.15)'; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 3, 1.6, Math.random() * 3, 0, 7); g.fill(); } }, [2, 2]);
const gravelTex = () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#77736c'; g.fillRect(0, 0, w, h); speckle(g, w, h, 12000, 0.35, 0.2, 2); }, [3, 3]);
const woodTex = (base) => canvasTex(128, 128, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y, w, 3); }
  for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(Math.random() * w, Math.random() * h, 12 + Math.random() * 20, 1); }
  g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); g.beginPath(); g.moveTo(4, 4); g.lineTo(w - 4, h - 4); g.stroke(); });

// building fronts: wall material, windows by floor, shopfronts on the ground floor
const facadeCache = new Map();
// Throw away the last city's building textures (phones, especially iPhones, run out of canvas memory otherwise)
export function clearCityCaches() {
  for (const t of facadeCache.values()) { t.dispose(); if (t.image) { t.image.width = 0; t.image.height = 0; } }
  facadeCache.clear();
}
const AWNINGS = ['#b23a48', '#2a6f97', '#386641', '#e09f3e', '#540b0e', '#335c67'];
export function facadeTexture(color, wu, hu, style, shop) {
  const key = [color, Math.round(wu), Math.round(hu), style, shop].join('|');
  if (facadeCache.has(key)) return facadeCache.get(key);
  const PX = 14, W = Math.min(384, Math.max(64, Math.round(wu * PX))), H = Math.min(384, Math.max(64, Math.round(hu * PX)));
  const sx = W / wu, sy = H / hu, Y = (u) => H - u * sy;
  const tex = canvasTex(W, H, (g) => {
    g.fillStyle = color; g.fillRect(0, 0, W, H); speckle(g, W, H, W * H / 6, 0.1, 0.06, 1);
    if (style === 'brick') { g.fillStyle = 'rgba(0,0,0,0.16)'; for (let u = 0, r = 0; u < hu; u += 0.3, r++) { g.fillRect(0, Y(u), W, 1); for (let x = (r % 2) * 0.4; x < wu; x += 0.8) g.fillRect(x * sx, Y(u + 0.3), 1, 0.3 * sy); } }
    if (style === 'stone') { g.fillStyle = 'rgba(0,0,0,0.14)'; for (let u = 0, r = 0; u < hu; u += 0.9, r++) { g.fillRect(0, Y(u), W, 1.5); for (let x = (r % 2) * 0.8; x < wu; x += 1.6) g.fillRect(x * sx, Y(u + 0.9), 1.5, 0.9 * sy); } }
    if (style === 'wood') { g.fillStyle = '#3b2a20'; for (let x = 0; x <= wu; x += 3) g.fillRect(x * sx - 3, 0, 6, H); for (let u = 0; u < hu; u += 3) g.fillRect(0, Y(u) - 3, W, 6); }
    if (style === 'clapboard') { g.fillStyle = 'rgba(0,0,0,0.2)'; for (let u = 0; u < hu; u += 0.28) g.fillRect(0, Y(u), W, 1); g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 0.25 * sx, H); g.fillRect(W - 0.25 * sx, 0, 0.25 * sx, H); }
    if (style === 'mudbrick') { speckle(g, W, H, W * H / 3, 0.18, 0.1, 2); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(120,80,40,0.12)'; g.fillRect(Math.random() * W, Math.random() * H, 20 + Math.random() * 40, 10 + Math.random() * 30); } }
    if (style === 'chinese' || style === 'brownstone' || style === 'graffiti') { g.fillStyle = 'rgba(0,0,0,0.14)'; for (let u = 0, r = 0; u < hu; u += 0.3, r++) { g.fillRect(0, Y(u), W, 1); for (let x = (r % 2) * 0.4; x < wu; x += 0.8) g.fillRect(x * sx, Y(u + 0.3), 1, 0.3 * sy); } }
    if (style === 'haussmann' || style === 'stucco') { g.fillStyle = 'rgba(0,0,0,0.08)'; for (let u = 0; u < hu; u += 0.6) g.fillRect(0, Y(u), W, 1); }
    if (style === 'machiya') { g.fillStyle = '#4a3020'; for (let x = 0; x < wu; x += 0.22) g.fillRect(x * sx, Y(2.9), Math.max(1, 0.08 * sx), 2.9 * sy); g.fillStyle = '#2b1d14'; g.fillRect(0, Y(3.2), W, 0.3 * sy); }
    const floors = Math.max(1, Math.floor(hu / 3));
    if (style === 'modern') {
      const gl = g.createLinearGradient(0, 0, W, H); gl.addColorStop(0, '#8fb3cf'); gl.addColorStop(0.5, '#4a6a86'); gl.addColorStop(1, '#a9c6dc');
      g.fillStyle = gl; g.fillRect(0, 0, W, H); g.fillStyle = mixc(color, '#ffffff', 0.3);
      for (let x = 0; x <= wu; x += 1.6) g.fillRect(x * sx - 1, 0, 2.5, H);
      for (let u = 0; u <= hu; u += 3) g.fillRect(0, Y(u) - 2, W, 4);
    } else {
      const tall = style === 'haussmann' || style === 'stucco', small = style === 'mudbrick';
      const cols = Math.max(1, Math.floor(wu / (small ? 2.8 : 2.4))), sp = wu / cols;
      const frame = { clapboard: '#ffffff', chinese: '#9e1b1b', mudbrick: mixc(color, '#000', 0.35), brownstone: '#d9cdb4', stucco: '#ffffff', haussmann: mixc(color, '#ffffff', 0.4) }[style] || mixc(color, '#ffffff', 0.55);
      for (let f = shop || style === 'machiya' ? 1 : 0; f < floors; f++) for (let c = 0; c < cols; c++) {
        const xc = (c + 0.5) * sp, yb = f * 3 + (tall ? 0.5 : 0.8), ww = Math.min(small ? 0.75 : 1.1, sp * 0.55), wh = tall ? 2.1 : small ? 1.1 : 1.55;
        g.fillStyle = frame; g.fillRect((xc - ww / 2 - 0.1) * sx, Y(yb + wh + 0.1), (ww + 0.2) * sx, (wh + 0.2) * sy);
        const gl = g.createLinearGradient(0, Y(yb + wh), 0, Y(yb)); const lit = Math.random() < 0.12;
        gl.addColorStop(0, lit ? '#ffe9a8' : '#a9c4da'); gl.addColorStop(1, lit ? '#d9a441' : '#243446');
        g.fillStyle = gl; g.fillRect((xc - ww / 2) * sx, Y(yb + wh), ww * sx, wh * sy);
        g.fillStyle = frame; g.fillRect((xc - 0.03) * sx, Y(yb + wh), Math.max(1, 0.06 * sx), wh * sy); g.fillRect((xc - ww / 2) * sx, Y(yb + wh * 0.62), ww * sx, Math.max(1, 0.06 * sy));
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect((xc - ww / 2 - 0.15) * sx, Y(yb - 0.02), (ww + 0.3) * sx, 0.12 * sy);
        if (Math.random() < 0.25 && !lit) { g.fillStyle = mixc(AWNINGS[c % AWNINGS.length], '#ffffff', 0.4); g.fillRect((xc - ww / 2) * sx, Y(yb + wh), ww * 0.3 * sx, wh * sy); }
      }
    }
    // details that only some places have
    if (style === 'haussmann') { g.fillStyle = '#1f1f1f'; for (const f of [1, floors - 1]) if (f > 0) { const yb = f * 3 + 0.4; g.fillRect(0, Y(yb + 0.7), W, Math.max(1, 0.08 * sy)); for (let x = 0; x < wu; x += 0.25) g.fillRect(x * sx, Y(yb + 0.7), 1, 0.7 * sy); } }
    if (style === 'brownstone' && floors > 2) { g.strokeStyle = '#1b1b1b'; g.lineWidth = 2; const x0 = wu * 0.35 * sx, x1 = wu * 0.65 * sx; for (let f = 1; f < floors; f++) { const yy = Y(f * 3 + 0.3); g.strokeRect(x0, yy - 0.9 * sy, x1 - x0, 0.9 * sy); g.beginPath(); g.moveTo(x0, yy); g.lineTo(x1, yy - 3 * sy + 0.9 * sy); g.stroke(); } }
    if (style === 'chinese') { g.fillStyle = '#9e1b1b'; for (let x = 0; x <= wu; x += 3) g.fillRect(x * sx - 3, Y(3), 6, 3 * sy); g.fillStyle = '#e1a92a'; g.fillRect(0, Y(3.2), W, 0.25 * sy); }
    if (style === 'neon') { const cs = ['#ff2e88', '#2ec4ff', '#ffd23f', '#7cff6b']; for (let i = 0; i < Math.max(1, Math.floor(wu / 4)); i++) { const x = (1 + i * 4) * sx; g.fillStyle = cs[i % 4]; g.fillRect(x, Y(hu - 1), 0.9 * sx, (hu - 4) * sy); g.fillStyle = '#111'; g.font = `${Math.round(0.7 * sx)}px sans-serif`; for (let k = 0; k < (hu - 5) / 1.1; k++) g.fillText('ラチーズ店'[k % 5], x + 0.1 * sx, Y(hu - 1.8 - k * 1.1)); } }
    if (style === 'graffiti') for (let i = 0; i < 6; i++) { g.fillStyle = ['#ff2e88', '#2ec4ff', '#ffd23f', '#7cff6b', '#ff7b00'][i % 5]; g.beginPath(); g.ellipse(Math.random() * W, Y(0.6 + Math.random() * 1.8), 0.6 * sx + Math.random() * sx, 0.4 * sy, Math.random(), 0, 7); g.fill(); }
    if (style === 'stucco') { g.fillStyle = '#1b1b1b'; g.fillRect(0, Y(1.0), W, Math.max(1, 0.06 * sy)); for (let x = 0; x < wu; x += 0.2) g.fillRect(x * sx, Y(1.0), 1, 1.0 * sy); }
    if (shop) {
      const aw = AWNINGS[Math.floor(Math.random() * AWNINGS.length)];
      g.fillStyle = '#2b2b2b'; g.fillRect(0, Y(2.6), W, 2.3 * sy);
      for (let x = 0.4; x < wu - 0.4; x += 4) {
        const gl = g.createLinearGradient(0, Y(2.4), 0, Y(0.3)); gl.addColorStop(0, '#9cb8cc'); gl.addColorStop(1, '#2d3d4c');
        g.fillStyle = gl; g.fillRect(x * sx, Y(2.4), Math.min(3.0, wu - 0.4 - x) * sx, 2.1 * sy);
        if (Math.random() < 0.5) { g.fillStyle = '#5a3b22'; g.fillRect((x + 0.3) * sx, Y(2.2), 0.9 * sx, 2.2 * sy); }
      }
      for (let x = 0; x < wu; x += 0.5) { g.fillStyle = Math.round(x * 2) % 2 ? aw : '#f4f1ea'; g.fillRect(x * sx, Y(3.0), 0.5 * sx + 1, 0.45 * sy); }
    }
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, W, 0.35 * sy);
    g.fillStyle = mixc(color, '#ffffff', 0.35); g.fillRect(0, 0.35 * sy, W, 0.12 * sy);
    const grime = g.createLinearGradient(0, H - 0.8 * sy, 0, H); grime.addColorStop(0, 'rgba(0,0,0,0)'); grime.addColorStop(1, 'rgba(0,0,0,0.3)'); g.fillStyle = grime; g.fillRect(0, H - 0.8 * sy, W, 0.8 * sy);
  });
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  facadeCache.set(key, tex); return tex;
}
let curStyles = ['plaster'];

function skyDome(top, horizon) {
  const t = canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(0.48, horizon); gr.addColorStop(0.52, horizon); gr.addColorStop(1, mixc(horizon, '#888', 0.3)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const m = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -1; return m;
}

function cheeseCanvas(base, hole, n = 10, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); const r = mulberry32(3);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  for (let i = 0; i < n; i++) {
    const x = r() * size, y = r() * size, rad = (0.04 + r() * 0.08) * size;
    g.fillStyle = hole; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.arc(x + rad * 0.2, y + rad * 0.2, rad * 0.7, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

let shared = null;
function sharedAssets() {
  if (shared) return shared;
  shared = {
    cheeseGeo: new THREE.CylinderGeometry(0.38, 0.38, 0.3, 3),
    goldGeo: new THREE.CylinderGeometry(0.5, 0.5, 0.38, 3),
    cheeseMat: new THREE.MeshStandardMaterial({ map: cheeseCanvas('#ffd447', '#e8b21c'), roughness: 0.6, emissive: '#5a4300', emissiveIntensity: 0.25 }),
    goldMat: new THREE.MeshStandardMaterial({ map: cheeseCanvas('#ffcc00', '#e69500'), metalness: 0.6, roughness: 0.25, emissive: '#ffae00', emissiveIntensity: 0.55 }),
  };
  for (const m of [shared.cheeseMat, shared.goldMat]) { m.userData.keep = true; m.map.userData.keep = true; }
  return shared;
}

// ---------- world container ----------
class World {
  constructor() {
    this.group = new THREE.Group();
    this.static = new THREE.Group(); this.group.add(this.static);
    this.colliders = []; this.blockers = []; this.cheeses = []; this.key = null; this.anim = []; this.interiors = [];
    // keep the space in front of every door and rat hole clear
    this.nearDoor = (x, z, r = 3) => this.interiors.some((b) => [b.door && [b.door.outX, b.door.outZ, b.door.inX, b.door.inZ], b.hole && [b.hole.outX, b.hole.outZ]].some((d) => d && (Math.hypot(x - d[0], z - d[1]) < r || (d.length > 2 && Math.hypot(x - (d[0] + d[2]) / 2, z - (d[1] + d[3]) / 2) < r))));
    this.gravity = 1; this.spawn = new THREE.Vector3(); this.spawnYaw = 0;
  }
  col(minX, maxX, minZ, maxZ, bottom, top) { this.colliders.push({ minX, maxX, minZ, maxZ, bottom, top }); }
  box(x, y, z, w, h, d, mat, o = {}) {
    const m = new THREE.Mesh(box1, mat); m.scale.set(w, h, d); m.position.set(x, y + h / 2, z);
    m.castShadow = o.cast !== false; m.receiveShadow = true;
    if (o.block) m.userData.block = true;
    this.static.add(m);
    if (o.collide !== false) this.col(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y, y + h);
    return m;
  }
  mesh(geo, mat, x, y, z, o = {}) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
    if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz;
    if (o.scale) m.scale.set(...o.scale);
    m.castShadow = o.cast !== false; m.receiveShadow = true;
    (o.dynamic ? this.group : this.static).add(m);
    return m;
  }
  // height of the ground (top of things standing on the floor) at a point
  support(x, z) {
    let g = 0;
    for (const c of this.colliders) if (c.bottom < 0.5 && x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ && c.top > g) g = c.top;
    return g;
  }
  solid(x, z, r = 0.6) {
    for (const c of this.colliders) if (c.top > 0.5 && c.bottom < 1.2 && x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) return true;
    return false;
  }
  cheese(x, z, o = {}) {
    const A = sharedAssets(); const gold = !!o.gold;
    const y = (o.y ?? this.support(x, z)) + (gold ? 0.6 : 0.48);
    const m = new THREE.Mesh(gold ? A.goldGeo : A.cheeseGeo, gold ? A.goldMat : A.cheeseMat);
    m.position.set(x, y, z); m.rotation.set(0.25, Math.random() * 6, 0);
    this.group.add(m);
    this.cheeses.push({ mesh: m, alive: true, value: gold ? 5 : 1, baseY: y, phase: Math.random() * 6 });
  }
  addKey(x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y + 0.9, z);
    const gold = new THREE.MeshStandardMaterial({ color: '#ffd700', metalness: 0.9, roughness: 0.2, emissive: '#b8860b', emissiveIntensity: 0.6 });
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.08, 10, 22), gold); bow.position.y = 0.35; g.add(bow);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 10), gold); shaft.position.y = -0.2; g.add(shaft);
    for (const [yy, w] of [[-0.5, 0.22], [-0.33, 0.16]]) { const t = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, 0.08), gold); t.position.set(w / 2, yy, 0); g.add(t); }
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }));
    g.add(glow);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    this.group.add(g);
    this.key = { mesh: g, glow, pos: new THREE.Vector3(x, y + 0.9, z) };
  }
  // merge static meshes that share a material into one mesh each (much faster to draw)
  finalize() {
    this.static.updateMatrixWorld(true);
    const groups = new Map();
    const all = []; this.static.traverse((o) => { if (o.isMesh) all.push(o); });
    for (const m of all) {
      if (m.userData.noMerge || Array.isArray(m.material)) { if (m.userData.block) this.blockers.push(m); continue; }
      const k = m.material.uuid + (m.castShadow ? 'c' : 'n');
      if (!groups.has(k)) groups.set(k, { mat: m.material, cast: m.castShadow, geos: [], block: false, src: [] });
      const gr = groups.get(k);
      const geo = m.geometry.clone(); geo.applyMatrix4(m.matrixWorld);
      if (geo.index === null) geo.setIndex([...Array(geo.attributes.position.count).keys()]); // shapes like leaves come without an index
      for (const name of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(name)) geo.deleteAttribute(name);
      if (!geo.attributes.normal) geo.computeVertexNormals();
      if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
      gr.geos.push(geo); gr.src.push(m); gr.block ||= !!m.userData.block;
    }
    for (const gr of groups.values()) {
      const merged = gr.geos.length > 1 ? mergeGeometries(gr.geos, false) : null;
      if (!merged) { gr.geos.forEach((g) => g.dispose()); for (const m of gr.src) if (m.userData.block) this.blockers.push(m); continue; }
      gr.src.forEach((m) => m.parent.remove(m)); gr.geos.forEach((g) => g.dispose());
      const mm = new THREE.Mesh(merged, gr.mat); mm.castShadow = gr.cast; mm.receiveShadow = true; this.static.add(mm);
      if (gr.block) this.blockers.push(mm);
    }
  }
}

// ---------- city pieces ----------
export function building(w, M, x, z, bw, bd, h, color, y0 = CURB, opts = {}) {
  const style = curStyles[Math.floor(Math.random() * curStyles.length)], shop = y0 === CURB && h > 5 && Math.random() < 0.7;
  const sideW = new THREE.MeshStandardMaterial({ roughness: 0.85, map: facadeTexture(color, bw, h, style, shop) });
  const sideD = new THREE.MeshStandardMaterial({ roughness: 0.85, map: facadeTexture(color, bd, h, style, shop) });
  const m = new THREE.Mesh(box1, [sideD, sideD, M.roof, M.roof, sideW, sideW]);
  m.scale.set(bw, h, bd); m.position.set(x, y0 + h / 2, z); m.castShadow = m.receiveShadow = true;
  m.userData.noMerge = true; m.userData.block = true; w.static.add(m);
  w.col(x - bw / 2, x + bw / 2, z - bd / 2, z + bd / 2, y0 === CURB ? 0 : y0, y0 + h);
  if (curL && !opts.flat) roofAddon(w, curL, x, z, bw, bd, y0 + h);
  return y0 + h;
}
function crateStack(w, M, x, z, n, size = 1.3) {
  for (let i = 0; i < n; i++) w.box(x, CURB + i, z, size, 1, size, i % 2 ? M.crateDark : M.crate, { collide: false });
  w.col(x - size / 2, x + size / 2, z - size / 2, z + size / 2, 0, CURB + n);
  return CURB + n;
}
function tree(w, M, x, z, s = 1) {
  makeTree(w, x, z, s, !curL || curL.trees === 'none' ? 'normal' : curL.trees);
}
function bench(w, M, x, z, rot = 0) {
  const [bw, bd] = rot ? [0.7, 2.2] : [2.2, 0.7];
  w.box(x, CURB + 0.35, z, bw, 0.12, bd, M.wood);
  for (const s of [-0.8, 0.8]) w.box(x + (rot ? 0 : s), CURB, z + (rot ? s : 0), 0.15, 0.35, 0.15, M.metal, { collide: false });
  w.col(x - bw / 2, x + bw / 2, z - bd / 2, z + bd / 2, 0, CURB + 0.47);
}
function lamp(w, M, x, z) {
  w.mesh(new THREE.CylinderGeometry(0.07, 0.13, 5, 10), M.metal, x, 2.5 + CURB, z);
  w.mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 10), M.metal, x, 0.3, z);
  w.box(x, CURB + 4.95, z, 0.08, 0.08, 1.0, M.metal, { collide: false });
  w.box(x, CURB + 4.75, z + 0.5, 0.35, 0.18, 0.45, M.metal, { collide: false });
  w.box(x, CURB + 4.7, z + 0.5, 0.28, 0.04, 0.38, M.lamp, { collide: false, cast: false });
  w.col(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, 4.5);
}
const CAR_COLORS = ['#e63946', '#457b9d', '#f4a261', '#2a9d8f', '#ffffff', '#ffb703', '#8338ec', '#1d3557'];
// a realistic-ish car, 4.6 long along +z
const carMats = {};
export function carModel(color) {
  const cm = (c, o) => (carMats[c + JSON.stringify(o || {})] ||= new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, metalness: 0.5, clearcoat: 1, clearcoatRoughness: 0.1, ...o }));
  const g = new THREE.Group(); const paint = cm(color), glass = cm('#1d2733', { roughness: 0.05, metalness: 0.9 }), tire = cm('#151515', { roughness: 0.9, metalness: 0, clearcoat: 0 }), rim = cm('#c9ced6', { metalness: 1, roughness: 0.25 });
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  add(new THREE.BoxGeometry(2.0, 0.62, 4.6), paint, 0, 0.66, 0);
  add(new THREE.BoxGeometry(1.94, 0.18, 1.2), paint, 0, 1.0, 1.6, -0.08);
  const cabin = add(new THREE.CylinderGeometry(0.72, 1.0, 2.5, 4, 1), glass, 0, 1.3, -0.2, PI / 2, 0, PI / 4); cabin.scale.set(1.3, 1, 0.55);
  add(new THREE.BoxGeometry(1.8, 0.06, 1.7), paint, 0, 1.6, -0.3);
  for (const sx of [-1, 1]) for (const sz of [-1.45, 1.45]) { add(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 18), tire, sx * 0.92, 0.38, sz, 0, 0, PI / 2); add(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 12), rim, sx * 0.93, 0.38, sz, 0, 0, PI / 2); }
  for (const sx of [-0.7, 0.7]) { add(new THREE.BoxGeometry(0.4, 0.14, 0.05), cm('#fff8d6', { emissive: '#fff2b0', emissiveIntensity: 1.2 }), sx, 0.78, 2.31); add(new THREE.BoxGeometry(0.4, 0.14, 0.05), cm('#b3001b', { emissive: '#ff0022', emissiveIntensity: 0.8 }), sx, 0.78, -2.31); }
  add(new THREE.BoxGeometry(1.8, 0.16, 0.08), cm('#222', { metalness: 0.2 }), 0, 0.45, 2.32);
  return g;
}
function car(w, M, x, z, alongX, color) {
  const g = carModel(color); g.position.set(x, 0, z); g.rotation.y = alongX ? PI / 2 : 0; w.static.add(g);
  const [bw, bd] = alongX ? [4.6, 2.0] : [2.0, 4.6];
  w.col(x - bw / 2, x + bw / 2, z - bd / 2, z + bd / 2, 0, 1.15);
  const [cw, cd] = alongX ? [1.9, 1.6] : [1.6, 1.9];
  w.col(x - cw / 2, x + cw / 2, z - cd / 2, z + cd / 2, 1.15, 1.65);
}

function buildingBlock(w, L, M, cx, cz, br, itype = null) {
  w.box(cx, 0, cz, B, CURB, B, M.walk, { cast: false });
  const H = () => L.hmin + br() * (L.hmax - L.hmin);
  const col = () => L.buildings[Math.floor(br() * L.buildings.length)];
  const lay = br();
  const lots = lay < 0.3 ? [[cx, cz, 18, 18]] : lay < 0.6 ? [[cx, cz - 5, 18, 8], [cx, cz + 5, 18, 8]]
    : [[cx - 5, cz - 5, 8, 8], [cx + 5, cz - 5, 8, 8], [cx - 5, cz + 5, 8, 8], [cx + 5, cz + 5, 8, 8]];
  for (const [x, z, bw, bd] of lots) {
    if (itype) { // the first lot becomes a building you can go inside, door facing the street
      const dx = x - cx, dz = z - cz, k = Math.abs(dz) >= Math.abs(dx) ? (dz > 0 ? 2 : 0) : (dx > 0 ? 1 : 3);
      enterableBuilding(w, L, M, x, z, bw, bd, Math.max(H(), 7), col(), itype, k, curStyles[Math.floor(Math.random() * curStyles.length)]);
      itype = null; continue;
    }
    if (lots.length === 4 && br() < 0.15) { bench(w, M, x, z); w.cheese(x - 2, z + 2); w.cheese(x + 2, z - 2); continue; }
    building(w, M, x, z, bw, bd, H(), col());
  }
  streetLife(w, L, cx, cz, br);
  // decoy crate stacks (with golden cheese on top!)
  if (br() < 0.65) {
    const side = br() < 0.5 ? -1 : 1; const n = 1 + Math.floor(br() * 3);
    const x = cx + (br() - 0.5) * 14, z = cz + side * 10;
    if (!w.nearDoor(x, z, 3.5)) { const top = crateStack(w, M, x, z, n); w.cheese(x, z, { y: top, gold: n >= 2 }); }
  }
  if (br() < 0.5) { const x = cx + (br() - 0.5) * 16, z = cz + (br() < 0.5 ? -10.2 : 10.2); if (!w.nearDoor(x, z)) w.mesh(new THREE.CylinderGeometry(0.35, 0.3, 0.9, 12), M.bin, x, CURB + 0.45, z); if (!w.nearDoor(x, z)) w.col(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 0, CURB + 0.9); }
}

// the market square with the shopkeeper's stall (the stall faces -z; you stand in front of the counter)
function marketStall(w, x, z, cloth, ground = null) {
  const wood = kmat('#8b5a2b', { roughness: 0.9 }), dark = kmat('#5a3b22', { roughness: 0.9 });
  if (ground) w.box(x, 0, z, B, CURB, B, ground, { cast: false });
  const y = ground ? CURB : 0;
  w.box(x, y, z, 5.4, 0.95, 1.2, wood);                                   // counter
  w.box(x, y + 0.95, z, 5.6, 0.08, 1.35, dark, { collide: false });
  w.box(x, y, z + 1.9, 5.4, 0.75, 1.6, dark);                              // shopkeeper's box to stand on
  w.box(x, y, z + 3.0, 5.6, 2.4, 0.3, wood);                               // back wall with shelves
  for (const sh of [1.0, 1.7]) w.box(x, y + sh, z + 2.75, 5.4, 0.08, 0.4, dark, { collide: false });
  for (const sx of [-2.7, 2.7]) for (const sz of [-0.5, 3.0]) w.mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 8), dark, x + sx, y + 1.8, z + sz);
  const stripe = kmat(cloth);
  for (let i = 0; i < 8; i++) w.box(x - 2.8 + i * 0.8 + 0.4, y + 3.55, z + 1.25, 0.8, 0.08, 4.4, i % 2 ? stripe : kmat('#f4f1ea'), { collide: false });
  for (let i = 0; i < 4; i++) w.mesh(new THREE.SphereGeometry(0.2, 10, 8), kmat('#ffd447', { emissive: '#5a4300', emissiveIntensity: 0.3 }), x - 2 + i * 1.3, y + 1.3, z + 2.75);
  w.shop = { x, z, y, standX: x, standZ: z - 1.6, keeperX: x, keeperZ: z + 1.7, keeperY: y + 0.75, cloth };
}
function marketBlock(w, L, M, cx, cz) {
  marketStall(w, cx, cz - 2, L.buildings[1] === '#f4efe6' ? '#2a6f97' : '#c1121f', M.walk);
  for (const [x, z] of [[-8, -8], [8, -8], [-8, 7], [8, 7]]) tree(w, M, cx + x, cz + z, 0.85);
  bench(w, M, cx - 5, cz + 6); bench(w, M, cx + 5, cz + 6);
  for (let i = 0; i < 6; i++) w.cheese(cx - 7.5 + i * 3, cz - 7);
}

// trees along the footpath and local street details (phone boxes, hydrants, stalls...)
function streetLife(w, L, cx, cz, br) {
  const edges = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  if (L.streetTrees) for (const [ex, ez] of edges.slice(0, 2 + Math.floor(br() * 3))) for (let t = -6; t <= 6; t += 6) {
    const x = cx + (ex ? ex * 10.4 : t), z = cz + (ez ? ez * 10.4 : t);
    if (!w.solid(x, z, 0.9) && !w.nearDoor(x, z)) tree(w, null, x, z, 0.75 + br() * 0.25);
  }
  const n = L.props.length ? 1 + Math.floor(br() * 2) : 0;
  for (let i = 0; i < n; i++) {
    const [ex, ez] = edges[Math.floor(br() * 4)], t = (br() - 0.5) * 12;
    const x = cx + (ex ? ex * 10.0 : t), z = cz + (ez ? ez * 10.0 : t);
    if (!w.solid(x, z, 1.2) && !w.nearDoor(x, z, 3.5)) prop(w, L.props[Math.floor(br() * L.props.length)], x, z, Math.atan2(ex, ez));
  }
}

function parkBlock(w, M, cx, cz, br) {
  w.box(cx, 0, cz, B, CURB, B, curL && curL.terrain === 'desert' ? M.walk : M.grass, { cast: false });
  const n = 4 + Math.floor(br() * 4);
  for (let i = 0; i < n; i++) tree(w, M, cx + (br() - 0.5) * 17, cz + (br() - 0.5) * 17, 0.8 + br() * 0.5);
  bench(w, M, cx, cz + 4); bench(w, M, cx - 4, cz, 1);
  if (br() < 0.6) { w.mesh(new THREE.CylinderGeometry(2.5, 2.5, 0.06, 24), M.water, cx + 4, CURB + 0.03, cz - 4, { cast: false }); }
  for (let i = 0; i < 8; i++) { const x = cx + (br() - 0.5) * 18, z = cz + (br() - 0.5) * 18; if (!w.solid(x, z)) w.cheese(x, z); }
}

// ---------- key hiding places ----------
function keyRoof(w, L, M, cx, cz, br) {
  w.box(cx, 0, cz, B, CURB, B, M.walk, { cast: false });
  const n = L.keyH || 6;
  const top = building(w, M, cx, cz - 5, 18, 8, n + 0.5, L.buildings[0], CURB, { flat: true });
  building(w, M, cx, cz + 5, 18, 8, n + 4 + br() * 4, L.buildings[2]);
  // a staircase of crates leaning against the wall
  for (let k = 1; k <= n; k++) crateStack(w, M, cx - 7.6 + (k - 1) * 1.4, cz - 9.7, k, 1.4);
  w.addKey(cx + 6, top, cz - 5);
  for (const dx of [-6, -2, 2]) w.cheese(cx + dx, cz - 5, { y: top, gold: true });
  w.box(cx - 3, top, cz - 3, 1.6, 1, 1.4, M.metal);
}

function keyMaze(w, L, M, cx, cz, br) {
  w.box(cx, 0, cz, B, CURB, B, M.grass, { cast: false });
  const C = 6, cell = 3.3, x0 = cx - (C * cell) / 2, z0 = cz - (C * cell) / 2, hh = 2.6, th = 0.5;
  const hW = Array.from({ length: C + 1 }, () => Array(C).fill(true));    // walls along x (between rows)
  const vW = Array.from({ length: C }, () => Array(C + 1).fill(true));    // walls along z (between cols)
  const seen = Array.from({ length: C }, () => Array(C).fill(false));
  const rnd = Math.random;
  const stack = [[0, 0]]; seen[0][0] = true;
  while (stack.length) {
    const [r, c] = stack[stack.length - 1];
    const nb = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < C && b < C && !seen[a][b]);
    if (!nb.length) { stack.pop(); continue; }
    const [a, b] = nb[Math.floor(rnd() * nb.length)];
    if (a !== r) hW[Math.max(a, r)][c] = false; else vW[r][Math.max(b, c)] = false;
    seen[a][b] = true; stack.push([a, b]);
  }
  const er = C - 1, ec = Math.floor(rnd() * C); hW[C][ec] = false; // entrance on the +z side
  // farthest cell from the entrance gets the key
  const dist = Array.from({ length: C }, () => Array(C).fill(-1)); dist[er][ec] = 0; const q = [[er, ec]]; let far = [er, ec];
  while (q.length) {
    const [r, c] = q.shift(); if (dist[r][c] > dist[far[0]][far[1]]) far = [r, c];
    const moves = [[r - 1, c, !hW[r][c]], [r + 1, c, r + 1 < C && !hW[r + 1][c]], [r, c - 1, !vW[r][c]], [r, c + 1, c + 1 < C && !vW[r][c + 1]]];
    for (const [a, b, open] of moves) if (open && a >= 0 && b >= 0 && a < C && b < C && dist[a][b] < 0) { dist[a][b] = dist[r][c] + 1; q.push([a, b]); }
  }
  for (let r = 0; r <= C; r++) for (let c = 0; c < C; c++) if (hW[r][c]) w.box(x0 + c * cell + cell / 2, CURB, z0 + r * cell, cell + th, hh, th, M.hedge);
  for (let r = 0; r < C; r++) for (let c = 0; c <= C; c++) if (vW[r][c]) w.box(x0 + c * cell, CURB, z0 + r * cell + cell / 2, th, hh, cell + th, M.hedge);
  const cellPos = (r, c) => [x0 + c * cell + cell / 2, z0 + r * cell + cell / 2];
  const [kx, kz] = cellPos(...far); w.addKey(kx, CURB, kz);
  for (let i = 0; i < 12; i++) { const [x, z] = cellPos(Math.floor(rnd() * C), Math.floor(rnd() * C)); if (Math.hypot(x - kx, z - kz) > 1) w.cheese(x, z, { gold: i < 2 }); }
  // a sign at the entrance
  const [sx] = cellPos(er, ec); w.box(sx + 2, CURB, z0 + C * cell + 1, 0.15, 1.4, 0.15, M.wood, { collide: false });
  w.box(sx + 2, CURB + 1.2, z0 + C * cell + 1, 1.2, 0.6, 0.1, M.wood, { collide: false });
}

function keyHole(w, L, M, cx, cz, br) {
  w.box(cx, 0, cz, B, CURB, B, M.walk, { cast: false });
  const H = 9, c1 = L.buildings[1], c2 = L.buildings[3];
  building(w, M, cx, cz - 7.5, 18, 3, H, c1, CURB, { flat: true });
  building(w, M, cx - 7.5, cz, 3, 12, H, c2, CURB, { flat: true });
  building(w, M, cx + 7.5, cz, 3, 12, H, c2, CURB, { flat: true });
  // south wall with a tiny rat hole
  const gx = cx + (Math.random() - 0.5) * 10, gap = 1.1;
  const lw = gx - gap / 2 - (cx - 9), rw = cx + 9 - (gx + gap / 2);
  building(w, M, cx - 9 + lw / 2, cz + 7.5, lw, 3, H, c1, CURB, { flat: true });
  building(w, M, gx + gap / 2 + rw / 2, cz + 7.5, rw, 3, H, c1, CURB, { flat: true });
  building(w, M, gx, cz + 7.5, gap, 3, H - 1.3, c1, CURB + 1.3, { flat: true });
  // a dumpster hiding the hole
  const side = Math.random() < 0.5 ? -1 : 1;
  w.box(gx + side * 1.0, CURB, cz + 10.5, 2.6, 1.5, 1.1, M.dumpster);
  w.mesh(new THREE.SphereGeometry(0.45, 10, 8), M.bag, gx - side * 1.6, CURB + 0.35, cz + 10.2);
  // courtyard
  w.box(cx, CURB, cz, 12, 0.02, 12, M.grass, { collide: false, cast: false });
  const corners = [[-4.5, -4.5], [4.5, -4.5], [-4.5, 4.5], [4.5, 4.5]];
  const [kx, kz] = corners[Math.floor(Math.random() * 3)];
  w.addKey(cx + kx, CURB, cz + kz);
  tree(w, M, cx, cz - 1, 1.1);
  for (let i = 0; i < 12; i++) { const x = cx + (Math.random() - 0.5) * 10, z = cz + (Math.random() - 0.5) * 10; if (!w.solid(x, z)) w.cheese(x, z, { gold: i < 3 }); }
}

// ---------- landmarks ----------
function landmark(w, L, M, cx, cz, id) {
  w.box(cx, 0, cz, B, CURB, B, M.walk, { cast: false });
  if (LANDMARKS[id]) { LANDMARKS[id](w, L, cx, cz, { M }); return; }
  if (id === 'tower' || id === 'redtower') {
    const red = id === 'redtower';
    const m = std(red ? '#e63922' : '#7a6a58', { roughness: 0.6, metalness: 0.3 });
    const m2 = red ? std('#ffffff', { roughness: 0.6 }) : m;
    const up = new THREE.Vector3(0, 1, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const a = new THREE.Vector3(sx * 6, 0, sz * 6), b = new THREE.Vector3(sx * 1.6, 15, sz * 1.6);
      const dir = b.clone().sub(a); const len = dir.length();
      const leg = w.mesh(new THREE.CylinderGeometry(0.45, 0.9, len, 4), m, cx + (a.x + b.x) / 2, (a.y + b.y) / 2, cz + (a.z + b.z) / 2);
      leg.quaternion.setFromUnitVectors(up, dir.normalize());
      w.col(cx + sx * 6 - 1, cx + sx * 6 + 1, cz + sz * 6 - 1, cz + sz * 6 + 1, 0, 3);
    }
    w.box(cx, 6, cz, 10, 0.7, 10, m2, { collide: false });
    w.box(cx, 14.5, cz, 4.4, 0.6, 4.4, m2, { collide: false });
    if (red) w.box(cx, 20, cz, 2.6, 0.5, 2.6, m2, { collide: false });
    w.mesh(new THREE.CylinderGeometry(0.4, 2, 12, 4), m, cx, 21, cz, { ry: PI / 4 });
    w.mesh(new THREE.CylinderGeometry(0.08, 0.4, 5, 6), m, cx, 29.5, cz);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; w.cheese(cx + Math.cos(a) * 3, cz + Math.sin(a) * 3, { gold: i === 0 }); }
  } else if (id === 'opera') {
    // harbour water + white sail shells
    w.box(cx, 0.02, cz + 6, B, 0.13, 10, M.water, { collide: false, cast: false });
    w.box(cx, CURB, cz - 1, 16, 1.2, 8, std('#d9b38c'));
    const shell = std('#fbfbf8', { roughness: 0.4 });
    [[-5, 4.5, 0.2], [-1.5, 5.5, 0.1], [2, 6.5, 0], [5.5, 4, -0.1]].forEach(([x, r, tilt]) => {
      const sh = w.mesh(new THREE.SphereGeometry(r, 18, 10, 0, PI, 0, PI / 2), shell, cx + x, CURB + 1.2, cz - 1, { scale: [0.45, 1, 1] });
      sh.rotation.set(0, PI / 2, tilt); sh.material.side = THREE.DoubleSide;
    });
    w.col(cx - 8, cx + 8, cz - 5, cz + 3, 0, CURB + 1.2);
    for (let i = 0; i < 10; i++) w.cheese(cx - 7 + i * 1.6, cz + 2, { y: CURB + 1.2, gold: i === 4 });
    for (let i = 0; i < 6; i++) w.cheese(cx - 9 + i * 3.5, cz - 8);
  } else if (id === 'clock') {
    // a big station building with a clock tower and green dome
    const tx = cx, tz = cz - 4;
    building(w, M, tx, tz, 16, 6, 7, '#d9a441', CURB, { flat: true });
    building(w, M, tx - 6, tz + 0.5, 3, 3, 14, '#d9a441', CURB, { flat: true });
    const face = w.mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.1, 24), std('#ffffff', { emissive: '#fff8d0', emissiveIntensity: 0.4 }), tx - 6, CURB + 11.5, tz + 2.05, { rx: PI / 2, cast: false });
    face.userData.noMerge = true;
    w.mesh(new THREE.SphereGeometry(3, 20, 12, 0, PI * 2, 0, PI / 2), std('#5f9e7a'), tx + 2, CURB + 7, tz);
    // tram on its tracks
    w.box(cx, 0.02, cz + 5, B, 0.04, 0.2, M.metal, { collide: false, cast: false });
    w.box(cx, 0.02, cz + 6.4, B, 0.04, 0.2, M.metal, { collide: false, cast: false });
    w.box(cx + 2, CURB, cz + 5.7, 7, 2.2, 2, std('#3d8f4f'));
    w.box(cx + 2, CURB + 1.2, cz + 5.7, 7.05, 0.6, 2.05, std('#f2c94c'), { collide: false });
    w.cheese(cx + 2, cz + 5.7, { y: CURB + 2.2, gold: true });
    for (let i = 0; i < 10; i++) w.cheese(cx - 9 + i * 2, cz + 9);
  } else if (id === 'pagoda') {
    const wood = std('#8c2f1b'), roofM = std('#2f2f35');
    for (let i = 0; i < 5; i++) {
      const sz = 6 - i * 0.8, y = CURB + i * 2.6;
      w.box(cx, y, cz, sz, 2.1, sz, wood, { collide: i === 0 });
      w.mesh(new THREE.ConeGeometry(sz * 0.95, 1.2, 4, 1), roofM, cx, y + 2.6, cz, { ry: PI / 4 });
    }
    w.mesh(new THREE.CylinderGeometry(0.08, 0.15, 3, 6), std('#c9a227', { metalness: 0.6 }), cx, CURB + 14.5, cz);
    // a row of red torii gates
    const torii = std('#d62828');
    for (let i = 0; i < 5; i++) {
      const z = cz + 4.5 + i * 1.4;
      for (const s of [-1, 1]) w.mesh(new THREE.CylinderGeometry(0.18, 0.2, 3, 10), torii, cx + 1.6 * s, CURB + 1.5, z);
      w.box(cx, CURB + 2.8, z, 4.4, 0.3, 0.4, torii, { collide: false });
      w.box(cx, CURB + 3.2, z, 5, 0.3, 0.5, std('#1b1b1b'), { collide: false });
      for (const s of [-1, 1]) w.col(cx + 1.6 * s - 0.2, cx + 1.6 * s + 0.2, z - 0.2, z + 0.2, 0, CURB + 3);
      w.cheese(cx, z);
    }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; w.cheese(cx + Math.cos(a) * 5, cz + Math.sin(a) * 5 - 1, { gold: i === 0 }); }
  } else if (id === 'fountain') {
    w.mesh(new THREE.CylinderGeometry(5, 5.2, 0.8, 32), M.stone, cx, CURB + 0.4, cz);
    w.mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.1, 32), M.water, cx, CURB + 0.78, cz, { cast: false });
    w.col(cx - 4.5, cx + 4.5, cz - 4.5, cz + 4.5, 0, CURB + 0.85);
    w.box(cx, CURB + 0.8, cz, 1.6, 2, 1.6, M.stone);
    const big = w.mesh(new THREE.CylinderGeometry(1.7, 1.7, 1.1, 3), sharedAssets().cheeseMat, cx, CURB + 3.35, cz, { rz: 0.15 });
    big.userData.noMerge = true;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; w.mesh(new THREE.CylinderGeometry(0.1, 0.15, 1.5, 6), M.water, cx + Math.cos(a) * 3, CURB + 1.5, cz + Math.sin(a) * 3, { cast: false }); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; w.cheese(cx + Math.cos(a) * 7, cz + Math.sin(a) * 7); }
    w.cheese(cx, cz, { y: CURB + 3.9, gold: true });
  } else if (id === 'colosseum') {
    const m = std('#dcc6a0'); const segs = 24, R = 8.5;
    w.mesh(new THREE.CylinderGeometry(R - 0.6, R - 0.6, 0.05, 32), std('#e9d8a6'), cx, CURB + 0.02, cz, { cast: false });
    for (let i = 0; i < segs; i++) {
      if (i % 6 === 0) continue; // entrances
      const a = (i / segs) * PI * 2, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R, h = 6 + (i % 2) * 1.5;
      const seg = w.mesh(new THREE.BoxGeometry(2.3, h, 1.2), m, x, CURB + h / 2, z, { ry: -a + PI / 2 });
      const arch = w.mesh(new THREE.BoxGeometry(1.0, 1.8, 1.25), M.dark, x, CURB + 3.5, z, { ry: -a + PI / 2, cast: false });
      const hx = Math.abs(Math.cos(a)) * 0.6 + Math.abs(Math.sin(a)) * 1.15, hz = Math.abs(Math.sin(a)) * 0.6 + Math.abs(Math.cos(a)) * 1.15;
      w.col(x - hx * 0.8, x + hx * 0.8, z - hz * 0.8, z + hz * 0.8, 0, CURB + h);
      seg.userData.block = true; arch.userData.block = false;
    }
    for (let i = 0; i < 14; i++) { const a = Math.random() * PI * 2, r = Math.random() * 6; w.cheese(cx + Math.cos(a) * r, cz + Math.sin(a) * r, { gold: i < 2 }); }
  } else if (id === 'canal') {
    w.box(cx, CURB + 0.01, cz, B, 0.04, 6, M.water, { collide: false, cast: false });
    w.box(cx - 5, CURB, cz, 1.6, 0.6, 7, M.stone); // little bridge
    w.box(cx + 3, CURB + 0.05, cz, 4.5, 0.4, 0.9, std('#111111'));
    const tx = cx + 7, tz = cz + 7;
    building(w, M, tx, tz, 3.2, 3.2, 20, '#b5523b', CURB, { flat: true });
    w.mesh(new THREE.ConeGeometry(2.4, 4, 4), std('#4a7c59'), tx, CURB + 22, tz, { ry: PI / 4 });
    for (let i = 0; i < 10; i++) w.cheese(cx - 9 + i * 2, cz + (i % 2 ? 1.5 : -1.5), { gold: i === 5 });
  }
}

// ---------- full city ----------
export function buildCity(L, idx, hasKey = true, borders = []) {
  clearCityCaches(); resetKit(); curL = L;
  const w = new World(); w.sky = L.sky; w.fog = L.fog; w.half = HALF - 0.8;
  const R = mulberry32(9001 + idx * 131);
  const desert = L.terrain === 'desert', waterSouth = ['harbour', 'fjord', 'lagoon', 'sydneyharbour'].includes(L.terrain);
  const M = {
    asphalt: new THREE.MeshStandardMaterial({ map: asphaltTex(L.ground), roughness: 0.95 }), walk: new THREE.MeshStandardMaterial({ map: paverTex(L.walk), roughness: 0.9 }),
    grass: new THREE.MeshStandardMaterial({ map: grassTex(), roughness: 1 }), line: std('#f2f2ee', { roughness: 0.6 }),
    hedge: new THREE.MeshStandardMaterial({ map: leafTex(desert ? '#5c7a3a' : '#2d6a4f'), roughness: 1 }), trunk: std('#5c4230', { roughness: 1 }),
    leaf: new THREE.MeshStandardMaterial({ map: leafTex('#3f7d3a'), roughness: 1 }), leaf2: new THREE.MeshStandardMaterial({ map: leafTex('#2f6b35'), roughness: 1 }),
    crate: new THREE.MeshStandardMaterial({ map: woodTex('#b8875a'), roughness: 0.9 }), crateDark: new THREE.MeshStandardMaterial({ map: woodTex('#96693d'), roughness: 0.9 }),
    metal: std('#5a6068', { metalness: 0.4, roughness: 0.5 }), lamp: std('#fff3b0', { emissive: '#ffe066', emissiveIntensity: 0.8 }),
    dumpster: std('#2d5a3d', { roughness: 0.6, metalness: 0.4 }), bag: std('#222222', { roughness: 0.3 }), roof: new THREE.MeshStandardMaterial({ map: gravelTex(), roughness: 1 }), stone: std('#d6ccc2'),
    water: new THREE.MeshPhysicalMaterial({ color: '#2b6f8f', roughness: 0.05, metalness: 0.2, clearcoat: 1, transparent: true, opacity: 0.9 }), wood: std('#8b5a2b'),
    tire: std('#222222'), glass: std('#a9d6e5', { roughness: 0.1, metalness: 0.3 }), dark: std('#1b1b1b'), bin: std('#3d5a80'), car: {},
  };
  setLandmarkMaterials(M);
  curStyles = L.styles || ['plaster'];
  M.asphalt.map.repeat.set((T + 500) / 7, (T + 500) / 7); M.walk.map.repeat.set(B / 2.5, B / 2.5); M.grass.map.repeat.set(5, 5);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(T + 500, T + 500), M.asphalt);
  ground.rotation.x = -PI / 2; ground.receiveShadow = true; ground.userData.noMerge = true; w.static.add(ground);
  w.group.add(skyDome(mixc(L.sky, '#1d4e89', 0.45), L.fog));
  const nearX = (t) => { const m = (((t - streetC(0)) % (B + S)) + (B + S)) % (B + S); return m < S / 2 + 0.5 || m > B + S - S / 2 - 0.5; };
  if (!L.noLines) for (let k = 0; k <= N; k++) {
    const c = streetC(k);
    for (let t = -HALF + 1; t < HALF - 1; t += 3) {
      if (nearX(t) || nearX(t + 1.5)) continue;
      w.box(t, 0.005, c, 1.5, 0.02, 0.15, M.line, { collide: false, cast: false });
      w.box(c, 0.005, t, 0.15, 0.02, 1.5, M.line, { collide: false, cast: false });
    }
    // zebra crossings at every intersection
    for (let j = 0; j <= N; j++) {
      const d = streetC(j);
      for (const side of [-1, 1]) for (let q = -3.6; q <= 3.6; q += 0.9) {
        w.box(c + q, 0.006, d + side * (S / 2 + 0.9), 0.45, 0.02, 1.4, M.line, { collide: false, cast: false });
        w.box(d + side * (S / 2 + 0.9), 0.006, c + q, 1.4, 0.02, 0.45, M.line, { collide: false, cast: false });
      }
    }
  }
  // scenery: beaches, harbours, fjords, desert, mountains...
  let south;
  if (L.terrain === 'sydneyharbour') { const h = sydneyHarbour(w, L, { HALF, T }); south = h.south; w.water = h.water; w.bridge = h.bridge; }
  else south = scenery(w, L, { HALF, T });
  const north = backdrop(w, L, { HALF });
  // skyline beyond the edge of the map (not where there is water, sand or mountains)
  const skyMats = L.buildings.map((c) => new THREE.MeshStandardMaterial({ map: facadeTexture(c, 9, 30, curStyles[0], false), roughness: 0.9 }));
  for (let side = 0; side < 4; side++) {
    if ((side === 0 && north) || (side === 1 && (south > HALF || waterSouth)) || desert) continue;
    for (let t = -HALF - 30; t < HALF + 30; t += 9) {
      const d = HALF + 8 + R() * 25, h = Math.min(L.hmax + 10, 12 + R() * 30), wd = 7 + R() * 5;
      const [x, z] = [[t, -d], [t, d], [-d, t], [d, t]][side];
      w.box(x, 0, z, wd, h, wd, skyMats[Math.floor(R() * skyMats.length)], { collide: false, cast: false });
    }
  }
  // invisible walls at the edge (a beach lets you walk further south)
  const E = Math.max(HALF + 40, south + 10);
  w.col(-HALF - 5, -HALF, -E, E, 0, 999); w.col(HALF, HALF + 5, -E, E, 0, 999);
  w.col(-E, E, -HALF - 5, -HALF, 0, 999); w.col(-E, E, south, south + 5, 0, 999);
  w.south = south;

  // famous places go in fixed blocks; by the water when the city has a waterfront
  const slots = waterSouth ? [[2, 4], [2, 2], [3, 1]] : [[2, 2], [3, 1], [1, 3]];
  const lm = {}; (L.landmarks || []).forEach((id, n) => { if (slots[n]) lm[slots[n][0] * N + slots[n][1]] = id; });
  const MARKET = 1 * N + 1; // the shopkeeper's market square, near where you start
  // pick the key block (never next to where you start, never on a landmark)
  const cands = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (!(i >= 1 && i <= 2 && j >= 1 && j <= 2) && !lm[i * N + j]) cands.push([i, j]);
  const [ki, kj] = cands[Math.floor(Math.random() * cands.length)];

  const parks = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) parks.push(R() < (desert ? 0.3 : 0.2));
  // pick ~5 normal building blocks to have a place you can go inside
  // about 11 places per city you can go inside (every normal block that isn't a park, landmark or the key spot)
  const inside = {}, kinds = ['kitchen', 'shop', 'house', 'cafe', 'bakery', 'house', 'shop', 'kitchen', 'cafe', 'house', 'bakery'];
  const spots = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (!parks[i * N + j] && !lm[i * N + j] && i * N + j !== MARKET && !(hasKey && i === ki && j === kj)) spots.push(i * N + j);
  spots.sort(() => Math.random() - 0.5).slice(0, kinds.length).forEach((b, n) => { inside[b] = kinds[n]; });
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const cx = blockC(i), cz = blockC(j), br = mulberry32(idx * 1000 + i * 31 + j * 7 + 1), b = i * N + j;
    if (lm[b]) landmark(w, L, M, cx, cz, lm[b]);
    else if (b === MARKET) marketBlock(w, L, M, cx, cz);
    else if (hasKey && i === ki && j === kj) ({ roof: keyRoof, maze: keyMaze, hole: keyHole })[L.strategy](w, L, M, cx, cz, br);
    else if (parks[b]) parkBlock(w, M, cx, cz, br);
    else buildingBlock(w, L, M, cx, cz, br, inside[b]);
    lamp(w, M, cx - 10.6, cz - 10.6); lamp(w, M, cx + 10.6, cz + 10.6);
  }

  // start in the road next to the middle of town, clear of the traffic lanes
  const spawn = new THREE.Vector3(streetC(2) + 3.6, 0, streetC(2) + 3.6);
  // parked cars (local kinds: yellow cabs in New York, black cabs in London...)
  const parkKinds = (L.vehicles || ['car']).filter((k) => !['bus', 'citybus', 'tram', 'scooter'].includes(k));
  for (let k = 0; k <= N; k++) for (const alongX of [true, false]) {
    const n = 1 + Math.floor(R() * 2);
    for (let i = 0; i < n; i++) {
      const t = -HALF + 6 + R() * (T - 12), off = (R() < 0.5 ? -1 : 1) * 3.75;
      const x = alongX ? t : streetC(k) + off, z = alongX ? streetC(k) + off : t;
      if (z > south - 4 || w.nearDoor(x, z, 5) || Math.hypot(x - spawn.x, z - spawn.z) < 9 || w.solid(x, z, 1.5) || Math.abs(((t + HALF - S / 2) % (B + S) + (B + S)) % (B + S)) < 6 || Math.abs(((t + HALF - S / 2) % (B + S) + (B + S)) % (B + S)) > B + S - 6) continue;
      const v = vehicleModel(parkKinds.length ? parkKinds[Math.floor(R() * parkKinds.length)] : 'car', L);
      v.g.position.set(x, 0, z); v.g.rotation.y = alongX ? PI / 2 : 0; w.static.add(v.g);
      const [bw, bd] = alongX ? [v.hl * 2, v.hw * 2] : [v.hw * 2, v.hl * 2];
      w.col(x - bw / 2, x + bw / 2, z - bd / 2, z + bd / 2, 0, 1.15);
      if (kind(v)) w.col(x - bw / 2.4, x + bw / 2.4, z - bd / 2.4, z + bd / 2.4, 1.15, 1.65);
      if (R() < 0.5) w.cheese(x, z, { y: 1.65, gold: R() < 0.4 });
    }
  }
  function kind(v) { return v.hl > 2; }
  // cheese everywhere along the streets
  const cr = Math.random;
  for (let k = 0; k <= N; k++) for (let t = -HALF + 3; t < HALF - 3; t += 5.5) {
    for (const alongX of [true, false]) {
      if (cr() > 0.55) continue;
      const a = t + (cr() - 0.5) * 2, b = streetC(k) + (cr() - 0.5) * 7;
      const x = alongX ? a : b, z = alongX ? b : a;
      if (!w.solid(x, z, 0.7)) w.cheese(x, z);
    }
  }
  w.spawn.copy(spawn); w.spawnYaw = 0;
  // moving traffic: local vehicles, driving on the correct side of the road for the country
  w.traffic = [];
  const vk = L.vehicles || ['car'];
  for (let k = 0; k <= N; k++) for (const axis of ['x', 'z']) {
    const dir = (k + (axis === 'z' ? 1 : 0)) % 2 ? 1 : -1;
    const right = axis === 'x' ? dir : -dir;                       // which side is "right" of travel
    const lane = streetC(k) + right * 1.5 * (L.driveLeft ? -1 : 1);
    const v = vehicleModel(vk[(k * 2 + (axis === 'z' ? 1 : 0)) % vk.length], L);
    v.g.rotation.y = axis === 'x' ? (dir > 0 ? PI / 2 : -PI / 2) : (dir > 0 ? 0 : PI);
    w.group.add(v.g);
    const onBridge = axis === 'z' && w.bridge && Math.abs(streetC(k) - w.bridge.x) < 1;
    const max = onBridge ? w.bridge.end : axis === 'z' && (south > HALF || waterSouth) ? HALF - v.hl : HALF + 25;   // roads end at the beach or the water
    w.traffic.push({ axis, lane, dir, t: -HALF + Math.random() * T, speed: 8 + Math.random() * 3, mesh: v.g, hl: v.hl, hw: v.hw, min: -HALF - 25, max, yAt: onBridge ? w.bridge.deckY : null });
  }
  // footpath loops around every block for people
  w.walkLoops = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) w.walkLoops.push({ cx: blockC(i), cz: blockC(j), r: B / 2 - 0.9 });
  w.cityHalf = HALF;
  // glowing see-through borders to the other city in the same country
  w.borders = borders.map((b) => addBorder(w, b.side, b.open, b.name, b.to));
  // street intersections the chef walks between
  w.nodes = [];
  for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) w.nodes.push({ a, b, x: streetC(a), z: streetC(b) });
  w.nodeAt = (a, b) => w.nodes.find((n) => n.a === a && n.b === b);
  const far = w.nodes.filter((n) => Math.hypot(n.x - spawn.x, n.z - spawn.z) > 50);
  w.chefSpawn = far[Math.floor(Math.random() * far.length)];
  w.finalize();
  curL = null;
  return w;
}

// ---------- borders between cities ----------
function borderSign(text) {
  return canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = 'rgba(20,40,70,0.85)'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 26); g.fill();
    g.strokeStyle = '#9ff0ff'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#ffffff'; g.font = 'bold 60px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4, w - 40);
  });
}
function addBorder(w, side, open, name, to) {
  const sx = side === 'east' ? 1 : -1, x = sx * (HALF - 0.6), H = 16;
  const tex = canvasTex(64, 256, (g, cw, ch) => {
    const gr = g.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, 'rgba(40,190,255,0.05)'); gr.addColorStop(0.55, 'rgba(40,190,255,0.35)'); gr.addColorStop(1, 'rgba(90,220,255,0.6)');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
    g.fillStyle = 'rgba(220,250,255,0.9)'; g.fillRect(0, ch - 6, cw, 6);
    g.strokeStyle = 'rgba(220,250,255,0.55)'; g.lineWidth = 4; for (let y = -64; y < ch; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(cw, y + 64); g.stroke(); }
  }, [T / 6, 1]);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 1, side: THREE.DoubleSide, depthWrite: false, fog: false });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(T, H), mat);
  wall.rotation.y = PI / 2; wall.position.set(x, H / 2, 0); w.group.add(wall);
  // a sign over every road that crosses the border
  const signs = [];
  for (let k = 0; k <= N; k++) {
    const sm = new THREE.MeshBasicMaterial({ map: borderSign(''), transparent: true, side: THREE.DoubleSide });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), sm); sg.position.set(x - sx * 0.4, 1.9, streetC(k)); sg.rotation.y = -sx * PI / 2; w.group.add(sg); signs.push(sg);
  }
  const col = { minX: sx > 0 ? HALF - 1.4 : -HALF, maxX: sx > 0 ? HALF : -HALF + 1.4, minZ: -HALF - 40, maxZ: HALF + 150, bottom: 0, top: 999 };
  const b = { side, to, name, wall, mat, signs, col, open: false, fade: 0 };
  b.setOpen = (o, animate) => {
    b.open = o;
    const text = o ? (sx > 0 ? `${name}  →` : `←  ${name}`) : `🔒 ${name}: find the key`;
    for (const sg of signs) { sg.material.map?.dispose(); sg.material.map = borderSign(text); sg.material.needsUpdate = true; }
    const i = w.colliders.indexOf(col);
    if (o && i >= 0) w.colliders.splice(i, 1);
    if (!o && i < 0) w.colliders.push(col);
    b.fade = o ? (animate ? 1 : 0) : 1; wall.visible = b.fade > 0; mat.opacity = b.fade;
  };
  b.update = (dt, t) => {
    tex.offset.y = -t * 0.15;
    if (b.open && b.fade > 0) { b.fade = Math.max(0, b.fade - dt * 0.6); mat.opacity = b.fade; wall.visible = b.fade > 0; }
    else if (!b.open) mat.opacity = 0.85 + Math.sin(t * 2.5) * 0.15;
  };
  b.setOpen(open, false);
  return b;
}

// ---------- the cheese moon ----------
export function buildMoon() {
  resetKit();
  const w = new World(); w.sky = '#05010f'; w.fog = null; w.gravity = 0.4; w.moon = true; w.radius = 105;
  const cheeseT = cheeseCanvas('#f7cf48', '#e2a91a', 14, 256); cheeseT.repeat.set(30, 30);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(170, 64), new THREE.MeshStandardMaterial({ map: cheeseT, roughness: 0.8 }));
  ground.rotation.x = -PI / 2; ground.receiveShadow = true; ground.userData.noMerge = true; w.static.add(ground);
  const R = Math.random;
  const holeM = std('#d4961a'); const rimM = std('#f2c23a');
  for (let i = 0; i < 26; i++) {
    const a = R() * PI * 2, d = 15 + R() * 85, r = 2 + R() * 5; const x = Math.cos(a) * d, z = Math.sin(a) * d;
    w.mesh(new THREE.CircleGeometry(r, 24), holeM, x, 0.03, z, { rx: -PI / 2, cast: false });
    w.mesh(new THREE.TorusGeometry(r, 0.5, 8, 28), rimM, x, 0.05, z, { rx: -PI / 2, scale: [1, 1, 0.5] });
  }
  // big cheese blocks to bounce around on (low gravity!)
  const blockM = new THREE.MeshStandardMaterial({ map: cheeseCanvas('#ffd447', '#e8b21c'), roughness: 0.7 });
  for (let i = 0; i < 16; i++) {
    const a = R() * PI * 2, d = 18 + R() * 75, x = Math.cos(a) * d, z = Math.sin(a) * d;
    let h = 0;
    for (let s = 0; s < 3; s++) { const sz = 5 - s * 1.4, hh = 1.6 + R() * 1.4; w.box(x, h, z, sz, hh, sz, blockM); h += hh; }
    w.cheese(x, z, { y: h, gold: true });
  }
  // stars, earth
  const sp = new Float32Array(3000 * 3);
  for (let i = 0; i < 3000; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(450); v.y = Math.abs(v.y) * 0.9 + 10; sp.set([v.x, v.y, v.z], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  w.group.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 2, sizeAttenuation: false })));
  const ec = document.createElement('canvas'); ec.width = 256; ec.height = 128; const eg = ec.getContext('2d');
  eg.fillStyle = '#2b6cd4'; eg.fillRect(0, 0, 256, 128); eg.fillStyle = '#3fa34d';
  for (let i = 0; i < 14; i++) { eg.beginPath(); eg.ellipse(R() * 256, 20 + R() * 88, 10 + R() * 25, 6 + R() * 15, R() * 3, 0, 7); eg.fill(); }
  const et = new THREE.CanvasTexture(ec); et.colorSpace = THREE.SRGBColorSpace;
  const earth = new THREE.Mesh(new THREE.SphereGeometry(28, 32, 24), new THREE.MeshStandardMaterial({ map: et, emissive: '#1a3a7a', emissiveIntensity: 0.5 }));
  earth.position.set(150, 110, -260); w.group.add(earth); w.anim.push((t) => { earth.rotation.y = t * 0.05; });
  // the spaceship you arrived in
  const hull = std('#c9ced6', { metalness: 0.7, roughness: 0.3 });
  w.mesh(new THREE.CylinderGeometry(2.4, 3, 0.7, 32), hull, 12, 1.1, -12);
  w.mesh(new THREE.SphereGeometry(1.4, 24, 12, 0, PI * 2, 0, PI / 2), new THREE.MeshStandardMaterial({ color: '#bde0fe', transparent: true, opacity: 0.5 }), 12, 1.45, -12);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; w.mesh(new THREE.CylinderGeometry(0.1, 0.15, 1, 6), hull, 12 + Math.cos(a) * 2, 0.5, -12 + Math.sin(a) * 2); }
  w.col(9.6, 14.4, -14.4, -9.6, 0, 1.45);
  // alien sitting on a star (from the drawing)
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + PI / 2, r = i % 2 ? 0.8 : 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? starShape.lineTo(x, y) : starShape.moveTo(x, y); }
  const star = new THREE.Group(); star.position.set(-10, 7, -16); w.group.add(star);
  const sm = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape, { depth: 0.5, bevelEnabled: false }), std('#fff176', { emissive: '#ffd60a', emissiveIntensity: 0.7 }));
  sm.rotation.x = -PI / 2; star.add(sm);
  const green = std('#7ae582'); const alien = new THREE.Group(); alien.position.y = 0.6; star.add(alien);
  const ab0 = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.5, 4, 10), green); ab0.position.y = 0.5; alien.add(ab0);
  const ah = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), green); ah.position.y = 1.4; alien.add(ah);
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), std('#111')); e.position.set(0.17 * s, 1.47, 0.38); alien.add(e);
    const an = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), green); an.position.set(0.2 * s, 1.95, 0); an.rotation.z = -0.4 * s; alien.add(an);
    const ab = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), std('#ff70a6')); ab.position.set(0.3 * s, 2.2, 0); alien.add(ab);
  }
  const wave = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.5, 4, 8), green); wave.position.set(0.5, 1.0, 0); alien.add(wave);
  w.anim.push((t) => { star.position.y = 7 + Math.sin(t) * 0.6; star.rotation.y = t * 0.3; wave.rotation.z = 2.2 + Math.sin(t * 6) * 0.5; });
  marketStall(w, 0, -16, '#7b2cbf'); // even the moon has a shop
  // GIANT cheeses everywhere: wedges as big as houses, huge wheels and slices to climb on
  const giantM = new THREE.MeshStandardMaterial({ map: cheeseCanvas('#ffd447', '#e2a91a', 14, 256), roughness: 0.6, emissive: '#3a2a00', emissiveIntensity: 0.2 });
  const rindM = std('#e8a910', { roughness: 0.7 });
  for (let i = 0; i < 34; i++) {
    const a = R() * PI * 2, d = 14 + Math.sqrt(R()) * 88, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (w.solid(x, z, 6)) continue;
    const kind = R();
    if (kind < 0.55) { // a giant wedge lying on its side
      const r = 3 + R() * 6, h = 2 + R() * 4;
      w.mesh(new THREE.CylinderGeometry(r, r, h, 3), giantM, x, h / 2, z, { ry: R() * PI * 2 });
      w.col(x - r * 0.45, x + r * 0.45, z - r * 0.45, z + r * 0.45, 0, h);
      w.cheese(x, z, { y: h, gold: R() < 0.5 });
    } else if (kind < 0.8) { // a giant wheel of cheese standing up
      const r = 4 + R() * 4, t = 2.5 + R() * 1.5, ry = R() * PI;
      const wheel = w.mesh(new THREE.CylinderGeometry(r, r, t, 32), [rindM, giantM, giantM], x, r, z, { rz: PI / 2, ry });
      wheel.userData.noMerge = true;
      w.col(x - 1.4, x + 1.4, z - 1.4, z + 1.4, 0, r * 2);
    } else { // a stack of giant cheese slices, like steps
      let h = 0;
      for (let k = 0; k < 4; k++) { const sz = 7 - k * 1.5, hh = 1.4 + R() * 0.8; w.box(x, h, z, sz, hh, sz, giantM); h += hh; }
      w.cheese(x, z, { y: h, gold: true });
    }
  }
  // and plenty of ordinary cheese to munch (you don't have to eat it all!)
  let placed = 0;
  while (placed < 90) {
    const a = R() * PI * 2, d = 4 + Math.sqrt(R()) * 98, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (w.solid(x, z, 0.6)) continue; w.cheese(x, z, { gold: R() < 0.12 }); placed++;
  }
  w.spawn.set(0, 0, 0); w.spawnYaw = PI; w.traffic = []; w.walkLoops = []; w.borders = [];
  w.finalize();
  return w;
}
