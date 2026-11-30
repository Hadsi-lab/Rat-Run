// Builds the cities and the cheese moon: buildings, streets, props, cheese and the hidden key.
import * as THREE from 'three';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';

export function mulberry32(a) { return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const PI = Math.PI;
const N = 5, B = 22, S = 8;             // blocks per side, block size, street width
const T = N * B + (N + 1) * S, HALF = T / 2;
const blockC = (i) => -HALF + S + B / 2 + i * (B + S);
const streetC = (k) => -HALF + S / 2 + k * (B + S);
const CURB = 0.15;

const box1 = new THREE.BoxGeometry(1, 1, 1);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });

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
  return shared;
}

// ---------- world container ----------
class World {
  constructor() {
    this.group = new THREE.Group();
    this.static = new THREE.Group(); this.group.add(this.static);
    this.colliders = []; this.blockers = []; this.cheeses = []; this.key = null; this.anim = [];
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
    for (const m of [...this.static.children]) {
      if (!m.isMesh || m.userData.noMerge || Array.isArray(m.material)) { if (m.userData.block) this.blockers.push(m); continue; }
      const k = m.material.uuid + (m.castShadow ? 'c' : 'n');
      if (!groups.has(k)) groups.set(k, { mat: m.material, cast: m.castShadow, geos: [], block: false, src: [] });
      const gr = groups.get(k);
      const geo = m.geometry.clone(); geo.applyMatrix4(m.matrixWorld); if (geo.index === null) continue;
      for (const name of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(name)) geo.deleteAttribute(name);
      gr.geos.push(geo); gr.src.push(m); gr.block ||= !!m.userData.block;
    }
    for (const gr of groups.values()) {
      const merged = gr.geos.length > 1 ? mergeGeometries(gr.geos, false) : null;
      if (!merged) { gr.geos.forEach((g) => g.dispose()); for (const m of gr.src) if (m.userData.block) this.blockers.push(m); continue; }
      gr.src.forEach((m) => this.static.remove(m)); gr.geos.forEach((g) => g.dispose());
      const mm = new THREE.Mesh(merged, gr.mat); mm.castShadow = gr.cast; mm.receiveShadow = true; this.static.add(mm);
      if (gr.block) this.blockers.push(mm);
    }
  }
}

// ---------- city pieces ----------
function building(w, M, x, z, bw, bd, h, color, y0 = CURB) {
  const side = new THREE.MeshStandardMaterial({ color, roughness: 0.9, map: windowTexture(Math.max(1, Math.round(Math.max(bw, bd) / 3)), Math.max(1, Math.round(h / 3))) });
  const m = new THREE.Mesh(box1, [side, side, M.roof, M.roof, side, side]);
  m.scale.set(bw, h, bd); m.position.set(x, y0 + h / 2, z); m.castShadow = m.receiveShadow = true;
  m.userData.noMerge = true; m.userData.block = true; w.static.add(m);
  w.col(x - bw / 2, x + bw / 2, z - bd / 2, z + bd / 2, y0 === CURB ? 0 : y0, y0 + h);
  return y0 + h;
}
function crateStack(w, M, x, z, n, size = 1.3) {
  for (let i = 0; i < n; i++) w.box(x, CURB + i, z, size, 1, size, i % 2 ? M.crateDark : M.crate, { collide: false });
  w.col(x - size / 2, x + size / 2, z - size / 2, z + size / 2, 0, CURB + n);
  return CURB + n;
}
function tree(w, M, x, z, s = 1) {
  w.mesh(new THREE.CylinderGeometry(0.25 * s, 0.32 * s, 2 * s, 8), M.trunk, x, CURB + s, z);
  w.mesh(new THREE.SphereGeometry(1.4 * s, 12, 10), M.leaf, x, CURB + 2.6 * s, z);
  w.col(x - 0.35 * s, x + 0.35 * s, z - 0.35 * s, z + 0.35 * s, 0, CURB + 2 * s);
}
function bench(w, M, x, z, rot = 0) {
  const [bw, bd] = rot ? [0.7, 2.2] : [2.2, 0.7];
  w.box(x, CURB + 0.35, z, bw, 0.12, bd, M.wood);
  for (const s of [-0.8, 0.8]) w.box(x + (rot ? 0 : s), CURB, z + (rot ? s : 0), 0.15, 0.35, 0.15, M.metal, { collide: false });
  w.col(x - bw / 2, x + bw / 2, z - bd / 2, z + bd / 2, 0, CURB + 0.47);
}
function lamp(w, M, x, z) {
  w.mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.2, 8), M.metal, x, 2.1 + CURB, z);
  w.mesh(new THREE.SphereGeometry(0.3, 10, 8), M.lamp, x, 4.4 + CURB, z, { cast: false });
  w.col(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, 4.5);
}
const CAR_COLORS = ['#e63946', '#457b9d', '#f4a261', '#2a9d8f', '#ffffff', '#ffb703', '#8338ec', '#1d3557'];
function car(w, M, x, z, alongX, color) {
  const m = M.car[color] ||= std(color, { roughness: 0.4, metalness: 0.3 });
  const [L, Wd] = [2.4, 1.2]; const bw = alongX ? L : Wd, bd = alongX ? Wd : L;
  w.box(x, 0.25, z, bw, 0.7, bd, m, { collide: false });
  w.box(x, 0.95, z, alongX ? 1.3 : 1.1, 0.55, alongX ? 1.1 : 1.3, M.glass, { collide: false });
  for (const a of [-0.8, 0.8]) for (const b of [-0.55, 0.55]) {
    const wx = alongX ? a : b, wz = alongX ? b : a;
    w.mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.2, 12), M.tire, x + wx, 0.25, z + wz, alongX ? { rx: PI / 2 } : { rz: PI / 2 });
  }
  w.col(x - bw / 2, x + bw / 2, z - bd / 2, z + bd / 2, 0, 0.95);
  const cw = alongX ? 1.3 : 1.1, cd = alongX ? 1.1 : 1.3;
  w.col(x - cw / 2, x + cw / 2, z - cd / 2, z + cd / 2, 0.95, 1.5);
}

