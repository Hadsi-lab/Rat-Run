// Builds the rat out of simple 3D shapes, with outfits, hair and gear.
import * as THREE from 'three';
import { accById } from './items.js';

const PI = Math.PI;
const sph = (r, w = 18, h = 14) => new THREE.SphereGeometry(r, w, h);
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });

function seeded(a) { return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function designTexture(fur, design, pc) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); const r = seeded(7);
  g.fillStyle = fur; g.fillRect(0, 0, 256, 256); g.fillStyle = pc;
  if (design === 'spots') for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(r() * 256, r() * 256, 6 + r() * 10, 0, 7); g.fill(); }
  if (design === 'stripes') for (let y = 8; y < 256; y += 34) g.fillRect(0, y, 256, 13);
  if (design === 'patches') for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(r() * 256, r() * 256, 20 + r() * 30, 14 + r() * 24, r() * 3, 0, 7); g.fill(); }
  if (design === 'stars' || design === 'hearts') {
    g.font = '28px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let y = 16; y < 256; y += 40) for (let x = (y / 40) % 2 ? 30 : 10; x < 256; x += 40) g.fillText(design === 'stars' ? '★' : '♥', x, y);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function limb(len, radius, material) {
  const pivot = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.9, len, 10), material);
  m.position.y = -len / 2; pivot.add(m);
  return pivot;
}

