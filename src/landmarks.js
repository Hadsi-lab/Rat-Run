// Famous places. Each one fits in a city block centred on (cx, cz) and always leaves some cheese to find.
import * as THREE from 'three';
import { mat, texMat, gableGeo, makeTree } from './cities.js';
import { CURB, building } from './world.js';

const PI = Math.PI, Y = 0.15; // = CURB (the kerb height); a plain number so this file can load before world.js finishes
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// helpers
const cyl = (w, m, x, y, z, r0, r1, h, seg = 16, o = {}) => w.mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y + h / 2, z, o);
const dome = (w, m, x, y, z, r, sy = 1, o = {}) => { const d = w.mesh(new THREE.SphereGeometry(r, 20, 12, 0, PI * 2, 0, PI / 2), m, x, y, z, o); d.scale.y = sy; return d; };
const solidCyl = (w, x, z, r, top, bottom = 0) => w.col(x - r * 0.8, x + r * 0.8, z - r * 0.8, z + r * 0.8, bottom, top);
function steps(w, m, x, z, wd, dp, n, stepH, shrink, y0 = Y) { // stepped base you can climb
  let y = y0;
  for (let i = 0; i < n; i++) { w.box(x, y, z, wd - i * shrink, stepH, dp - i * shrink, m); y += stepH; }
  return y;
}
function ring(w, n, f) { for (let i = 0; i < n; i++) f((i / n) * PI * 2, i); }
const clockFace = () => texMat('clockface', 64, 64, (g) => { g.fillStyle = '#f2ead2'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.strokeStyle = '#2b2b2b'; g.lineWidth = 3; g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; g.fillRect(32 + Math.cos(a) * 24 - 1, 32 + Math.sin(a) * 24 - 1, 3, 3); } g.lineWidth = 3; g.beginPath(); g.moveTo(32, 32); g.lineTo(32, 12); g.moveTo(32, 32); g.lineTo(46, 36); g.stroke(); }, { emissive: '#3a3320', emissiveIntensity: 0.3 });
const billboard = (key, bg, text, fg = '#fff') => texMat('bb' + key, 256, 128, (g) => { const gr = g.createLinearGradient(0, 0, 256, 128); gr.addColorStop(0, bg); gr.addColorStop(1, '#111'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); g.fillStyle = fg; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 66, 240); }, { emissive: '#ffffff', emissiveIntensity: 0.55 });
function cheeseRing(w, cx, cz, r, n, y, gold = 0) { ring(w, n, (a, i) => w.cheese(cx + Math.cos(a) * r, cz + Math.sin(a) * r, { y, gold: i < gold })); }