function buildingBlock(w, L, M, cx, cz, br) {
  w.box(cx, 0, cz, B, CURB, B, M.walk, { cast: false });
  const H = () => L.hmin + br() * (L.hmax - L.hmin);
  const col = () => L.buildings[Math.floor(br() * L.buildings.length)];
  const lay = br();
  const lots = lay < 0.3 ? [[cx, cz, 18, 18]] : lay < 0.6 ? [[cx, cz - 5, 18, 8], [cx, cz + 5, 18, 8]]
    : [[cx - 5, cz - 5, 8, 8], [cx + 5, cz - 5, 8, 8], [cx - 5, cz + 5, 8, 8], [cx + 5, cz + 5, 8, 8]];
  for (const [x, z, bw, bd] of lots) {
    if (lots.length === 4 && br() < 0.15) { bench(w, M, x, z); w.cheese(x - 2, z + 2); w.cheese(x + 2, z - 2); continue; }
    const top = building(w, M, x, z, bw, bd, H(), col());
    if (br() < 0.5) w.box(x + (br() - 0.5) * (bw - 3), top, z + (br() - 0.5) * (bd - 3), 1.6, 1, 1.4, M.metal);
  }
  // decoy crate stacks (with golden cheese on top!)
  if (br() < 0.65) {
    const side = br() < 0.5 ? -1 : 1; const n = 1 + Math.floor(br() * 3);
    const x = cx + (br() - 0.5) * 14, z = cz + side * 10;
    const top = crateStack(w, M, x, z, n);
    w.cheese(x, z, { y: top, gold: n >= 2 });
  }
  if (br() < 0.5) { const x = cx + (br() - 0.5) * 16, z = cz + (br() < 0.5 ? -10.2 : 10.2); w.mesh(new THREE.CylinderGeometry(0.35, 0.3, 0.9, 12), M.bin, x, CURB + 0.45, z); w.col(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 0, CURB + 0.9); }
}