export function buildRat(look, gear = {}) {
  const accColor = (id) => look.accColors?.[id] || accById[id]?.color || '#fff';
  const has = (id) => Object.values(look.acc || {}).includes(id);

  const root = new THREE.Group();      // feet at y=0, faces +z
  const rig = new THREE.Group(); root.add(rig);
  const fur = new THREE.MeshStandardMaterial({ map: designTexture(look.fur, look.design, look.pattern), roughness: 0.85 });
  const skin = mat(look.skin);
  const dark = mat('#111111', { roughness: 0.3 });
  const white = mat('#ffffff');

  // body
  const body = new THREE.Mesh(sph(0.32, 22, 18), fur); body.scale.set(1, 1.35, 0.9); body.position.y = 0.66; rig.add(body);

  // head
  const head = new THREE.Group(); head.position.set(0, 1.1, 0.02); rig.add(head);
  head.add(new THREE.Mesh(sph(0.25, 22, 18), fur));
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.42, 18), fur);
  snout.rotation.x = PI / 2; snout.position.set(0, -0.04, 0.3); head.add(snout);
  const nose = new THREE.Mesh(sph(0.06), skin); nose.position.set(0, -0.04, 0.52); head.add(nose);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(sph(0.045), dark); eye.position.set(0.1 * s, 0.07, 0.2); head.add(eye);
    const hl = new THREE.Mesh(sph(0.014, 8, 6), white); hl.position.set(0.1 * s + 0.012, 0.085, 0.24); head.add(hl);
    const earG = new THREE.Group(); earG.position.set(0.2 * s, 0.2, -0.03); earG.rotation.z = -0.25 * s; head.add(earG);
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.035, 24), fur); ear.rotation.x = PI / 2; earG.add(ear);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 24), skin); inner.rotation.x = PI / 2; inner.position.z = 0.015; earG.add(inner);
    for (let k = -1; k <= 1; k++) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.28, 4), dark);
      wh.rotation.z = PI / 2 + k * 0.18; wh.position.set(0.14 * s, -0.05 + k * 0.02, 0.4); head.add(wh);
    }
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14, PI), dark);
  smile.rotation.z = PI; smile.position.set(0, -0.12, 0.25); head.add(smile);

  // arms & legs
  const armL = limb(0.32, 0.055, fur), armR = limb(0.32, 0.055, fur);
  armL.position.set(0.3, 0.9, 0.02); armR.position.set(-0.3, 0.9, 0.02);
  armL.rotation.z = 0.35; armR.rotation.z = -0.35;
  for (const a of [armL, armR]) { const h = new THREE.Mesh(sph(0.07), skin); h.position.y = -0.34; a.add(h); rig.add(a); }
  const legL = limb(0.3, 0.07, fur), legR = limb(0.3, 0.07, fur);
  legL.position.set(0.14, 0.38, 0); legR.position.set(-0.14, 0.38, 0);
  const feet = [];
  for (const l of [legL, legR]) {
    const f = new THREE.Mesh(sph(0.09), skin); f.scale.set(1, 0.5, 1.7); f.position.set(0, -0.33, 0.06); l.add(f); feet.push(f); rig.add(l);
  }

  // tail (curls up at the end like the drawing)
  const tail = new THREE.Group(); tail.position.set(0, 0.36, -0.26); rig.add(tail);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.18, -0.35), new THREE.Vector3(0, -0.2, -0.7),
    new THREE.Vector3(0, 0.02, -0.95), new THREE.Vector3(0, 0.25, -0.85), new THREE.Vector3(0, 0.2, -0.7)]);
  tail.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.035, 8), skin));

  // ---- hair ----
  const hairM = mat(look.hairColor, { roughness: 0.9 });
  const hair = new THREE.Group(); head.add(hair);
  switch (look.hair) {
    case 'curly':
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * PI * 2 * 2.3, rr = 0.08 + (i % 3) * 0.05;
        const b = new THREE.Mesh(sph(0.075, 10, 8), hairM); b.position.set(Math.cos(a) * rr, 0.23 + (0.2 - rr) * 0.3, Math.sin(a) * rr - 0.02); hair.add(b);
      } break;
    case 'mohawk':
      for (let i = 0; i < 5; i++) {
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 8), hairM);
        const a = -0.6 + i * 0.35; c.position.set(0, Math.cos(a) * 0.27, Math.sin(a) * 0.27); c.rotation.x = a; hair.add(c);
      } break;
    case 'spiky':
      for (let i = 0; i < 10; i++) {
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 8), hairM);
        const th = 0.25 + (i % 2) * 0.35, ph = i * 1.3;
        const dir = new THREE.Vector3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph) - 0.15).normalize();
        c.position.copy(dir).multiplyScalar(0.26); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); hair.add(c);
      } break;
    case 'ponytail': {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.265, 20, 12, 0, PI * 2, 0, PI * 0.42), hairM); hair.add(cap);
      const pt = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.22, 4, 8), hairM); pt.position.set(0, 0.05, -0.32); pt.rotation.x = 0.5; hair.add(pt);
      const band = new THREE.Mesh(sph(0.045), mat('#ff6fa8')); band.position.set(0, 0.17, -0.27); hair.add(band);
    } break;
    case 'bob': {
      const bob = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 14, PI / 2 + PI / 3.2, PI * 2 - (2 * PI) / 3.2, 0, PI * 0.62), mat(look.hairColor, { side: THREE.DoubleSide }));
      hair.add(bob);
      const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.285, 22, 8, 0, PI * 2, 0, PI * 0.2), hairM); hair.add(fringe);
    } break;
  }

  // ---- accessories ----
  const A = (id, o = {}) => mat(accColor(id), o);
  const shell = (frac, m) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.338, 22, 16, 0, PI * 2, 0, PI * frac), m); s.scale.copy(body.scale); s.position.copy(body.position); rig.add(s); return s; };
  const sleeve = (m, len) => { for (const a of [armL, armR]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, len, 10), m); s.position.y = -len / 2 + 0.02; a.add(s); } };
  const pants = (m) => { for (const l of [legL, legR]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.085, 0.28, 10), m); p.position.y = -0.14; l.add(p); } };

  if (has('softbow')) {
    const g = new THREE.Group(); g.position.set(0.13, 0.22, 0.06); g.rotation.z = -0.5; head.add(g); const m = A('softbow');
    for (const s of [-1, 1]) { const l = new THREE.Mesh(sph(0.07), m); l.scale.set(1.4, 0.9, 0.5); l.position.x = 0.08 * s; g.add(l); }
    g.add(new THREE.Mesh(sph(0.04), m));
  }
  if (has('cap')) {
    const m = A('cap');
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.268, 22, 12, 0, PI * 2, 0, PI * 0.42), m));
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.24), m); brim.position.set(0, 0.13, -0.3); head.add(brim);
    const btn = new THREE.Mesh(sph(0.025), m); btn.position.y = 0.27; head.add(btn);
  }
  if (has('buckethat')) {
    const m = A('buckethat');
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.2, 22), m); top.position.y = 0.25; head.add(top);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.025, 26), m); brim.position.y = 0.16; brim.rotation.x = -0.12; head.add(brim);
  }
  if (has('xmashat')) {
    const g = new THREE.Group(); g.position.y = 0.17; head.add(g);
    const cone = new THREE.Group(); cone.rotation.z = -0.55; cone.rotation.x = -0.2; g.add(cone);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 22), A('xmashat')); c.position.y = 0.27; cone.add(c);
    const pom = new THREE.Mesh(sph(0.075), white); pom.position.y = 0.53; cone.add(pom);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.065, 10, 24), white); band.rotation.x = PI / 2; band.position.y = 0.03; g.add(band);
  }
  if (has('bowtie')) {
    const g = new THREE.Group(); g.position.set(0, 0.93, 0.24); rig.add(g); const m = A('bowtie');
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.15, 4), m); c.rotation.z = (PI / 2) * s; c.position.x = 0.075 * s; g.add(c); }
    g.add(new THREE.Mesh(sph(0.035), m));
  }
  if (has('necklace')) {
    const g = new THREE.Group(); g.position.set(0, 0.95, 0.03); g.rotation.x = -0.35; rig.add(g); const m = A('necklace', { metalness: 0.6, roughness: 0.3 });
    for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; const b = new THREE.Mesh(sph(0.04, 10, 8), m); b.position.set(Math.cos(a) * 0.21, 0, Math.sin(a) * 0.21); g.add(b); }
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 16), m); coin.rotation.x = PI / 2; coin.position.set(0, -0.08, 0.23); g.add(coin);
  }
  if (has('cheeseshirt')) {
    const m = A('cheeseshirt'); shell(0.6, m); sleeve(m, 0.13);
    const logo = new THREE.Mesh(new THREE.CircleGeometry(0.1, 3), mat('#ffd23f', { side: THREE.DoubleSide })); logo.position.set(0, 0.74, 0.305); logo.rotation.z = PI / 2; rig.add(logo);
    for (const [x, y] of [[-0.02, 0.74], [0.03, 0.76], [0.01, 0.71]]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.013, 10), mat('#e0a800')); h.position.set(x, y, 0.307); rig.add(h); }
  }
  if (has('singlet')) { shell(0.58, A('singlet')); }
  if (has('xmassuit')) {
    const m = A('xmassuit'); shell(0.86, m); sleeve(m, 0.3); pants(m);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 8, 26), white); trim.rotation.x = PI / 2; trim.position.y = 0.5; rig.add(trim);
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(sph(0.025), white); b.position.set(0, 0.85 - i * 0.12, 0.3 - i * 0.01); rig.add(b); }
  }
  if (has('tutu')) {
    const m = A('tutu', { side: THREE.DoubleSide, roughness: 0.95 });
    for (let i = 0; i < 2; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.5 - i * 0.06, 0.13, 26, 1, true), m); t.position.y = 0.44 + i * 0.05; rig.add(t); }
  }
  if (has('sneakers') || has('boots')) {
    const boots = has('boots'); const m = A(boots ? 'boots' : 'sneakers');
    for (const [i, l] of [legL, legR].entries()) {
      feet[i].visible = false;
      const shoe = new THREE.Mesh(sph(0.1), m); shoe.scale.set(1.05, 0.6, 1.8); shoe.position.set(0, -0.32, 0.06); l.add(shoe);
      if (boots) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 12), m); b.position.y = -0.22; l.add(b);
        const fluff = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.04, 8, 16), mat('#fff8e7', { roughness: 1 })); fluff.rotation.x = PI / 2; fluff.position.y = -0.12; l.add(fluff);
      } else {
        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.035, 0.34), white); sole.position.set(0, -0.37, 0.06); l.add(sole);
        const tick = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 4, 10, PI * 0.8), mat('#3a86ff')); tick.position.set(0.105, -0.32, 0.06); tick.rotation.y = PI / 2; l.add(tick);
      }
    }
  }
  if (has('watch')) {
    const m = A('watch'); const band = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.02, 8, 16), m); band.rotation.x = PI / 2; band.position.y = -0.26; armL.add(band);
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 14), mat('#ffffff', { emissive: '#88ccff', emissiveIntensity: 0.4 })); face.rotation.z = PI / 2; face.position.set(0.075, -0.26, 0); armL.add(face);
  }
  const wings = [];
  if (has('wings')) {
    const m = A('wings', { transparent: true, opacity: 0.6, side: THREE.DoubleSide, emissive: accColor('wings'), emissiveIntensity: 0.25 });
    for (const s of [-1, 1]) {
      const p = new THREE.Group(); p.position.set(0.05 * s, 0.85, -0.27); rig.add(p); wings.push({ p, s });
      const up = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24), m); up.scale.set(1, 1.3, 1); up.position.set(0.26 * s, 0.18, 0); up.rotation.z = -0.5 * s; p.add(up);
      const lo = new THREE.Mesh(new THREE.CircleGeometry(0.18, 20), m); lo.position.set(0.2 * s, -0.17, 0); p.add(lo);
    }
  }

  // ---- gear ----
  let board = null; const flames = [];
  if (gear.skateboard) {
    board = new THREE.Group(); root.add(board);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 1.05), mat('#ff006e')); deck.position.y = 0.11; board.add(deck);
    for (const x of [-0.17, 0.17]) for (const z of [-0.35, 0.35]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 12), mat('#ffd23f')); w.rotation.z = PI / 2; w.position.set(x, 0.06, z); board.add(w);
    }
    rig.position.y = 0.13;
  }
  if (gear.jetpack) {
    const m = mat('#c0c4cc', { metalness: 0.7, roughness: 0.3 });
    for (const s of [-1, 1]) {
      const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.28, 4, 10), m); t.position.set(0.1 * s, 0.8, -0.36); rig.add(t);
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 10), mat('#ff9f1c', { emissive: '#ff6b00', emissiveIntensity: 1.5 }));
      f.rotation.x = PI; f.position.set(0.1 * s, 0.48, -0.36); f.visible = false; rig.add(f); flames.push(f);
    }
  }
  if (gear.springs) {
    for (const l of [legL, legR]) for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14), mat('#adb5bd', { metalness: 0.8 })); c.rotation.x = PI / 2; c.position.set(0, -0.36 - i * 0.025, -0.04); l.add(c);
    }
  }
  if (gear.magnet) {
    const mg = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.025, 8, 14, PI), mat('#e63946')); mg.position.set(0, -0.42, 0.05); mg.rotation.z = PI; armR.add(mg);
  }

  rig.scale.setScalar(look.size || 1);
  if (board) board.scale.setScalar(look.size || 1);
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { root, rig, head, armL, armR, legL, legR, tail, wings, flames, board, baseY: rig.position.y };
}