export const LANDMARKS = {
  // ---------------- Australia ----------------
  opera(w, L, cx, cz) {
    // podium with wide steps, then the famous white sails in two rows
    const sand = mat('#c9a87a', { roughness: 0.9 });
    w.box(cx, Y, cz - 1, 20, 1.0, 13, sand);
    for (let i = 0; i < 3; i++) w.box(cx, Y, cz + 5.5 + i * 0.6, 8, 0.33 * (3 - i), 0.6, sand); // steps up the podium
    const tile = texMat('operatile', 64, 64, (g) => { g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(120,120,110,0.25)'; for (let i = 0; i < 64; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } }, { side: THREE.DoubleSide, roughness: 0.35 });
    // a sail is a slice of a sphere: wide at the bottom, curving up to a point
    const sail = (x, z, r, facePlusX, tilt = 0.25) => {
      const phi0 = facePlusX ? PI - 0.6 : -0.6;
      const s = w.mesh(new THREE.SphereGeometry(r * 1.3, 24, 12, phi0, 1.2, 0, PI / 2), tile, cx + x * 1.15, Y + 1.0, cz + z);
      s.rotation.z = facePlusX ? tilt : -tilt; s.scale.set(1, 1.3, 1);
    };
    for (const [z, size] of [[-3.6, 1], [1.4, 0.82]]) {
      sail(-6.5 * size, z, 6.2 * size, true); sail(-3 * size, z, 5.2 * size, true); sail(0.2 * size, z, 4.2 * size, true);
      sail(-2.2 * size, z, 4.6 * size, false); sail(1.6 * size, z, 3.4 * size, false); sail(4 * size, z, 2.4 * size, false);
    }
    // smaller restaurant sails off to the side
    sail(7, 3.5, 2.4, true); sail(7.5, 3.5, 1.8, false);
    w.col(cx - 8, cx + 7, cz - 7, cz + 4.6, 0, Y + 8);
    for (let i = 0; i < 9; i++) w.cheese(cx - 8 + i * 2, cz + 4.6, { y: Y + 1.0, gold: i === 4 });
    for (let i = 0; i < 6; i++) w.cheese(cx - 9 + i * 3.5, cz - 9);
  },
  circularquay(w, L, cx, cz, { M }) {
    // The Rocks: old sandstone buildings and Customs House, with a plaza opening onto the water
    for (const [x, z, bw, bd, h] of [[-6, -6, 8, 8, 9], [6, -6, 8, 8, 7]]) building(w, M, cx + x, cz + z, bw, bd, h, '#c9a87a', Y, { flat: true });
    w.box(cx, Y, cz - 8.5, 6, 6, 3, mat('#d9c39a'));
    w.mesh(new THREE.CircleGeometry(1, 24), mat('#f2ead2', { emissive: '#3a3320', emissiveIntensity: 0.3 }), cx, Y + 5, cz - 6.98, { cast: false });
    cyl(w, mat('#9c968c'), cx, Y, cz + 3, 2.4, 2.6, 0.7, 24); cyl(w, mat('#2b6f8f', { roughness: 0.05 }), cx, Y + 0.7, cz + 3, 2.1, 2.1, 0.06, 24);
    w.col(cx - 2, cx + 2, cz + 1, cz + 5, 0, Y + 0.75);
    for (let i = 0; i < 4; i++) makeTree(w, cx - 8 + i * 5.3, cz + 8.5, 0.8, 'normal');
    cheeseRing(w, cx, cz + 3, 1.2, 6, Y + 0.75, 1);
    for (let i = 0; i < 6; i++) w.cheese(cx - 7.5 + i * 3, cz + 6);
  },
  sydneytower(w, L, cx, cz, { M }) {
    building(w, M, cx, cz, 12, 12, 8, '#c9d6df');
    const st = mat('#b8bec4', { metalness: 0.5, roughness: 0.4 }), gold = mat('#d9a441', { metalness: 0.8, roughness: 0.3 });
    cyl(w, st, cx, Y + 8, cz, 0.7, 0.9, 34, 12);
    cyl(w, gold, cx, Y + 36, cz, 3, 2.4, 4, 24); cyl(w, st, cx, Y + 40, cz, 2.6, 3, 1.2, 24);
    cyl(w, st, cx, Y + 41, cz, 0.15, 0.3, 8, 8);
    for (let i = 0; i < 8; i++) w.cheese(cx - 9 + i * 2.5, cz + 9.5);
    w.cheese(cx, cz, { y: Y + 8, gold: true });
  },
  // ---------------- Melbourne ----------------
  eureka(w, L, cx, cz, { M }) {
    building(w, M, cx, cz, 7, 7, 52, '#3a4654');
    const gold = mat('#e2b33c', { metalness: 0.9, roughness: 0.25, emissive: '#5a4000', emissiveIntensity: 0.3 });
    w.box(cx, Y + 44, cz + 3.52, 7.02, 8, 0.05, gold, { collide: false }); w.box(cx + 3.52, Y + 44, cz, 0.05, 8, 7.02, gold, { collide: false });
    w.box(cx - 3.55, Y + 8, cz, 0.08, 36, 1.2, mat('#c1121f'), { collide: false });
    for (let i = 0; i < 4; i++) w.box(cx - 8 + i * 5, Y, cz + 8, 1.4, 0.5, 1.4, mat('#9c968c'));
    for (let i = 0; i < 8; i++) w.cheese(cx - 9 + i * 2.6, cz - 8.5);
  },
  // ---------------- Tokyo ----------------
  shibuya(w, L, cx, cz, { M }) {
    // crossing plaza with giant video screens and the Hachiko dog statue
    building(w, M, cx - 6, cz - 6, 8, 8, 18, '#b8c0c8', Y, { flat: true });
    building(w, M, cx + 6, cz - 6, 8, 8, 14, '#d9d2c5', Y, { flat: true });
    w.mesh(new THREE.PlaneGeometry(7, 5), billboard('shibuya1', '#ff2e88', 'ラットラン'), cx - 6, Y + 13, cz - 1.95);
    w.mesh(new THREE.PlaneGeometry(7, 4), billboard('shibuya2', '#2ec4ff', 'CHEESE!'), cx + 6, Y + 10, cz - 1.95);
    w.mesh(new THREE.PlaneGeometry(5, 3), billboard('shibuya3', '#ffd23f', 'チーズ', '#111'), cx - 2.05, Y + 9, cz - 6, { ry: PI / 2 });
    const z = mat('#f2f2ee');
    for (let i = -4; i <= 4; i++) { const d = w.box(cx + i * 1.4, Y + 0.005, cz + 4, 0.6, 0.02, 9, z, { collide: false, cast: false }); d.rotation.y = PI / 4; }
    const bronze = mat('#6b5a3a', { metalness: 0.6, roughness: 0.5 });
    w.box(cx + 6, Y, cz + 6, 1.6, 1.0, 2.4, mat('#9c968c'));
    const dog = new THREE.Group(); dog.position.set(cx + 6, Y + 1.0, cz + 6); w.static.add(dog);
    const add = (geo, x, y, z2, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, bronze); m.position.set(x, y, z2); m.scale.set(sx, sy, sz); dog.add(m); };
    add(new THREE.SphereGeometry(0.5, 12, 10), 0, 0.6, 0, 0.6, 0.6, 1.2); add(new THREE.SphereGeometry(0.32, 12, 10), 0, 1.1, 0.6); add(new THREE.ConeGeometry(0.1, 0.25, 6), -0.15, 1.4, 0.55); add(new THREE.ConeGeometry(0.1, 0.25, 6), 0.15, 1.4, 0.55);
    for (const a of [-0.2, 0.2]) for (const b of [-0.45, 0.45]) add(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 6), a, 0.2, b);
    w.cheese(cx + 6, cz + 6, { y: Y + 1.0, gold: true });
    for (let i = 0; i < 10; i++) w.cheese(cx - 8 + i * 1.8, cz + 2 + (i % 2) * 4);
  },
  // ---------------- Kyoto ----------------
  goldenpavilion(w, L, cx, cz) {
    w.box(cx, Y + 0.01, cz, 20, 0.05, 20, mat('#2b6f8f', { roughness: 0.05 }), { collide: false, cast: false });
    w.box(cx, Y, cz - 2, 9, 0.5, 8, mat('#6f6a5e'));
    const gold = mat('#e6b422', { metalness: 0.9, roughness: 0.25, emissive: '#4a3500', emissiveIntensity: 0.25 }), roof = mat('#3a2a1e');
    let y = Y + 0.5;
    for (const [s, h, m] of [[7, 2.6, mat('#ddd3bd')], [6, 2.4, gold], [4.5, 2.2, gold]]) {
      w.box(cx, y, cz - 2, s, h, s * 0.8, m, { collide: false }); y += h;
      w.box(cx, y, cz - 2, s + 1.6, 0.25, s * 0.8 + 1.6, roof, { collide: false }); y += 0.25;
    }
    w.mesh(new THREE.ConeGeometry(3.6, 1.6, 4), roof, cx, y + 0.8, cz - 2, { ry: PI / 4 });
    w.mesh(new THREE.ConeGeometry(0.3, 0.8, 8), gold, cx, y + 2, cz - 2);
    w.col(cx - 3.5, cx + 3.5, cz - 4.8, cz + 0.8, 0, y);
    for (const [x, z] of [[-7, 6], [6, 7], [-7, -7], [7, -6]]) makeTree(w, cx + x, cz + z, 0.9, 'pine');
    for (let i = 0; i < 6; i++) { w.box(cx - 5 + i * 2, Y, cz + 5, 1.2, 0.3, 1.2, mat('#8f8a82')); w.cheese(cx - 5 + i * 2, cz + 5, { y: Y + 0.3, gold: i === 3 }); } // stepping stones
  },
  // ---------------- Beijing ----------------
  forbiddencity(w, L, cx, cz) {
    const red = mat('#9e1b1b', { roughness: 0.8 }), yellow = mat('#e1a92a', { roughness: 0.6 }), marble = mat('#ece8df');
    // red outer walls with a gate gap in the middle of each side
    for (const s of [-1, 1]) { w.box(cx - 6, Y, cz + s * 10, 8, 3, 0.8, red); w.box(cx + 6, Y, cz + s * 10, 8, 3, 0.8, red); }
    for (const s of [-1, 1]) w.box(cx + s * 10, Y, cz, 0.8, 3, 20, red);
    // the Hall of Supreme Harmony on a three-step marble terrace
    const top = steps(w, marble, cx, cz - 1, 14, 10, 3, 0.6, 1.6);
    w.box(cx, top, cz - 1, 8, 3.2, 4.4, red);
    for (let i = -3; i <= 3; i++) cyl(w, mat('#7a1010'), cx + i * 1.2, top, cz + 1.3, 0.18, 0.18, 3.2, 8);
    w.box(cx, top + 3.2, cz - 1, 11, 0.3, 7, yellow, { collide: false });
    w.mesh(gableGeo(9, 6, 2.2), yellow, cx, top + 3.5, cz - 1, { ry: PI / 2 });
    w.box(cx, top + 5.6, cz - 1, 9.5, 0.2, 0.3, yellow, { collide: false });
    w.col(cx - 4, cx + 4, cz - 3.2, cz + 1.2, top, top + 4);
    for (let i = 0; i < 5; i++) w.cheese(cx - 4 + i * 2, cz + 2.2, { y: top, gold: i === 2 });
    for (let i = 0; i < 8; i++) w.cheese(cx - 8 + i * 2.3, cz + 7.5);
    for (const s of [-1, 1]) { const lion = w.mesh(new THREE.SphereGeometry(0.6, 10, 8), mat('#6b5a3a', { metalness: 0.5 }), cx + s * 3, Y + 1.2, cz + 8); w.box(cx + s * 3, Y, cz + 8, 1, 0.6, 1, marble); lion.scale.set(1, 1.2, 1.3); }
  },
  templeofheaven(w, L, cx, cz) {
    const marble = mat('#ece8df'), blue = mat('#1f4e8c', { roughness: 0.5 }), red = mat('#9e1b1b'), gold = mat('#e1a92a', { metalness: 0.7 });
    let y = Y;
    for (const r of [9, 7.5, 6]) { cyl(w, marble, cx, y, cz, r, r, 0.6, 32); w.col(cx - r * 0.7, cx + r * 0.7, cz - r * 0.7, cz + r * 0.7, 0, y + 0.6); y += 0.6; }
    cyl(w, red, cx, y, cz, 3.6, 3.6, 2.6, 24); y += 2.6;
    for (const [r, h] of [[5, 1.2], [4, 1.2], [3, 1.6]]) { w.mesh(new THREE.ConeGeometry(r, h, 24), blue, cx, y + h / 2, cz); y += h * 0.55; cyl(w, red, cx, y, cz, r * 0.62, r * 0.62, 1.2, 20); y += 1.2; }
    w.mesh(new THREE.ConeGeometry(1.8, 1.8, 24), blue, cx, y + 0.9, cz); w.mesh(new THREE.SphereGeometry(0.4, 12, 10), gold, cx, y + 2.0, cz);
    w.col(cx - 3, cx + 3, cz - 3, cz + 3, 0, y);
    cheeseRing(w, cx, cz, 6.8, 10, Y + 1.2, 1);
  },
  // ---------------- Shanghai ----------------
  pearltower(w, L, cx, cz) {
    const pink = mat('#d6336c', { metalness: 0.6, roughness: 0.25, emissive: '#3a0a1a', emissiveIntensity: 0.3 }), grey = mat('#c8ccd1', { metalness: 0.4 });
    for (const a of [0, 2.09, 4.19]) { const leg = cyl(w, grey, cx + Math.cos(a) * 3, Y, cz + Math.sin(a) * 3, 0.8, 0.9, 12, 12); leg.rotation.z = 0; solidCyl(w, cx + Math.cos(a) * 3, cz + Math.sin(a) * 3, 0.9, Y + 12); }
    cyl(w, grey, cx, Y, cz, 0.9, 0.9, 40, 12);
    w.mesh(new THREE.SphereGeometry(5, 24, 18), pink, cx, Y + 14, cz);
    w.mesh(new THREE.SphereGeometry(3.2, 20, 14), pink, cx, Y + 32, cz);
    w.mesh(new THREE.SphereGeometry(1.4, 16, 12), pink, cx, Y + 42, cz);
    cyl(w, grey, cx, Y + 43, cz, 0.2, 0.5, 10, 8);
    for (const a of [0.5, 2.6, 4.7]) w.mesh(new THREE.SphereGeometry(1.2, 14, 10), pink, cx + Math.cos(a) * 5.5, Y + 1.2, cz + Math.sin(a) * 5.5);
    cheeseRing(w, cx, cz, 8.5, 10, Y, 1);
  },
  shanghaitower(w, L, cx, cz) {
    const glass = mat('#8fb3c9', { metalness: 0.7, roughness: 0.15 });
    for (let i = 0; i < 16; i++) { const s = 9 - i * 0.45; const b = w.mesh(new THREE.CylinderGeometry(s * 0.6, s * 0.62, 4, 3), glass, cx, Y + 2 + i * 4, cz, { ry: i * 0.12 }); b.userData.block = true; }
    w.col(cx - 4.5, cx + 4.5, cz - 4.5, cz + 4.5, 0, Y + 64);
    for (let i = 0; i < 10; i++) w.cheese(cx - 9 + i * 2, cz + (i % 2 ? 8 : -8));
  },
  bund(w, L, cx, cz, { M }) {
    // old stone buildings facing the Huangpu river and its promenade
    for (let i = 0; i < 3; i++) building(w, M, cx - 6 + i * 6, cz - 6, 5.4, 8, 10 + (i % 2) * 3, ['#d8d2c4', '#c9b89a', '#e6e1d6'][i], Y, { flat: true });
    cyl(w, mat('#4a7c59'), cx, Y + 12, cz - 6, 1.2, 1.8, 2.5, 16);
    w.box(cx, Y + 0.01, cz + 6, 22, 0.05, 6, mat('#7a6b50', { roughness: 0.1 }), { collide: false, cast: false });
    for (let x = -10; x <= 10; x += 2) cyl(w, mat('#2b2b2b'), cx + x, Y, cz + 2.8, 0.06, 0.06, 1.1, 6);
    w.box(cx, Y + 1.1, cz + 2.8, 22, 0.08, 0.08, mat('#2b2b2b'), { collide: false });
    for (let i = 0; i < 8; i++) w.cheese(cx - 9 + i * 2.5, cz + 1);
  },
  // ---------------- India ----------------
  tajmahal(w, L, cx, cz) {
    const marble = mat('#f7f4ee', { roughness: 0.35 }), inlay = texMat('tajinlay', 64, 64, (g) => { g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(160,140,110,0.5)'; g.lineWidth = 2; g.strokeRect(6, 6, 52, 52); g.beginPath(); g.moveTo(16, 58); g.lineTo(16, 24); g.quadraticCurveTo(32, 6, 48, 24); g.lineTo(48, 58); g.stroke(); }, { roughness: 0.35 });
    // long reflecting pool with gardens on both sides
    w.box(cx, Y + 0.01, cz + 5.5, 2, 0.05, 9, mat('#3a7fa8', { roughness: 0.05 }), { collide: false, cast: false });
    for (const s of [-1, 1]) { w.box(cx + s * 4.5, Y, cz + 5.5, 6, 0.05, 9, mat('#4f8a3a'), { collide: false, cast: false }); for (let i = 0; i < 4; i++) makeTree(w, cx + s * 6.2, cz + 2 + i * 2.4, 0.5, 'pine'); }
    // the raised platform, then the main tomb with arches, the big onion dome and four minarets
    w.box(cx, Y, cz - 4, 13, 1.0, 9, marble);
    for (let i = 0; i < 3; i++) w.box(cx, Y, cz + 0.8 + i * 0.4, 3, 0.33 * (3 - i), 0.4, marble);
    const top = Y + 1.0;
    w.box(cx, top, cz - 4, 7, 5, 6, inlay);
    for (const [dx, dz] of [[0, 3.02], [3.52, 0], [-3.52, 0]]) { const a = w.box(cx + dx, top + 0.4, cz - 4 + dz, dz ? 2.2 : 0.05, 3.2, dz ? 0.05 : 2.2, mat('#2b2620'), { collide: false, cast: false }); }
    cyl(w, marble, cx, top + 5, cz - 4, 2.4, 2.4, 1.2, 24);
    const d = w.mesh(new THREE.SphereGeometry(2.9, 28, 20), marble, cx, top + 7.6, cz - 4); d.scale.set(1, 1.15, 1);
    w.mesh(new THREE.ConeGeometry(0.9, 2.2, 20), marble, cx, top + 11.2, cz - 4);
    cyl(w, mat('#d4a64a', { metalness: 0.8 }), cx, top + 12.2, cz - 4, 0.06, 0.1, 1.4, 6);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { // little domed kiosks
      cyl(w, marble, cx + sx * 2.6, top + 5, cz - 4 + sz * 2, 0.6, 0.6, 1, 10); dome(w, marble, cx + sx * 2.6, top + 6, cz - 4 + sz * 2, 0.7, 1.2);
      // minarets on the corners of the platform
      const mx = cx + sx * 6, mz = cz - 4 + sz * 4;
      cyl(w, marble, mx, top, mz, 0.45, 0.6, 9, 12); for (const h of [3, 6, 9]) cyl(w, marble, mx, top + h - 0.15, mz, 0.75, 0.75, 0.25, 12);
      dome(w, marble, mx, top + 9.3, mz, 0.55, 1.3); solidCyl(w, mx, mz, 0.6, top + 9);
    }
    w.col(cx - 3.5, cx + 3.5, cz - 7, cz - 1, top, top + 10);
    for (let i = 0; i < 6; i++) w.cheese(cx - 5 + i * 2, cz - 0.3, { y: top, gold: i === 2 || i === 3 });
    for (let i = 0; i < 5; i++) w.cheese(cx, cz + 1.8 + i * 1.8, { y: Y });
  },
  indiagate(w, L, cx, cz) {
    const st = mat('#c98f62', { roughness: 0.8 });
    w.box(cx - 3.5, Y, cz, 3, 13, 3, st); w.box(cx + 3.5, Y, cz, 3, 13, 3, st);
    w.box(cx, Y + 9, cz, 10, 4, 3, st); w.box(cx, Y + 13, cz, 8, 1.4, 2.6, st);
    dome(w, st, cx, Y + 14.4, cz, 1.4, 0.6);
    w.box(cx, Y + 0.01, cz + 6, 3, 0.05, 6, mat('#3a7fa8', { roughness: 0.05 }), { collide: false, cast: false });
    for (let i = 0; i < 6; i++) w.cheese(cx, cz - 6 + i * 0.01 + (i - 3) * 1.6, { gold: i === 3 });
    for (let i = 0; i < 8; i++) w.cheese(cx - 9 + i * 2.6, cz + 9.2);
  },
  redfort(w, L, cx, cz, ctx) { fortWalls(w, cx, cz, '#a8432e', 'redfort'); },
  agrafort(w, L, cx, cz, ctx) { fortWalls(w, cx, cz, '#b5523b', 'agrafort'); },
  lotus(w, L, cx, cz) {
    const white = mat('#f7f4ee', { roughness: 0.35, side: THREE.DoubleSide });
    w.box(cx, Y, cz, 18, 0.8, 18, mat('#e8e2d6'));
    for (const [r, h, n, tilt] of [[6, 4, 9, 0.6], [4.6, 5.5, 9, 0.35], [3, 6.5, 9, 0.15]]) ring(w, n, (a, i) => {
      const p = w.mesh(new THREE.SphereGeometry(1, 14, 10, 0, PI, 0, PI), white, cx + Math.cos(a + r) * r * 0.55, Y + 0.8 + h * 0.45, cz + Math.sin(a + r) * r * 0.55);
      p.scale.set(1.3, h * 0.55, 0.5); p.rotation.set(0, -(a + r) + PI / 2, 0); p.rotateX(-tilt);
    });
    w.col(cx - 4.5, cx + 4.5, cz - 4.5, cz + 4.5, 0, Y + 6);
    for (const [x, z] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) w.box(cx + x, Y + 0.8, cz + z, 3, 0.1, 3, mat('#3a7fa8', { roughness: 0.05 }), { collide: false });
    cheeseRing(w, cx, cz, 7.5, 12, Y + 0.8, 2);
  },
  // ---------------- Egypt ----------------
  pyramids(w, L, cx, cz) {
    // the Great Pyramid, in steps you can climb all the way up
    const lime = texMat('pyrstone', 64, 64, (g) => { g.fillStyle = '#d9b77d'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(90,60,20,0.25)'; for (let y = 0; y < 64; y += 8) { g.fillRect(0, y, 64, 1.5); for (let x = (y / 8) % 2 * 8; x < 64; x += 16) g.fillRect(x, y, 1.5, 8); } }, { roughness: 1 }, [4, 1]);
    let y = Y;
    for (let i = 0; i < 13; i++) { const s = 20 - i * 1.5; w.box(cx, y, cz, s, 1.0, s, lime); y += 1.0; }
    w.mesh(new THREE.ConeGeometry(1.2, 1.2, 4), mat('#e8c98c'), cx, y + 0.6, cz, { ry: PI / 4 });
    w.cheese(cx, cz, { y, gold: true });
    for (let i = 0; i < 12; i += 3) for (const s of [-1, 1]) w.cheese(cx + s * (9.5 - i * 0.75 - 0.4), cz, { y: Y + i, gold: i === 9 });
  },
  sphinx(w, L, cx, cz) {
    const st = mat('#cfa86c', { roughness: 1 }), stripe = texMat('nemes', 32, 32, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#cfa86c' : '#3f6b8a'; g.fillRect(0, i * 4, 32, 4); } });
    w.box(cx, Y, cz - 1, 6, 4, 14, st); // body
    for (const s of [-1, 1]) w.box(cx + s * 1.8, Y, cz + 7.5, 1.6, 1.2, 5, st); // paws
    w.box(cx, Y + 3, cz + 4.5, 4, 6, 3.6, st); // chest & neck
    const head = w.mesh(new THREE.BoxGeometry(3.2, 3.4, 3), st, cx, Y + 9.6, cz + 5); head.userData.block = true;
    w.mesh(new THREE.CylinderGeometry(1.4, 2.6, 3.6, 4), stripe, cx, Y + 9.8, cz + 4.4, { ry: PI / 4 });
    for (const s of [-1, 1]) w.mesh(new THREE.SphereGeometry(0.25, 8, 6), mat('#2b1d14'), cx + s * 0.7, Y + 10.3, cz + 6.5);
    w.mesh(new THREE.CylinderGeometry(0.4, 0.2, 2, 6), mat('#3f6b8a'), cx, Y + 7.4, cz + 6.2);
    w.col(cx - 2, cx + 2, cz + 3.5, cz + 6.5, Y + 9, Y + 11.5);
    for (let i = 0; i < 6; i++) w.cheese(cx - 1.8 + (i % 2) * 3.6, cz + 6 + Math.floor(i / 2) * 1.4, { y: Y + 1.2 });
    w.cheese(cx, cz - 2, { y: Y + 4, gold: true });
    for (const [x, z] of [[-8, -8], [8, -6], [-8, 6]]) makeTree(w, cx + x, cz + z, 1, 'palm');
  },
  mosque(w, L, cx, cz) {
    const st = mat('#e6d6b4'), domeM = mat('#bfae8a', { roughness: 0.6 }), green = mat('#3f7a5a');
    w.box(cx, Y, cz - 2, 12, 6, 10, st);
    cyl(w, st, cx, Y + 6, cz - 2, 3.4, 3.6, 1.6, 20);
    const d = dome(w, domeM, cx, Y + 7.6, cz - 2, 3.4, 1.3);
    for (const s of [-1, 1]) {
      const mx = cx + s * 7.5, mz = cz - 6;
      cyl(w, st, mx, Y, mz, 0.7, 0.9, 16, 12); for (const h of [6, 11, 15]) cyl(w, mat('#c9b48c'), mx, Y + h, mz, 1.2, 1.2, 0.35, 12);
      w.mesh(new THREE.ConeGeometry(0.7, 2.6, 12), green, mx, Y + 17.3, mz); solidCyl(w, mx, mz, 0.9, Y + 16);
    }
    w.box(cx, Y, cz + 6, 8, 0.3, 5, mat('#d9c7a2'));
    cyl(w, mat('#2b6f8f', { roughness: 0.05 }), cx, Y + 0.3, cz + 6, 1.4, 1.4, 0.3, 16);
    cheeseRing(w, cx, cz + 6, 3, 8, Y + 0.3, 1);
  },
  bazaar(w, L, cx, cz) {
    // narrow lanes of market stalls under fabric shades, hanging lanterns and carpets
    const cloths = ['#c1121f', '#2a6f97', '#e09f3e', '#386641', '#7b2cbf'];
    for (let row = -1; row <= 1; row += 2) for (let i = 0; i < 4; i++) {
      const x = cx - 7 + i * 4.6, z = cz + row * 4;
      w.box(x, Y + 0.9, z, 3.4, 0.12, 2, mat('#8b5a2b'));
      w.col(x - 1.7, x + 1.7, z - 1, z + 1, 0, Y + 1.0);
      for (let k = 0; k < 5; k++) w.mesh(new THREE.SphereGeometry(0.2, 8, 6), mat(['#f4a261', '#e9c46a', '#e76f51', '#a7c957', '#d62828'][k]), x - 1.2 + k * 0.6, Y + 1.15, z);
      w.cheese(x, z, { y: Y + 1.0, gold: i === 2 && row > 0 });
      w.box(x, Y + 3.2, z, 3.8, 0.06, 2.6, mat(cloths[(i + row + 2) % 5]), { collide: false });
      w.box(x + 1.6, Y + 1.2, z + row * 1.2, 0.05, 2, 1.4, mat(cloths[(i + 3) % 5]), { collide: false }); // hanging carpet
    }
    for (let i = 0; i < 8; i++) { const l = w.mesh(new THREE.SphereGeometry(0.25, 10, 8), mat('#e2b33c', { emissive: '#ff9f1c', emissiveIntensity: 0.8 }), cx - 8 + i * 2.3, Y + 3.0, cz); l.scale.y = 1.4; }
    for (let i = 0; i < 7; i++) w.cheese(cx - 8 + i * 2.6, cz);
  },
  nile(w, L, cx, cz) {
    w.box(cx, Y + 0.01, cz, 22, 0.05, 10, mat('#2f7f8f', { roughness: 0.05 }), { collide: false, cast: false });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) makeTree(w, cx - 8 + i * 5.5, cz + s * 7.5, 1, 'palm');
    for (const [x, z] of [[-4, -1.5], [4, 2]]) { // feluccas with big white sails
      const boat = new THREE.Group(); boat.position.set(cx + x, Y, cz + z); w.group.add(boat);
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 4.5), mat('#6b4a32')); hull.position.y = 0.3; boat.add(hull);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5, 6), mat('#4a3424')); mast.position.y = 2.8; boat.add(mast);
      const sl = new THREE.Shape(); sl.moveTo(0, 0); sl.lineTo(0, 4.5); sl.lineTo(2.4, 0.3); sl.closePath();
      const sail = new THREE.Mesh(new THREE.ShapeGeometry(sl), mat('#f4f1ea', { side: THREE.DoubleSide })); sail.position.set(0, 0.8, 0); sail.rotation.y = PI / 2; boat.add(sail);
      w.anim.push((t) => { boat.position.x = cx + x + Math.sin(t * 0.2 + x) * 5; boat.rotation.z = Math.sin(t + x) * 0.04; });
      w.cheese(cx + x, cz + z, { y: Y + 0.6 });
    }
    for (let i = 0; i < 8; i++) w.cheese(cx - 9 + i * 2.6, cz + (i % 2 ? 6 : -6));
  },
  // ---------------- Italy ----------------
  pantheon(w, L, cx, cz) {
    const st = mat('#d8ccb4', { roughness: 0.9 });
    cyl(w, st, cx, Y, cz - 2, 6.5, 6.5, 6, 28); dome(w, mat('#bfb39a'), cx, Y + 6, cz - 2, 6.5, 0.6);
    solidCyl(w, cx, cz - 2, 6.5, Y + 6);
    w.box(cx, Y, cz + 5.2, 9, 0.6, 4.2, st);
    for (let i = 0; i < 8; i++) cyl(w, st, cx - 3.9 + i * 1.12, Y + 0.6, cz + 6.6, 0.32, 0.36, 5, 10);
    w.box(cx, Y + 5.6, cz + 5.2, 9.4, 0.8, 4.4, st);
    w.mesh(gableGeo(9.4, 4.4, 1.8), st, cx, Y + 6.4, cz + 5.2, { ry: PI / 2 });
    for (let i = 0; i < 8; i++) w.cheese(cx - 3.9 + i * 1.12, cz + 5.2, { y: Y + 0.6, gold: i === 4 });
    for (let i = 0; i < 6; i++) w.cheese(cx - 9 + i * 3.6, cz + 9.4);
  },
  trevi(w, L, cx, cz, { M }) {
    building(w, M, cx, cz - 7, 18, 4, 11, '#e6dcc8', Y, { flat: true });
    const st = mat('#ece6d6');
    for (let i = -2; i <= 2; i++) cyl(w, st, cx + i * 3.2, Y, cz - 4.8, 0.4, 0.45, 9, 12);
    w.box(cx, Y, cz - 4.6, 4, 7, 0.6, mat('#d9cdb4'));
    const nep = cyl(w, st, cx, Y + 1.5, cz - 4.2, 0.6, 0.9, 2.6, 10); w.mesh(new THREE.SphereGeometry(0.5, 10, 8), st, cx, Y + 4.4, cz - 4.2);
    w.box(cx, Y, cz - 2.5, 14, 1.2, 3, mat('#cfc7b4', { roughness: 1 })); // rocks
    w.box(cx, Y + 0.01, cz + 1.5, 16, 0.5, 6, mat('#5fb3c9', { roughness: 0.05, transparent: true, opacity: 0.85 }), { collide: false });
    w.box(cx, Y, cz + 4.8, 16, 0.7, 0.6, st);
    for (let i = 0; i < 7; i++) w.cheese(cx - 6 + i * 2, cz + 1.5, { y: Y + 0.1, gold: i % 3 === 0 }); // coins... er, cheese in the fountain
  },
  stmarks(w, L, cx, cz) {
    const st = mat('#e9dcc0'), domeM = mat('#9aa39b', { metalness: 0.4, roughness: 0.5 }), gold = mat('#d4a64a', { metalness: 0.8 });
    w.box(cx, Y, cz - 4, 18, 8, 9, st);
    for (let i = 0; i < 5; i++) { w.box(cx - 7 + i * 3.5, Y, cz + 0.52, 2.6, 5, 0.05, mat('#3a2f24'), { collide: false, cast: false }); w.box(cx - 7 + i * 3.5, Y + 5, cz + 0.55, 2.4, 2.2, 0.05, gold, { collide: false, cast: false }); }
    for (const [x, z, r] of [[0, -4, 3], [-6, -4, 2.2], [6, -4, 2.2], [0, -7, 2.2], [0, -1, 2.2]]) { cyl(w, st, cx + x, Y + 8, cz + z, r * 0.8, r * 0.8, 1, 16); const d = dome(w, domeM, cx + x, Y + 9, cz + z, r, 1.2); w.mesh(new THREE.ConeGeometry(0.2, 1, 8), gold, cx + x, Y + 9 + r * 1.2 + 0.4, cz + z); }
    for (let i = 0; i < 12; i++) w.cheese(cx - 9 + (i % 6) * 3.6, cz + 3 + Math.floor(i / 6) * 4, { gold: i === 7 });
  },
  // ---------------- France ----------------
  arc(w, L, cx, cz) {
    const st = mat('#e2d6bd', { roughness: 0.9 });
    cyl(w, mat('#5b5f66'), cx, Y, cz, 9.5, 9.5, 0.02, 32);
    for (const s of [-1, 1]) w.box(cx + s * 3.6, Y, cz, 3.2, 10, 4.4, st);
    w.box(cx, Y + 7, cz, 10.4, 4.6, 4.4, st);
    w.box(cx, Y + 11.6, cz, 11, 0.8, 5, st);
    for (const s of [-1, 1]) w.box(cx + s * 3.6, Y + 3, cz + 2.21, 2.2, 3, 0.05, mat('#bfae8c'), { collide: false, cast: false });
    w.cheese(cx, cz, { gold: true }); cheeseRing(w, cx, cz, 7.5, 10, Y);
  },
  louvre(w, L, cx, cz, { M }) {
    for (const [x, z, bw, bd] of [[0, -8.5, 20, 4], [-8.5, 0, 4, 13], [8.5, 0, 4, 13]]) building(w, M, cx + x, cz + z, bw, bd, 8, '#e6dcc4');
    const glass = new THREE.MeshPhysicalMaterial({ color: '#cfe8f2', roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
    w.mesh(new THREE.ConeGeometry(4.6, 6, 4), glass, cx, Y + 3, cz + 1, { ry: PI / 4 }).userData.noMerge = true;
    const frame = new THREE.Mesh(new THREE.ConeGeometry(4.62, 6.02, 4, 4, true), mat('#666', { wireframe: true })); frame.position.set(cx, Y + 3.01, cz + 1); frame.rotation.y = PI / 4; w.group.add(frame);
    w.col(cx - 3, cx + 3, cz - 2, cz + 4, 0, Y + 3);
    for (const s of [-1, 1]) w.mesh(new THREE.ConeGeometry(1.4, 1.8, 4), glass, cx + s * 5.5, Y + 0.9, cz + 5, { ry: PI / 4 });
    for (let i = 0; i < 6; i++) w.box(cx - 5 + i * 2, Y + 0.01, cz + 8, 1.2, 0.3, 1.2, mat('#2b6f8f', { roughness: 0.05 }), { collide: false });
    for (let i = 0; i < 8; i++) w.cheese(cx - 5 + (i % 4) * 3.3, cz + 5.5 + Math.floor(i / 4) * 3, { gold: i === 2 });
  },
  basilica(w, L, cx, cz) {
    const hill = mat('#5f8a3a', { roughness: 1 }), st = mat('#f2eee6');
    let y = Y; for (let i = 0; i < 4; i++) { w.box(cx, y, cz, 20 - i * 3, 0.9, 20 - i * 3, i ? hill : mat('#8a7d5a')); y += 0.9; }
    w.box(cx, y, cz, 7, 6, 9, st);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { w.box(cx + sx * 3.2, y, cz + sz * 4.2, 1.8, 9, 1.8, st); cyl(w, st, cx + sx * 3.2, y + 9, cz + sz * 4.2, 0.9, 0.9, 0.6, 8); }
    w.mesh(gableGeo(7, 9, 2), mat('#bfb6a6'), cx, y + 6, cz);
    w.mesh(new THREE.SphereGeometry(0.4, 10, 8), mat('#d4a64a', { metalness: 0.8 }), cx, y + 8.4, cz);
    cheeseRing(w, cx, cz, 6.6, 8, Y + 2.7, 1);
  },
  // ---------------- United Kingdom ----------------
  bigben(w, L, cx, cz) {
    const st = texMat('gothic', 32, 64, (g) => { g.fillStyle = '#c9b07a'; g.fillRect(0, 0, 32, 64); g.fillStyle = 'rgba(70,50,20,0.35)'; for (let x = 2; x < 32; x += 5) g.fillRect(x, 0, 1.5, 64); for (let y = 0; y < 64; y += 10) g.fillRect(0, y, 32, 1); }, { roughness: 0.9 }, [1, 4]);
    // Elizabeth Tower with clock faces on all four sides, then a green spire
    w.box(cx - 6, Y, cz - 5, 4, 26, 4, st);
    const face = clockFace();
    for (const [dx, dz, ry] of [[0, 2.03, 0], [0, -2.03, PI], [2.03, 0, PI / 2], [-2.03, 0, -PI / 2]]) w.mesh(new THREE.CircleGeometry(1.5, 24), face, cx - 6 + dx, Y + 21.5, cz - 5 + dz, { ry, cast: false });
    w.box(cx - 6, Y + 26, cz - 5, 4.6, 1, 4.6, st);
    w.mesh(new THREE.ConeGeometry(2.4, 7, 4), mat('#3f5f4a', { roughness: 0.6 }), cx - 6, Y + 30.5, cz - 5, { ry: PI / 4 });
    cyl(w, mat('#d4a64a', { metalness: 0.8 }), cx - 6, Y + 34, cz - 5, 0.05, 0.12, 2, 6);
    // Houses of Parliament with pointy pinnacles
    w.box(cx + 3, Y, cz - 5, 12, 9, 6, st);
    for (let i = 0; i < 7; i++) w.mesh(new THREE.ConeGeometry(0.35, 2, 4), st, cx - 2.6 + i * 1.9, Y + 10, cz - 2.1);
    w.box(cx + 7, Y, cz - 5, 3.2, 14, 3.2, st); w.mesh(new THREE.ConeGeometry(2, 3, 4), mat('#3f5f4a'), cx + 7, Y + 15.5, cz - 5, { ry: PI / 4 });
    for (let i = 0; i < 8; i++) w.cheese(cx - 8 + i * 2.3, cz + 2 + (i % 2) * 3, { gold: i === 5 });
  },
  londoneye(w, L, cx, cz) {
    const white = mat('#e9edf0', { metalness: 0.4, roughness: 0.4 }), R = 9.5, hub = Y + 11;
    for (const s of [-1, 1]) { const leg = w.mesh(new THREE.CylinderGeometry(0.3, 0.35, 12, 8), white, cx + s * 2.8, Y + 5.5, cz - 1.5); leg.rotation.z = s * 0.25; }
    w.box(cx, Y, cz - 1.5, 7, 0.6, 2, mat('#9c968c'));
    const wheel = new THREE.Group(); wheel.position.set(cx, hub, cz); w.group.add(wheel);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.15, 8, 64), white); wheel.add(rim);
    for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, R, 4), white); sp.position.set(Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0); sp.rotation.z = a - PI / 2; wheel.add(sp); }
    const pods = [];
    for (let i = 0; i < 16; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), new THREE.MeshPhysicalMaterial({ color: '#cfe8f2', roughness: 0.05, transparent: true, opacity: 0.7 })); p.scale.set(1, 0.8, 1.6); wheel.add(p); pods.push(p); }
    w.anim.push((t) => { const r0 = t * 0.05; wheel.rotation.z = r0; pods.forEach((p, i) => { const a = i / 16 * PI * 2; p.position.set(Math.cos(a) * (R + 0.6), Math.sin(a) * (R + 0.6), 0); p.rotation.z = -r0; }); });
    w.box(cx, Y + 0.01, cz + 7, 22, 0.05, 6, mat('#5a6b63', { roughness: 0.1 }), { collide: false, cast: false }); // the Thames
    for (let i = 0; i < 8; i++) w.cheese(cx - 8 + i * 2.3, cz + 2.5);
  },
  towerbridge(w, L, cx, cz) {
    const st = mat('#c9b48c'), blue = mat('#3f7fbf', { metalness: 0.3 });
    w.box(cx, Y + 0.01, cz, 22, 0.05, 22, mat('#5a6b63', { roughness: 0.1 }), { collide: false, cast: false });
    for (const s of [-1, 1]) {
      w.box(cx + s * 5, Y, cz, 3.6, 16, 3.6, st);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) w.mesh(new THREE.ConeGeometry(0.45, 2, 4), mat('#5a6b70'), cx + s * 5 + sx * 1.5, Y + 17, cz + sz * 1.5);
      w.mesh(new THREE.ConeGeometry(1.6, 3, 4), mat('#5a6b70'), cx + s * 5, Y + 17.5, cz, { ry: PI / 4 });
      w.box(cx + s * 9, Y + 4.2, cz, 4.6, 0.4, 0.3, blue, { collide: false });
    }
    w.box(cx, Y + 13, cz, 6.4, 1.4, 2.6, blue, { collide: false });
    w.box(cx, Y + 3.2, cz, 22, 0.6, 3.6, mat('#6b6b6b')); // road deck
    for (let i = 0; i < 4; i++) w.box(cx - 10.5 + i * 0.8 + (i > 1 ? 18.6 : 0), Y, cz, 0.8, 0.8 + (i % 2 ? 1.6 : 0.8), 3.6, mat('#8f8a82')); // ramps up
    for (let i = 0; i < 8; i++) w.cheese(cx - 8 + i * 2.3, cz, { y: Y + 3.8, gold: i === 4 });
  },
  castle(w, L, cx, cz) {
    // Castle Rock: a big craggy hill you can climb, with the castle on top
    const rock = mat('#4f5257', { roughness: 1 }), st = mat('#8a857b', { roughness: 1 });
    let y = Y;
    for (let i = 0; i < 6; i++) { w.box(cx + (i % 2) * 0.6, y, cz - i * 0.3, 20 - i * 2.4, 1.0, 20 - i * 2.4, rock); y += 1.0; }
    w.box(cx, y, cz - 1.8, 8, 4, 6, st);
    for (const s of [-1, 1]) { w.box(cx + s * 4, y, cz - 1.8, 2, 6, 2, st); for (let k = 0; k < 3; k++) w.box(cx + s * 4 - 0.7 + k * 0.7, y + 6, cz - 1.8, 0.4, 0.6, 2, st, { collide: false }); }
    for (let k = 0; k < 8; k++) w.box(cx - 3.5 + k, y + 4, cz + 1.2, 0.5, 0.6, 0.4, st, { collide: false });
    w.box(cx, y + 4, cz - 1.8, 1, 3, 0.1, mat('#1f3a93'), { collide: false }); // flag-ish banner
    w.cheese(cx, cz + 2, { y, gold: true });
    for (let i = 0; i < 5; i++) w.cheese(cx - 8 + i * 4, cz + 9.5, { y: Y + 1 });
  },
  scottmonument(w, L, cx, cz) {
    const st = mat('#3d3a35', { roughness: 1 });
    for (let i = 0; i < 4; i++) {
      const s = 6 - i * 1.3, y = Y + i * 6;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { w.box(cx + sx * s / 2, y, cz + sz * s / 2, 0.8, 6, 0.8, st); w.mesh(new THREE.ConeGeometry(0.35, 1.8, 4), st, cx + sx * s / 2, y + 6.9, cz + sz * s / 2); }
      w.box(cx, y + 5.4, cz, s + 0.8, 0.6, s + 0.8, st, { collide: false });
    }
    w.mesh(new THREE.ConeGeometry(1, 6, 4), st, cx, Y + 27, cz, { ry: PI / 4 });
    w.box(cx, Y, cz, 1.4, 2.6, 1.4, mat('#f2eee6')); // statue
    for (let i = 0; i < 10; i++) w.cheese(cx - 9 + i * 2, cz + (i % 2 ? 7.5 : -7.5), { gold: i === 3 });
    w.cheese(cx, cz, { y: Y + 2.6 });
  },
  // ---------------- Norway ----------------
  operaoslo(w, L, cx, cz) {
    // the white opera house: its roof is a giant ramp you can walk up from the water
    const white = mat('#f4f4f2', { roughness: 0.4 });
    for (let i = 0; i < 16; i++) w.box(cx, Y, cz + 9 - i * 0.9, 18, 0.35 * (i + 1), 0.9, white);
    w.box(cx + 3, Y + 5.6, cz - 6, 6, 5, 4, mat('#c9c6be', { metalness: 0.3 }));
    w.box(cx - 3, Y + 0.5, cz + 2.95, 8, 3, 0.05, new THREE.MeshPhysicalMaterial({ color: '#9fc6d9', roughness: 0.05, metalness: 0.4 }), { collide: false });
    for (let i = 0; i < 6; i++) w.cheese(cx - 6 + i * 2.4, cz + 7 - i * 2.4, { y: Y + 0.35 * (3 + i * 2.6), gold: i === 5 });
  },
  cityhall(w, L, cx, cz, { M }) {
    const brick = '#a5452f';
    building(w, M, cx, cz, 10, 10, 12, brick, Y, { flat: true });
    for (const s of [-1, 1]) building(w, M, cx + s * 6, cz - 2, 5, 6, 26, brick, Y, { flat: true });
    w.mesh(new THREE.CircleGeometry(1.2, 24), clockFace(), cx - 6, Y + 22, cz + 1.02, { cast: false });
    for (let i = 0; i < 10; i++) w.cheese(cx - 9 + i * 2, cz + 8.5, { gold: i === 6 });
  },
  bryggen(w, L, cx, cz) {
    // the famous row of colourful wooden wharf houses with gables facing the water
    const cols = ['#b0352c', '#e8c25a', '#f2f0ea', '#a8392f', '#d27d2d', '#f2f0ea', '#b0352c', '#e8c25a'];
    const plank = (c) => texMat('plank' + c, 32, 64, (g) => { g.fillStyle = c; g.fillRect(0, 0, 32, 64); g.fillStyle = 'rgba(0,0,0,0.18)'; for (let x = 0; x < 32; x += 4) g.fillRect(x, 0, 1, 64); g.fillStyle = '#f4f1ea'; for (const y of [14, 34]) for (const x of [6, 20]) g.fillRect(x, y, 7, 9); g.fillStyle = '#2b3a4a'; for (const y of [15, 35]) for (const x of [7, 21]) g.fillRect(x, y, 5, 7); });
    for (let i = 0; i < 8; i++) {
      const x = cx - 9.6 + i * 2.75, h = 6 + (i % 3);
      w.box(x, Y, cz - 3, 2.6, h, 9, plank(cols[i]));
      w.mesh(gableGeo(2.8, 9.2, 2), mat('#2f2f33'), x, Y + h, cz - 3);
    }
    w.box(cx, Y, cz + 4, 22, 0.25, 5, mat('#7a5a3a'));
    w.box(cx, Y + 0.01, cz + 9, 22, 0.05, 4, mat('#2b5f7a', { roughness: 0.05 }), { collide: false, cast: false });
    for (let i = 0; i < 8; i++) w.cheese(cx - 9.6 + i * 2.75, cz + 3.5, { y: Y + 0.25, gold: i === 4 });
  },
  fishmarket(w, L, cx, cz) {
    const tent = mat('#c1121f'), white = mat('#f4f1ea');
    for (let i = 0; i < 4; i++) {
      const x = cx - 7 + i * 4.7;
      w.box(x, Y + 0.9, cz - 2, 3.6, 0.12, 2.2, white); w.col(x - 1.8, x + 1.8, cz - 3.1, cz - 0.9, 0, Y + 1.0);
      for (let k = 0; k < 5; k++) { const f = w.mesh(new THREE.SphereGeometry(0.25, 10, 8), mat('#b8c2cc', { metalness: 0.6 }), x - 1.2 + k * 0.6, Y + 1.15, cz - 2); f.scale.set(0.5, 0.4, 1.6); }
      w.mesh(gableGeo(4, 3, 1), i % 2 ? tent : white, x, Y + 2.8, cz - 2, { ry: PI / 2 });
      for (const a of [-1.7, 1.7]) for (const b of [-1.1, 1.1]) cyl(w, white, x + a, Y, cz - 2 + b, 0.05, 0.05, 2.8, 6);
      w.cheese(x, cz - 2, { y: Y + 1.0, gold: i === 1 });
    }
    w.box(cx, Y + 0.01, cz + 7, 22, 0.05, 7, mat('#2b5f7a', { roughness: 0.05 }), { collide: false, cast: false });
    for (let i = 0; i < 7; i++) w.cheese(cx - 9 + i * 3, cz + 2.5);
  },
  // ---------------- USA ----------------
  liberty(w, L, cx, cz) {
    w.box(cx, Y + 0.01, cz, 22, 0.05, 22, mat('#2b5f7a', { roughness: 0.05 }), { collide: false, cast: false });
    const st = mat('#b9ad94'), cu = mat('#6fb3a0', { roughness: 0.6 }), gold = mat('#ffd23f', { emissive: '#ff9f1c', emissiveIntensity: 1 });
    let y = steps(w, st, cx, cz, 14, 14, 3, 0.8, 3);
    w.box(cx, y, cz, 4, 6, 4, st); y += 6;
    // the statue: robe, head, crown, raised torch and tablet
    cyl(w, cu, cx, y, cz, 1.1, 1.6, 6, 14); cyl(w, cu, cx, y + 6, cz, 0.6, 1.1, 1.6, 12);
    w.mesh(new THREE.SphereGeometry(0.6, 14, 10), cu, cx, y + 8.2, cz);
    ring(w, 7, (a) => { const c = w.mesh(new THREE.ConeGeometry(0.1, 0.9, 4), cu, cx + Math.cos(a) * 0.65, y + 8.8, cz + Math.sin(a) * 0.65 + 0.1); c.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); });
    const arm = cyl(w, cu, cx + 1.0, y + 6.6, cz, 0.2, 0.25, 3, 8); arm.rotation.z = -0.25;
    w.mesh(new THREE.ConeGeometry(0.3, 0.8, 8), cu, cx + 1.4, y + 10.1, cz, { rx: PI });
    w.mesh(new THREE.ConeGeometry(0.25, 0.7, 8), gold, cx + 1.4, y + 10.7, cz);
    w.box(cx - 1.3, y + 5, cz + 0.3, 0.8, 1.2, 0.25, cu, { collide: false });
    w.col(cx - 1.6, cx + 1.6, cz - 1.6, cz + 1.6, y, y + 8);
    cheeseRing(w, cx, cz, 5.5, 8, Y + 2.4, 1);
  },
  empire(w, L, cx, cz, { M }) {
    building(w, M, cx, cz, 18, 18, 10, '#cfc4ad', Y, { flat: true });
    building(w, M, cx, cz, 12, 12, 22, '#cfc4ad', Y + 10, { flat: true });
    building(w, M, cx, cz, 8, 8, 24, '#cfc4ad', Y + 32, { flat: true });
    w.box(cx, Y + 56, cz, 5, 3, 5, mat('#cfc4ad'));
    cyl(w, mat('#cfd6dc', { metalness: 0.6, emissive: '#99c2ff', emissiveIntensity: 0.4 }), cx, Y + 59, cz, 0.8, 1.6, 6, 8);
    cyl(w, mat('#888'), cx, Y + 65, cz, 0.08, 0.2, 8, 6);
    for (let i = 0; i < 8; i++) w.cheese(cx - 8 + i * 2.3, cz + 9.6);
  },
  timessquare(w, L, cx, cz, { M }) {
    for (const [x, z, h] of [[-6, -6, 22], [6, -6, 18], [-6, 6, 16]]) building(w, M, cx + x, cz + z, 8, 8, h, '#6d6d75', Y, { flat: true });
    const ads = [['ts1', '#ff2e63', 'RAT RUN'], ['ts2', '#08d9d6', 'CHEESE'], ['ts3', '#ffd23f', 'NEW YORK'], ['ts4', '#7b2cbf', 'SALE 50%'], ['ts5', '#2ec4b6', 'BROADWAY']];
    const put = (i, x, y, z, ry, wd = 7, h = 4) => w.mesh(new THREE.PlaneGeometry(wd, h), billboard(...ads[i % ads.length]), x, y, z, { ry, cast: false });
    put(0, cx - 6, Y + 12, cz - 1.95, 0); put(1, cx + 6, Y + 9, cz - 1.95, 0); put(2, cx - 1.95, Y + 10, cz - 6, PI / 2, 7);
    put(3, cx - 6, Y + 6, cz + 10.05, 0); put(4, cx - 1.95, Y + 11, cz + 6, PI / 2, 7);
    // the red steps you can sit on
    for (let i = 0; i < 5; i++) w.box(cx + 6, Y + i * 0.4, cz + 4 + i * 0.9, 6, 0.4, 0.9, mat('#c1121f', { roughness: 0.3 }));
    w.box(cx + 6, Y, cz + 7.2, 6, 2.0, 2.4, mat('#c1121f', { roughness: 0.3 }));
    w.cheese(cx + 6, cz + 7.2, { y: Y + 2, gold: true });
    for (let i = 0; i < 6; i++) w.cheese(cx - 1 + (i % 3) * 2, cz + 1 + Math.floor(i / 3) * 3);
  },
  // ---------------- Hawaii ----------------
  alohatower(w, L, cx, cz, { M }) {
    building(w, M, cx, cz - 3, 6, 6, 22, '#f2efe8', Y, { flat: true });
    for (const [dx, dz, ry] of [[0, 3.03, 0], [3.03, 0, PI / 2], [-3.03, 0, -PI / 2]]) {
      w.mesh(new THREE.CircleGeometry(1.4, 24), clockFace(), cx + dx, Y + 18, cz - 3 + dz, { ry, cast: false });
      w.mesh(new THREE.PlaneGeometry(5, 1.1), texMat('aloha', 128, 32, (g) => { g.fillStyle = '#f2efe8'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#1d3557'; g.font = 'bold 24px sans-serif'; g.textAlign = 'center'; g.fillText('ALOHA', 64, 25); }), cx + dx * 1.003, Y + 15.5, cz - 3 + dz * 1.003, { ry, cast: false });
    }
    w.mesh(new THREE.ConeGeometry(4.2, 3, 4), mat('#3f6b5a'), cx, Y + 23.5, cz - 3, { ry: PI / 4 });
    w.box(cx, Y, cz + 6, 22, 0.4, 6, mat('#8b6b4a')); // pier
    for (let i = 0; i < 8; i++) w.cheese(cx - 8 + i * 2.3, cz + 6, { y: Y + 0.4, gold: i === 5 });
  },
  tikiplaza(w, L, cx, cz) {
    w.box(cx, Y, cz, 22, 0.05, 22, texMat('sandblk', 64, 64, (g) => { g.fillStyle = '#e8d2a0'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 600; i++) { g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(Math.random() * 64, Math.random() * 64, 1, 1); } }), { collide: false, cast: false });
    for (const [x, z] of [[-6, -6], [6, -6], [-6, 6]]) { // grass huts
      cyl(w, mat('#8b6b4a'), cx + x, Y, cz + z, 2, 2, 2.4, 12); solidCyl(w, cx + x, cz + z, 2, Y + 2.4);
      w.mesh(new THREE.ConeGeometry(3, 2.6, 12), mat('#c9a35a', { roughness: 1 }), cx + x, Y + 3.7, cz + z);
      w.cheese(cx + x, cz + z, { y: Y + 2.4 });
    }
    w.box(cx + 5, Y, cz + 5, 6, 0.8, 5, mat('#8b5a2b')); // hula stage
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * PI * 2, x = cx + Math.cos(a) * 3.5, z = cz + Math.sin(a) * 3.5;
      cyl(w, mat('#6b4a32'), x, Y, z, 0.06, 0.06, 2.8, 6);
      w.mesh(new THREE.ConeGeometry(0.15, 0.5, 8), mat('#ff9f1c', { emissive: '#ff6b00', emissiveIntensity: 1.5 }), x, Y + 3.05, z);
    }
    w.cheese(cx + 5, cz + 5, { y: Y + 0.8, gold: true }); cheeseRing(w, cx, cz, 2, 6, Y);
  },
  // ---------------- Brazil ----------------
  selaron(w, L, cx, cz) {
    // the Selarón Steps: a staircase covered in bright tiles climbing between two walls
    const tiles = texMat('selaron', 64, 32, (g) => { const c = ['#d62828', '#f77f00', '#fcbf49', '#2a9d8f', '#1d3557', '#f1faee', '#06d6a0']; for (let y = 0; y < 32; y += 8) for (let x = 0; x < 64; x += 8) { g.fillStyle = c[Math.floor(Math.random() * c.length)]; g.fillRect(x, y, 8, 8); } g.strokeStyle = '#ddd'; for (let x = 0; x <= 64; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 32); g.stroke(); } }, { roughness: 0.5 });
    for (let i = 0; i < 18; i++) w.box(cx, Y, cz + 9 - i * 1.0, 5, 0.35 * (i + 1), 1.0, tiles);
    for (const s of [-1, 1]) w.box(cx + s * 3.2, Y, cz, 1.4, 7.5, 20, tiles);
    for (const s of [-1, 1]) building(w, ctxM(), cx + s * 7.5, cz, 6, 18, 9, ['#f6d55c', '#3caea3'][s > 0 ? 1 : 0], Y, { flat: true });
    for (let i = 0; i < 6; i++) w.cheese(cx, cz + 7 - i * 3, { y: Y + 0.35 * (3 + i * 3), gold: i === 5 });
  },
  arcos(w, L, cx, cz) {
    // the white Lapa Arches: an old aqueduct with two rows of arches you can run under
    const white = mat('#f2efe8');
    for (let i = 0; i < 9; i++) { const x = cx - 10 + i * 2.5; w.box(x, Y, cz, 0.9, 7, 2, white); w.box(x, Y + 7.6, cz, 0.6, 3.6, 1.8, white); }
    w.box(cx, Y + 6.2, cz, 22, 1.4, 2, white, { collide: false }); w.box(cx, Y + 11.2, cz, 22, 1, 1.8, white, { collide: false });
    for (let i = 0; i < 8; i++) w.cheese(cx - 8.75 + i * 2.5, cz, { gold: i === 4 });
    for (let i = 0; i < 6; i++) w.cheese(cx - 8 + i * 3.2, cz + 6);
  },
  masp(w, L, cx, cz) {
    // the art museum box held up by two giant red frames, with an open plaza underneath
    const red = mat('#c1121f', { roughness: 0.4 });
    for (const s of [-1, 1]) for (const z of [-4, 4]) w.box(cx + s * 9, Y, cz + z, 1.6, 12, 2, red);
    for (const z of [-4, 4]) w.box(cx, Y + 11, cz + z, 19.6, 1.4, 1.6, red, { collide: false });
    w.box(cx, Y + 6.5, cz, 18, 4.5, 9, new THREE.MeshPhysicalMaterial({ color: '#4a5a66', roughness: 0.1, metalness: 0.5 }), { collide: true });
    for (let i = 0; i < 12; i++) w.cheese(cx - 7.5 + (i % 6) * 3, cz - 2 + Math.floor(i / 6) * 4, { gold: i === 8 });
  },
  copan(w, L, cx, cz) {
    // a huge wavy S-shaped apartment block with white sun-shades on every floor
    const lines = texMat('copan', 32, 64, (g) => { g.fillStyle = '#4a5560'; g.fillRect(0, 0, 32, 64); g.fillStyle = '#f2efe8'; for (let y = 0; y < 64; y += 4) g.fillRect(0, y, 32, 2); }, { roughness: 0.8 }, [1, 8]);
    for (let i = 0; i < 9; i++) {
      const t = i / 8, x = cx - 9 + t * 18, z = cz + Math.sin(t * PI * 1.6) * 4 - 2, ang = Math.cos(t * PI * 1.6) * 0.6;
      const b = w.mesh(new THREE.BoxGeometry(2.6, 34, 4), lines, x, Y + 17, z, { ry: -ang }); b.userData.block = true;
      w.col(x - 1.4, x + 1.4, z - 2, z + 2, 0, Y + 34);
    }
    for (let i = 0; i < 8; i++) w.cheese(cx - 8 + i * 2.3, cz + 8);
  },
};