function parkBlock(w, M, cx, cz, br) {
  w.box(cx, 0, cz, B, CURB, B, M.grass, { cast: false });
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
  const top = building(w, M, cx, cz - 5, 18, 8, n + 0.5, L.buildings[0]);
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
  building(w, M, cx, cz - 7.5, 18, 3, H, c1);
  building(w, M, cx - 7.5, cz, 3, 12, H, c2);
  building(w, M, cx + 7.5, cz, 3, 12, H, c2);
  // south wall with a tiny rat hole
  const gx = cx + (Math.random() - 0.5) * 10, gap = 1.1;
  const lw = gx - gap / 2 - (cx - 9), rw = cx + 9 - (gx + gap / 2);
  building(w, M, cx - 9 + lw / 2, cz + 7.5, lw, 3, H, c1);
  building(w, M, gx + gap / 2 + rw / 2, cz + 7.5, rw, 3, H, c1);
  building(w, M, gx, cz + 7.5, gap, 3, H - 1.3, c1, CURB + 1.3);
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
function landmark(w, L, M, cx, cz) {
  w.box(cx, 0, cz, B, CURB, B, M.walk, { cast: false });
  if (L.landmark === 'tower' || L.landmark === 'redtower') {
    const red = L.landmark === 'redtower';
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
  } else if (L.landmark === 'opera') {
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
  } else if (L.landmark === 'clock') {
    // a big station building with a clock tower and green dome
    const tx = cx, tz = cz - 4;
    building(w, M, tx, tz, 16, 6, 7, '#d9a441');
    building(w, M, tx - 6, tz + 0.5, 3, 3, 14, '#d9a441');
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
  } else if (L.landmark === 'pagoda') {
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
  } else if (L.landmark === 'fountain') {
    w.mesh(new THREE.CylinderGeometry(5, 5.2, 0.8, 32), M.stone, cx, CURB + 0.4, cz);
    w.mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.1, 32), M.water, cx, CURB + 0.78, cz, { cast: false });
    w.col(cx - 4.5, cx + 4.5, cz - 4.5, cz + 4.5, 0, CURB + 0.85);
    w.box(cx, CURB + 0.8, cz, 1.6, 2, 1.6, M.stone);
    const big = w.mesh(new THREE.CylinderGeometry(1.7, 1.7, 1.1, 3), sharedAssets().cheeseMat, cx, CURB + 3.35, cz, { rz: 0.15 });
    big.userData.noMerge = true;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; w.mesh(new THREE.CylinderGeometry(0.1, 0.15, 1.5, 6), M.water, cx + Math.cos(a) * 3, CURB + 1.5, cz + Math.sin(a) * 3, { cast: false }); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; w.cheese(cx + Math.cos(a) * 7, cz + Math.sin(a) * 7); }
    w.cheese(cx, cz, { y: CURB + 3.9, gold: true });
  } else if (L.landmark === 'colosseum') {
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
  } else if (L.landmark === 'canal') {
    w.box(cx, CURB + 0.01, cz, B, 0.04, 6, M.water, { collide: false, cast: false });
    w.box(cx - 5, CURB, cz, 1.6, 0.6, 7, M.stone); // little bridge
    w.box(cx + 3, CURB + 0.05, cz, 4.5, 0.4, 0.9, std('#111111'));
    const tx = cx + 7, tz = cz + 7;
    building(w, M, tx, tz, 3.2, 3.2, 20, '#b5523b');
    w.mesh(new THREE.ConeGeometry(2.4, 4, 4), std('#4a7c59'), tx, CURB + 22, tz, { ry: PI / 4 });
    for (let i = 0; i < 10; i++) w.cheese(cx - 9 + i * 2, cz + (i % 2 ? 1.5 : -1.5), { gold: i === 5 });
  }
}