// Animate the rat. move = 0..1 running amount.
export function animateRat(r, t, move, air, opts = {}) {
  const onBoard = !!(r.board && r.board.visible);
  const sw = Math.sin(t * 13) * 0.9 * move;
  if (air) {
    r.legL.rotation.x = -0.7; r.legR.rotation.x = -0.4;
    r.armL.rotation.x = -2.4; r.armR.rotation.x = -2.4;
  } else if (onBoard) {
    r.legL.rotation.x = 0.15; r.legR.rotation.x = -0.15;
    r.armL.rotation.x = 0; r.armR.rotation.x = 0;
    r.armL.rotation.z = 0.9; r.armR.rotation.z = -0.9;
  } else {
    r.legL.rotation.x = sw; r.legR.rotation.x = -sw;
    r.armL.rotation.x = -sw * 0.8; r.armR.rotation.x = sw * 0.8;
    r.armL.rotation.z = 0.35; r.armR.rotation.z = -0.35;
  }
  if (opts.wave && move < 0.05 && !air) { // waving hello on the menu
    r.armL.rotation.z = 2.4 + Math.sin(t * 7) * 0.4; r.armL.rotation.x = 0;
  }
  r.rig.position.y = r.baseY + (air || onBoard ? 0 : Math.abs(Math.sin(t * 13)) * 0.05 * move + Math.sin(t * 2) * 0.008);
  r.rig.rotation.x = onBoard ? 0 : move * 0.12;
  r.tail.rotation.y = Math.sin(t * 4) * 0.35;
  r.tail.rotation.x = air ? 0.4 : 0;
  r.head.rotation.z = Math.sin(t * 1.7) * 0.05;
  for (const w of r.wings) w.p.rotation.y = (0.5 + Math.sin(t * (air ? 30 : 6)) * 0.35) * -w.s;
  for (const f of r.flames) { f.visible = !!opts.thrust; f.scale.y = 0.8 + Math.random() * 0.6; }
}