// Red Fort / Agra Fort: red sandstone walls with a big gate and domed pavilions
function fortWalls(w, cx, cz, color, key) {
  const red = mat(color, { roughness: 0.9 }), white = mat('#f2eee6');
  w.box(cx, Y, cz - 9.5, 20, 5, 1.6, red);
  for (const s of [-1, 1]) { w.box(cx + s * 5.85, Y, cz + 9.5, 8.3, 5, 1.6, red); w.box(cx + s * 9.5, Y, cz, 1.6, 5, 17.4, red); }
  for (let i = -9; i <= 9; i += 1.5) w.box(cx + i, Y + 5, cz + 9.5, 0.7, 0.6, 1.6, red, { collide: false });
  // gate in the front wall (gap) with towers
  for (const s of [-1, 1]) { w.box(cx + s * 2.4, Y, cz + 9.5, 2, 9, 2.4, red); cyl(w, white, cx + s * 2.4, Y + 9, cz + 9.5, 0.9, 0.9, 1.2, 10); dome(w, white, cx + s * 2.4, Y + 10.2, cz + 9.5, 1.0, 1.2); }
  w.box(cx, Y + 3.2, cz + 9.5, 2.8, 4, 1.8, red, { collide: false });
  w.col(cx - 1.4, cx + 1.4, cz + 8.6, cz + 10.4, Y + 3.2, Y + 7.2);
  for (const [x, z] of [[-5, -4], [5, -4], [0, -5]]) { cyl(w, red, x + cx, Y, cz + z, 1.4, 1.4, 3, 10); dome(w, white, cx + x, Y + 3, cz + z, 1.5, 1.1); solidCyl(w, cx + x, cz + z, 1.4, Y + 3); }
  for (let i = 0; i < 9; i++) w.cheese(cx - 6 + i * 1.5, cz + 2 + (i % 2) * 2, { gold: i === 4 });
}

// landmarks that need world materials (passed in through ctx when building)
let _M = null;
export function setLandmarkMaterials(M) { _M = M; }
function ctxM() { return _M; }