// ---------- full city ----------
export function buildCity(L, idx, hasKey = true) {
  const w = new World(); w.sky = L.sky; w.fog = L.fog; w.half = HALF - 0.8;
  const R = mulberry32(9001 + idx * 131);
  const M = {
    asphalt: std(L.ground), walk: std(L.walk), grass: std('#6ab04c'), line: std('#ffd166', { roughness: 0.5 }),
    hedge: std('#2d6a4f', { roughness: 1 }), trunk: std('#7f5539'), leaf: std('#40916c'), crate: std('#c08a52'), crateDark: std('#9a6b3a'),
    metal: std('#5a6068', { metalness: 0.4, roughness: 0.5 }), lamp: std('#fff3b0', { emissive: '#ffe066', emissiveIntensity: 0.8 }),
    dumpster: std('#2a9d8f'), bag: std('#222222', { roughness: 0.4 }), roof: std(L.roof), stone: std('#d6ccc2'),
    water: std('#4cc9f0', { roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 }), wood: std('#8b5a2b'),
    tire: std('#222222'), glass: std('#a9d6e5', { roughness: 0.1, metalness: 0.3 }), dark: std('#1b1b1b'), bin: std('#3d5a80'), car: {},
  };

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(T + 500, T + 500), M.asphalt);
  ground.rotation.x = -PI / 2; ground.receiveShadow = true; ground.userData.noMerge = true; w.static.add(ground);
  for (let k = 0; k <= N; k++) {
    const c = streetC(k);
    for (let t = -HALF + 2; t < HALF - 2; t += 4) {
      w.box(t, 0.005, c, 2, 0.02, 0.22, M.line, { collide: false, cast: false });
      w.box(c, 0.005, t, 0.22, 0.02, 2, M.line, { collide: false, cast: false });
    }
  }
  // skyline beyond the edge of the map
  const skyMats = L.buildings.map((c) => std(c));
  for (let side = 0; side < 4; side++) for (let t = -HALF - 30; t < HALF + 30; t += 9) {
    const d = HALF + 8 + R() * 25, h = 12 + R() * 30, wd = 7 + R() * 5;
    const [x, z] = [[t, -d], [t, d], [-d, t], [d, t]][side];
    w.box(x, 0, z, wd, h, wd, skyMats[Math.floor(R() * skyMats.length)], { collide: false, cast: false });
  }
  // invisible walls at the edge
  w.col(-HALF - 5, -HALF, -HALF - 5, HALF + 5, 0, 999); w.col(HALF, HALF + 5, -HALF - 5, HALF + 5, 0, 999);
  w.col(-HALF - 5, HALF + 5, -HALF - 5, -HALF, 0, 999); w.col(-HALF - 5, HALF + 5, HALF, HALF + 5, 0, 999);

  // pick the key block (never next to where you start)
  const cands = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (!(i >= 1 && i <= 2 && j >= 1 && j <= 2)) cands.push([i, j]);
  const [ki, kj] = cands[Math.floor(Math.random() * cands.length)];

  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const cx = blockC(i), cz = blockC(j), br = mulberry32(idx * 1000 + i * 31 + j * 7 + 1);
    const isPark = R() < 0.2;
    if (i === 2 && j === 2) landmark(w, L, M, cx, cz);
    else if (hasKey && i === ki && j === kj) ({ roof: keyRoof, maze: keyMaze, hole: keyHole })[L.strategy](w, L, M, cx, cz, br);
    else if (isPark) parkBlock(w, M, cx, cz, br);
    else buildingBlock(w, L, M, cx, cz, br);
    lamp(w, M, cx - 10.4, cz - 10.4); lamp(w, M, cx + 10.4, cz + 10.4);
  }

  const spawn = new THREE.Vector3(streetC(2), 0, streetC(2));
  // parked cars
  for (let k = 0; k <= N; k++) for (const alongX of [true, false]) {
    const n = 1 + Math.floor(R() * 2);
    for (let i = 0; i < n; i++) {
      const t = -HALF + 6 + R() * (T - 12), off = (R() < 0.5 ? -1 : 1) * 2.6;
      const x = alongX ? t : streetC(k) + off, z = alongX ? streetC(k) + off : t;
      if (Math.hypot(x - spawn.x, z - spawn.z) < 8 || w.solid(x, z, 1.5) || Math.abs(((t + HALF - S / 2) % (B + S) + (B + S)) % (B + S)) < 6 || Math.abs(((t + HALF - S / 2) % (B + S) + (B + S)) % (B + S)) > B + S - 6) continue;
      car(w, M, x, z, alongX, CAR_COLORS[Math.floor(R() * CAR_COLORS.length)]);
      if (R() < 0.5) w.cheese(x, z, { y: 1.5, gold: R() < 0.4 });
    }
  }
  // cheese everywhere along the streets
  const cr = Math.random;
  for (let k = 0; k <= N; k++) for (let t = -HALF + 3; t < HALF - 3; t += 5.5) {
    for (const alongX of [true, false]) {
      if (cr() > 0.55) continue;
      const a = t + (cr() - 0.5) * 2, b = streetC(k) + (cr() - 0.5) * 5;
      const x = alongX ? a : b, z = alongX ? b : a;
      if (!w.solid(x, z, 0.7)) w.cheese(x, z);
    }
  }
  w.spawn.copy(spawn); w.spawnYaw = 0;
  // street intersections the chef walks between
  w.nodes = [];
  for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) w.nodes.push({ a, b, x: streetC(a), z: streetC(b) });
  w.nodeAt = (a, b) => w.nodes.find((n) => n.a === a && n.b === b);
  const far = w.nodes.filter((n) => Math.hypot(n.x - spawn.x, n.z - spawn.z) > 50);
  w.chefSpawn = far[Math.floor(Math.random() * far.length)];
  w.finalize();
  return w;
}

// ---------- the cheese moon ----------
export function buildMoon() {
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
  // so much cheese
  let placed = 0;
  while (placed < 260) {
    const a = R() * PI * 2, d = 4 + Math.sqrt(R()) * 98, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (w.solid(x, z, 0.6)) continue; w.cheese(x, z, { gold: R() < 0.12 }); placed++;
  }
  w.spawn.set(0, 0, 0); w.spawnYaw = PI;
  w.finalize();
  return w;
}
