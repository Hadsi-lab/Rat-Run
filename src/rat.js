// A realistic four-legged rat built from 3D shapes, with outfits, hair and gear fitted to it.
import * as THREE from 'three';
import { accById } from './items.js';

const PI = Math.PI;
const sph = (r, w = 20, h = 16) => new THREE.SphereGeometry(r, w, h);
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });

function seeded(a) { return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const mix = (a, b, k) => { const c = new THREE.Color(a).lerp(new THREE.Color(b), k); return `#${c.getHexString()}`; };

// fur: lots of little strokes, lighter belly, optional pattern on the back
function furTexture(fur, design, pc) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d'); const r = seeded(11);
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, mix(fur, '#000000', 0.15)); grad.addColorStop(0.55, fur); grad.addColorStop(0.75, mix(fur, '#f3e9dc', 0.45)); grad.addColorStop(1, mix(fur, '#f3e9dc', 0.6));
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  g.fillStyle = pc;
  if (design === 'spots') for (let i = 0; i < 22; i++) { g.beginPath(); g.arc(r() * 256, r() * 150, 6 + r() * 10, 0, 7); g.fill(); }
  if (design === 'stripes') for (let x = 6; x < 256; x += 30) g.fillRect(x, 0, 11, 160);
  if (design === 'patches') for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(r() * 256, r() * 140, 22 + r() * 26, 14 + r() * 20, r() * 3, 0, 7); g.fill(); }
  if (design === 'stars' || design === 'hearts') {
    g.font = '24px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let y = 14; y < 150; y += 34) for (let x = (y / 34) % 2 ? 26 : 8; x < 256; x += 36) g.fillText(design === 'stars' ? '★' : '♥', x, y);
  }
  // fur strokes
  for (let i = 0; i < 2600; i++) {
    const x = r() * 256, y = r() * 256, l = 3 + r() * 5;
    g.strokeStyle = r() < 0.5 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.13)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 2, y + l); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function patternTex(kind, a, b) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = a; g.fillRect(0, 0, 64, 64); g.fillStyle = b;
  if (kind === 'stripes') for (let y = 0; y < 64; y += 12) g.fillRect(0, y, 64, 6);
  if (kind === 'check') { g.globalAlpha = 0.6; for (let i = 0; i < 64; i += 16) { g.fillRect(i, 0, 6, 64); g.fillRect(0, i, 64, 6); } }
  if (kind === 'floral') for (let i = 0; i < 14; i++) { g.beginPath(); g.arc((i * 37) % 64, (i * 23) % 64, 4, 0, 7); g.fill(); }
  if (kind === 'knit') for (let y = 6; y < 64; y += 20) for (let x = 0; x < 64; x += 8) { g.beginPath(); g.moveTo(x + 4, y); g.lineTo(x + 8, y + 4); g.lineTo(x + 4, y + 8); g.lineTo(x, y + 4); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t;
}
function tailTexture(skin) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = skin; g.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 6) { g.fillStyle = 'rgba(90,40,40,0.25)'; g.fillRect(0, y, 64, 1.5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); return t;
}
// a tube that gets thinner towards the tip
function taperedTube(curve, r0, r1, segs = 48) {
  const geo = new THREE.TubeGeometry(curve, segs, r0, 8);
  const pos = geo.attributes.position, v = new THREE.Vector3(), radial = 9;
  for (let i = 0; i <= segs; i++) {
    const p = curve.getPointAt(i / segs), k = (r0 + (r1 - r0) * (i / segs)) / r0;
    for (let j = 0; j < radial; j++) {
      const idx = i * radial + j; v.fromBufferAttribute(pos, idx).sub(p).multiplyScalar(k).add(p); pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals(); return geo;
}

// ---- longer hairstyles (built on the head mount: head centre at 0, back of head is -z) ----
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cap = (m, frac = 0.45) => new THREE.Mesh(new THREE.SphereGeometry(0.245, 22, 14, 0, PI * 2, 0, PI * frac), m);
function strand(points, r, m, wave = 0) {
  const pts = points.map((p) => p.clone());
  const curve = new THREE.CatmullRomCurve3(pts);
  if (wave) { const wv = []; for (let i = 0; i <= 24; i++) { const t = i / 24, p = curve.getPointAt(t); p.x += Math.sin(t * PI * 4) * wave * t; p.z += Math.cos(t * PI * 4) * wave * 0.5 * t; wv.push(p); } return new THREE.Mesh(taperedTube(new THREE.CatmullRomCurve3(wv), r, r * 0.45, 40), m); }
  return new THREE.Mesh(taperedTube(curve, r, r * 0.45, 30), m);
}
// a plaited braid: overlapping beads that zig-zag along a curve, with a hair tie at the end
function braid(g, points, r, m, tie) {
  const curve = new THREE.CatmullRomCurve3(points), n = 11;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), p = curve.getPointAt(t), tan = curve.getTangentAt(t);
    const side = new THREE.Vector3().crossVectors(tan, V(0, 0, 1)).normalize().multiplyScalar(r * 0.35 * (i % 2 ? 1 : -1));
    const b = new THREE.Mesh(new THREE.SphereGeometry(r * (1 - t * 0.35), 12, 10), m); b.position.copy(p).add(side); b.scale.set(1, 1.25, 1); g.add(b);
  }
  const end = curve.getPointAt(1);
  const band = new THREE.Mesh(new THREE.TorusGeometry(r * 0.7, r * 0.25, 8, 14), tie); band.position.copy(end); band.rotation.x = PI / 2; g.add(band);
  const tuft = new THREE.Mesh(new THREE.ConeGeometry(r * 0.8, r * 2.2, 10), m); tuft.position.copy(end).add(V(0, -r * 1.2, 0)); tuft.rotation.x = PI; g.add(tuft);
}
const TIE = () => new THREE.MeshStandardMaterial({ color: '#ff6fa8', roughness: 0.5 });
const HAIR_EXTRA = {
  long(g, m) {
    g.add(cap(m, 0.5));
    for (let i = 0; i < 13; i++) { const a = PI * 0.25 + (i / 12) * PI * 1.5, x = Math.sin(a) * 0.23, z = Math.cos(a) * 0.23 - 0.02;
      g.add(strand([V(x, 0.12, z), V(x * 1.15, -0.04, z - 0.12), V(x * 1.25, -0.22, z - 0.32), V(x * 1.25, -0.38, z - 0.55)], 0.05, m)); }
  },
  wavy(g, m) {
    g.add(cap(m, 0.5));
    for (let i = 0; i < 13; i++) { const a = PI * 0.25 + (i / 12) * PI * 1.5, x = Math.sin(a) * 0.23, z = Math.cos(a) * 0.23 - 0.02;
      g.add(strand([V(x, 0.12, z), V(x * 1.2, -0.04, z - 0.12), V(x * 1.3, -0.24, z - 0.34), V(x * 1.3, -0.4, z - 0.58)], 0.055, m, 0.06)); }
  },
  plait(g, m) {
    g.add(cap(m, 0.5));
    braid(g, [V(0, 0.16, -0.2), V(0, 0.25, -0.48), V(0, 0.3, -0.8), V(0, 0.27, -1.15)], 0.075, m, TIE());
  },
  braids(g, m) {
    g.add(cap(m, 0.5));
    for (const s of [-1, 1]) braid(g, [V(0.19 * s, 0.02, -0.08), V(0.27 * s, -0.15, -0.1), V(0.3 * s, -0.35, -0.08), V(0.3 * s, -0.52, -0.05)], 0.06, m, TIE());
  },
  pigtails(g, m) {
    g.add(cap(m, 0.5)); const tie = TIE();
    for (const s of [-1, 1]) {
      const band = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), tie); band.position.set(0.22 * s, 0.13, -0.06); g.add(band);
      for (let k = 0; k < 6; k++) g.add(strand([V(0.22 * s, 0.13, -0.06), V((0.36 + k * 0.01) * s, 0.14 + k * 0.012, -0.06 - k * 0.025), V((0.5 + k * 0.015) * s, 0.0, -0.08 - k * 0.02), V((0.55 + k * 0.01) * s, -0.25, -0.1 - k * 0.015), V((0.53 + k * 0.01) * s, -0.42, -0.1)], 0.05, m, 0.02));
    }
  },
  bun(g, m) {
    g.add(cap(m, 0.5));
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), m); b.position.set(0, 0.24, -0.12); g.add(b);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 8, 16), TIE()); tie.position.set(0, 0.17, -0.1); tie.rotation.x = PI / 2 - 0.4; g.add(tie);
  },
  spacebuns(g, m) {
    g.add(cap(m, 0.5));
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), m); b.position.set(0.15 * s, 0.24, -0.02); g.add(b); }
  },
  afro(g, m) {
    for (let i = 0; i < 40; i++) {
      const th = Math.acos(1 - Math.random() * 1.2), ph = Math.random() * PI * 2;
      const d = V(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph) - 0.2).normalize();
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), m); p.position.copy(d).multiplyScalar(0.27); g.add(p);
    }
  },
};

export function buildRat(look, gear = {}) {
  const accColor = (id) => look.accColors?.[id] || accById[id]?.color || '#fff';
  const has = (id) => Object.values(look.acc || {}).includes(id);

  const root = new THREE.Group();                 // feet at y=0, faces +z
  const rig = new THREE.Group(); root.add(rig);
  const pivot = new THREE.Group(); pivot.position.set(0, 0.06, -0.24); rig.add(pivot); // rears up around the hips
  const m0 = new THREE.Group(); m0.position.set(0, -0.06, 0.24); pivot.add(m0);

  const fur = new THREE.MeshPhysicalMaterial({ map: furTexture(look.fur, look.design, look.pattern), roughness: 0.95, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color(mix(look.fur, '#ffffff', 0.5)) });
  const skin = new THREE.MeshPhysicalMaterial({ color: look.skin, roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color('#ffffff') });
  const eyeM = new THREE.MeshPhysicalMaterial({ color: '#050505', roughness: 0.05, clearcoat: 1 });
  const ellip = (sx, sy, sz, m, x, y, z) => { const e = new THREE.Mesh(sph(1, 24, 18), m); e.scale.set(sx, sy, sz); e.position.set(x, y, z); return e; };

  // body: hips, belly, chest
  const body = ellip(0.2, 0.18, 0.34, fur, 0, 0.3, 0.06); m0.add(body);
  m0.add(ellip(0.23, 0.21, 0.26, fur, 0, 0.29, -0.2));
  m0.add(ellip(0.15, 0.15, 0.17, fur, 0, 0.33, 0.3));

  // head
  const head = new THREE.Group(); head.position.set(0, 0.37, 0.45); m0.add(head);
  head.add(ellip(0.12, 0.11, 0.15, fur, 0, 0, 0));
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 20), fur); snout.rotation.x = PI / 2; snout.scale.set(1, 1, 0.85); snout.position.set(0, -0.03, 0.2); head.add(snout);
  const nose = new THREE.Mesh(sph(0.026), mat(mix(look.skin, '#6b2f2f', 0.35), { roughness: 0.3 })); nose.position.set(0, -0.035, 0.31); head.add(nose);
  const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.03, 0.012), mat('#f2e3b3', { roughness: 0.3 })); teeth.position.set(0, -0.085, 0.24); head.add(teeth);
  const ears = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(sph(0.028), eyeM); eye.position.set(0.075 * s, 0.03, 0.08); head.add(eye);
    const hl = new THREE.Mesh(sph(0.007, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffffff' })); hl.position.set(0.082 * s, 0.045, 0.1); head.add(hl);
    const ear = new THREE.Group(); ear.position.set(0.075 * s, 0.09, -0.04); ear.rotation.set(-0.2, 0.5 * s, -0.4 * s); head.add(ear); ears.push(ear);
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.012, 24), skin); outer.rotation.x = PI / 2; outer.scale.set(1, 1, 1.15); outer.position.y = 0.04; ear.add(outer);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.006, 20), mat(mix(look.skin, '#b05a5a', 0.25))); inner.rotation.x = PI / 2; inner.position.set(0, 0.04, 0.006); ear.add(inner);
    for (let k = 0; k < (look.lite ? 0 : 4); k++) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.001, 0.26, 3), mat('#e8e8e8'));
      wh.position.set(0.11 * s, -0.04 + (k - 1.5) * 0.012, 0.22); wh.rotation.set(0, 0, PI / 2 + (k - 1.5) * 0.12 * s); wh.rotateY(-0.35 * s); head.add(wh);
    }
  }

  // legs
  const legs = [];
  const mkLeg = (x, y, z, hind) => {
    const p = new THREE.Group(); p.position.set(x, y, z); m0.add(p);
    if (hind) { const th = ellip(0.065, 0.09, 0.09, fur, 0, -0.03, 0); p.add(th); }
    const len = hind ? 0.2 : 0.2;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.028, len, 10), fur); shin.position.set(0, -len / 2 - 0.02, hind ? -0.02 : 0); p.add(shin);
    const paw = ellip(0.035, 0.018, hind ? 0.085 : 0.05, skin, 0, -0.24, hind ? 0.04 : 0.025); p.add(paw);
    legs.push({ p, paw, hind, x }); return p;
  };
  const legFL = mkLeg(0.11, 0.26, 0.3, false), legFR = mkLeg(-0.11, 0.26, 0.3, false);
  const legHL = mkLeg(0.15, 0.26, -0.22, true), legHR = mkLeg(-0.15, 0.26, -0.22, true);

  // long scaly tail
  const tail = new THREE.Group(); tail.position.set(0, 0.27, -0.44); m0.add(tail);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.08, -0.3), new THREE.Vector3(0, -0.17, -0.62), new THREE.Vector3(0.05, -0.2, -0.9), new THREE.Vector3(0.14, -0.15, -1.15), new THREE.Vector3(0.26, -0.1, -1.32)]);
  tail.add(new THREE.Mesh(taperedTube(curve, 0.042, 0.008), new THREE.MeshStandardMaterial({ map: tailTexture(look.skin), roughness: 0.5 })));

  // ---- hair & hats sit on a head mount (sized for the old cartoon head, scaled down) ----
  const hm = new THREE.Group(); hm.position.set(0, 0.0, -0.02); hm.scale.setScalar(0.5); head.add(hm);
  const hairM = mat(look.hairColor, { roughness: 0.9 });
  switch (look.hair) {
    case 'curly':
      for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 4.6, rr = 0.08 + (i % 3) * 0.05; const b = new THREE.Mesh(sph(0.075, 10, 8), hairM); b.position.set(Math.cos(a) * rr, 0.2 + (0.2 - rr) * 0.3, Math.sin(a) * rr - 0.04); hm.add(b); }
      break;
    case 'mohawk':
      for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 8), hairM); const a = -0.8 + i * 0.32; c.position.set(0, Math.cos(a) * 0.24, Math.sin(a) * 0.24); c.rotation.x = a; hm.add(c); }
      break;
    case 'spiky':
      for (let i = 0; i < 10; i++) {
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 8), hairM); const th = 0.25 + (i % 2) * 0.35, ph = i * 1.3;
        const dir = new THREE.Vector3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph) - 0.15).normalize();
        c.position.copy(dir).multiplyScalar(0.22); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); hm.add(c);
      } break;
    case 'ponytail': {
      hm.add(new THREE.Mesh(new THREE.SphereGeometry(0.235, 20, 12, 0, PI * 2, 0, PI * 0.42), hairM));
      const pt = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.22, 4, 8), hairM); pt.position.set(0, 0.08, -0.32); pt.rotation.x = 0.9; hm.add(pt);
      const band = new THREE.Mesh(sph(0.045), mat('#ff6fa8')); band.position.set(0, 0.15, -0.25); hm.add(band);
    } break;
    case 'bob':
      hm.add(new THREE.Mesh(new THREE.SphereGeometry(0.25, 22, 14, PI / 2 + PI / 3.2, PI * 2 - (2 * PI) / 3.2, 0, PI * 0.6), mat(look.hairColor, { side: THREE.DoubleSide })));
      break;    default: if (HAIR_EXTRA[look.hair]) HAIR_EXTRA[look.hair](hm, hairM, look);
  }

  const A = (id, o = {}) => mat(accColor(id), o);
  if (has('softbow')) {
    const g = new THREE.Group(); g.position.set(0.12, 0.2, 0.0); g.rotation.z = -0.5; hm.add(g); const m = A('softbow');
    for (const s of [-1, 1]) { const l = new THREE.Mesh(sph(0.07), m); l.scale.set(1.4, 0.9, 0.5); l.position.x = 0.08 * s; g.add(l); }
    g.add(new THREE.Mesh(sph(0.04), m));
  }
  if (has('cap')) {
    const m = A('cap');
    hm.add(new THREE.Mesh(new THREE.SphereGeometry(0.238, 22, 12, 0, PI * 2, 0, PI * 0.42), m));
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.22), m); brim.position.set(0, 0.11, -0.28); hm.add(brim);
  }
  if (has('buckethat')) {
    const m = A('buckethat');
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.18, 22), m); top.position.y = 0.22; hm.add(top);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.025, 26), m); brim.position.y = 0.14; hm.add(brim);
  }
  if (has('xmashat')) {
    const g = new THREE.Group(); g.position.y = 0.15; hm.add(g);
    const cone = new THREE.Group(); cone.rotation.set(-0.5, 0, -0.4); g.add(cone);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 22), A('xmashat')); c.position.y = 0.24; cone.add(c);
    const pom = new THREE.Mesh(sph(0.065), mat('#ffffff')); pom.position.y = 0.47; cone.add(pom);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 10, 24), mat('#ffffff')); band.rotation.x = PI / 2; band.position.y = 0.02; g.add(band);
  }

  // ---- body clothes ----
  const shell = (frac, m, s = 1.06) => {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16, 0, PI * 2, 0, PI * frac), m);
    sh.rotation.x = PI / 2; sh.scale.set(0.2 * s, 0.34 * s, 0.18 * s); sh.position.copy(body.position); m0.add(sh); return sh;
  };
  const sleeves = (m, len = 0.1) => { for (const l of [legFL, legFR]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.048, len, 10), m); s.position.y = -len / 2 - 0.01; l.add(s); } };
  if (has('cheeseshirt')) {
    const m = A('cheeseshirt'); shell(0.62, m); sleeves(m);
    for (const s of [-1, 1]) { const logo = new THREE.Mesh(new THREE.CircleGeometry(0.06, 3), mat('#ffd23f', { side: THREE.DoubleSide })); logo.position.set(0.212 * s, 0.32, 0.16); logo.rotation.y = (PI / 2) * s; m0.add(logo); }
  }
  if (has('singlet')) shell(0.55, A('singlet'));
  if (has('xmassuit')) {
    const m = A('xmassuit'); shell(0.98, m, 1.07); sleeves(m, 0.18);
    const hips = ellip(0.24, 0.22, 0.27, m, 0, 0.29, -0.2); m0.add(hips);
    for (const l of [legHL, legHR]) { const p = ellip(0.075, 0.1, 0.1, m, 0, -0.03, 0); l.add(p); }
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 8, 24), mat('#ffffff')); trim.position.set(0, 0.33, 0.38); m0.add(trim);
  }
  if (has('tutu')) {
    const m = A('tutu', { side: THREE.DoubleSide, roughness: 0.95 });
    // snug at the waist, puffing out a little towards the tail, with a ruffled edge
    const tulle = A('tutu', { side: THREE.DoubleSide, roughness: 0.95, transparent: true, opacity: 0.88 });
    for (let i = 0; i < 3; i++) {
      const geo = new THREE.CylinderGeometry(0.235, 0.31 + i * 0.012, 0.16, 40, 1, true), pos = geo.attributes.position;
      for (let v = 0; v < pos.count; v++) if (pos.getY(v) < 0) { const a = Math.atan2(pos.getZ(v), pos.getX(v)), k = 1 + Math.sin(a * 12 + i) * 0.06; pos.setX(v, pos.getX(v) * k); pos.setZ(v, pos.getZ(v) * k); }
      geo.computeVertexNormals();
      const t = new THREE.Mesh(geo, tulle); t.rotation.x = PI / 2; t.position.set(0, 0.3, -0.1 - i * 0.045); m0.add(t);
    }
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.022, 8, 30), A('tutu')); band.position.set(0, 0.3, -0.02); m0.add(band);
  }
  if (has('bowtie')) {
    const g = new THREE.Group(); g.position.set(0, 0.24, 0.44); g.scale.setScalar(0.6); m0.add(g); const m = A('bowtie');
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.15, 4), m); c.rotation.z = (PI / 2) * s; c.position.x = 0.075 * s; g.add(c); }
    g.add(new THREE.Mesh(sph(0.035), m));
  }
  if (has('necklace')) {
    const g = new THREE.Group(); g.position.set(0, 0.33, 0.38); g.rotation.x = PI / 2 - 0.5; m0.add(g); const m = A('necklace', { metalness: 0.7, roughness: 0.25 });
    for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; const b = new THREE.Mesh(sph(0.022, 10, 8), m); b.position.set(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15); g.add(b); }
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 16), m); coin.position.set(0, 0.0, 0.17); coin.rotation.x = PI / 2; g.add(coin);
  }
  if (has('sneakers') || has('boots')) {
    const boots = has('boots'); const m = A(boots ? 'boots' : 'sneakers');
    for (const L of legs) {
      L.paw.visible = false;
      const shoe = ellip(0.045, 0.03, L.hind ? 0.1 : 0.065, m, 0, -0.23, L.hind ? 0.04 : 0.025); L.p.add(shoe);
      if (boots) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 12), m); b.position.y = -0.18; L.p.add(b);
        const fluff = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.018, 8, 16), mat('#fff8e7', { roughness: 1 })); fluff.rotation.x = PI / 2; fluff.position.y = -0.12; L.p.add(fluff);
      } else {
        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.015, L.hind ? 0.2 : 0.13), mat('#ffffff')); sole.position.set(0, -0.255, L.hind ? 0.04 : 0.025); L.p.add(sole);
      }
    }
  }
  if (has('watch')) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.012, 8, 16), A('watch')); band.rotation.x = PI / 2; band.position.y = -0.17; legFL.add(band);
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 14), mat('#ffffff', { emissive: '#88ccff', emissiveIntensity: 0.4 })); face.rotation.z = PI / 2; face.position.set(0.045, -0.17, 0); legFL.add(face);
  }
  const wings = [];
  if (has('wings')) {
    const m = A('wings', { transparent: true, opacity: 0.6, side: THREE.DoubleSide, emissive: accColor('wings'), emissiveIntensity: 0.25 });
    for (const s of [-1, 1]) {
      const p = new THREE.Group(); p.position.set(0.04 * s, 0.47, 0.1); m0.add(p); wings.push({ p, s });
      const up = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), m); up.scale.set(1, 1.3, 1); up.position.set(0.16 * s, 0.1, 0); up.rotation.z = -0.5 * s; p.add(up);
      const lo = new THREE.Mesh(new THREE.CircleGeometry(0.11, 20), m); lo.position.set(0.12 * s, -0.08, -0.05); p.add(lo);
    }
  }

  // ---- shopkeeper clothes (look.outfit) and glasses ----
  if (look.glasses) {
    const fr = mat('#2b1d14', { metalness: 0.3 });
    for (const sd of [-1, 1]) { const g = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.007, 6, 18), fr); g.position.set(0.075 * sd, 0.03, 0.105); g.rotation.y = sd * 0.5; head.add(g); }
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.08, 4), fr); br.rotation.z = PI / 2; br.position.set(0, 0.04, 0.13); head.add(br);
  }
  if (look.outfit) {
    const o = look.outfit;
    const cloth = o.pattern ? new THREE.MeshStandardMaterial({ map: patternTex(o.pattern, o.shirt, o.b || '#ffffff'), roughness: 0.85 }) : mat(o.shirt, { roughness: 0.85 });
    shell(o.long ? 0.98 : 0.64, cloth, 1.07); sleeves(cloth, o.long ? 0.18 : 0.1);
    const H = (c) => mat(o.hatColor || c || '#333', { roughness: 0.8 });
    const add = (geo, m2, x, y, z, rx = 0, ry = 0, rz = 0, par = hm) => { const me = new THREE.Mesh(geo, m2); me.position.set(x, y, z); me.rotation.set(rx, ry, rz); par.add(me); return me; };
    const crown = (r, frac, m2, y = 0) => add(new THREE.SphereGeometry(r, 20, 10, 0, PI * 2, 0, PI * frac), m2, 0, y, 0);
    switch (o.hat) {
      case 'beret': { const b = add(new THREE.CylinderGeometry(0.3, 0.27, 0.09, 22), H(), 0, 0.22, -0.02, 0, 0, 0.25); add(new THREE.CylinderGeometry(0.015, 0.015, 0.06, 6), b.material, 0, 0.28, -0.02); break; }
      case 'flatcap': crown(0.245, 0.4, H()); add(new THREE.BoxGeometry(0.3, 0.02, 0.16), H(), 0, 0.12, 0.27, 0.3); break;
      case 'cap': crown(0.245, 0.42, H()); add(new THREE.BoxGeometry(0.28, 0.025, 0.24), H(), 0, 0.1, 0.3, 0.1); break;
      case 'fez': add(new THREE.CylinderGeometry(0.16, 0.2, 0.26, 18), H(), 0, 0.3, 0); add(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 4), mat('#111'), 0.12, 0.38, 0, 0, 0, 0.6); break;
      case 'turban': { const t = add(new THREE.SphereGeometry(0.28, 18, 12), H(), 0, 0.14, -0.02); t.scale.set(1, 0.72, 1); add(new THREE.TorusGeometry(0.25, 0.05, 8, 20), H(), 0, 0.08, -0.02, PI / 2); add(new THREE.SphereGeometry(0.04, 8, 6), mat('#e1a92a', { metalness: 0.7 }), 0, 0.2, 0.25); break; }
      case 'conical': add(new THREE.ConeGeometry(0.48, 0.24, 20), H(), 0, 0.3, 0); break;
      case 'kasa': add(new THREE.ConeGeometry(0.58, 0.18, 20), H(), 0, 0.28, 0); break;
      case 'beanie': crown(0.255, 0.5, H(), -0.02); add(new THREE.SphereGeometry(0.06, 8, 6), mat(o.pom || '#ffffff'), 0, 0.25, -0.02); break;
      case 'boater': add(new THREE.CylinderGeometry(0.2, 0.21, 0.12, 20), H(), 0, 0.25, 0); add(new THREE.CylinderGeometry(0.38, 0.38, 0.02, 24), H(), 0, 0.19, 0); add(new THREE.CylinderGeometry(0.212, 0.212, 0.04, 20), mat(o.ribbon || '#c1121f'), 0, 0.22, 0); break;
      case 'cork': add(new THREE.CylinderGeometry(0.2, 0.23, 0.14, 18), H(), 0, 0.24, 0); add(new THREE.CylinderGeometry(0.4, 0.4, 0.02, 22), H(), 0, 0.18, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; add(new THREE.CylinderGeometry(0.025, 0.025, 0.07, 6), mat('#c9a26b'), Math.cos(a) * 0.36, 0.08, Math.sin(a) * 0.36); } break;
      case 'tam': { const t = add(new THREE.SphereGeometry(0.3, 18, 10), H(), 0, 0.22, -0.02); t.scale.set(1, 0.3, 1); add(new THREE.SphereGeometry(0.05, 8, 6), mat('#c1121f'), 0, 0.31, -0.02); break; }
      case 'bowler': crown(0.22, 0.5, H(), 0.15); add(new THREE.CylinderGeometry(0.32, 0.32, 0.02, 22), H(), 0, 0.15, 0); break;
      case 'pith': { const c = crown(0.27, 0.5, H(), 0.12); c.scale.y = 0.85; add(new THREE.CylinderGeometry(0.4, 0.4, 0.02, 22), H(), 0, 0.12, 0); break; }
      case 'strawsun': add(new THREE.CylinderGeometry(0.17, 0.2, 0.12, 18), H('#e9c46a'), 0, 0.24, 0); add(new THREE.CylinderGeometry(0.5, 0.5, 0.02, 24), H('#e9c46a'), 0, 0.18, 0); add(new THREE.SphereGeometry(0.06, 8, 6), mat('#ff6fa8'), 0.15, 0.27, 0.08); break;
      case 'panama': add(new THREE.CylinderGeometry(0.19, 0.21, 0.14, 18), H(), 0, 0.25, 0); add(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 22), H(), 0, 0.18, 0); add(new THREE.CylinderGeometry(0.212, 0.212, 0.04, 18), mat('#111'), 0, 0.21, 0); break;
      case 'headband': add(new THREE.TorusGeometry(0.25, 0.03, 6, 22), H('#fff'), 0, 0.1, 0, PI / 2 - 0.3); add(new THREE.CircleGeometry(0.05, 14), mat('#d62828'), 0, 0.16, 0.25); break;
      case 'fisher': { crown(0.26, 0.5, H(), 0); const b = add(new THREE.ConeGeometry(0.42, 0.18, 20, 1, true), mat(o.hatColor || '#f6c90e', { side: THREE.DoubleSide }), 0, 0.05, -0.05); b.rotation.x = PI; break; }
      case 'helmet': { const hmlt = add(new THREE.SphereGeometry(0.62, 22, 16), new THREE.MeshPhysicalMaterial({ color: '#cfe8f2', transparent: true, opacity: 0.3, roughness: 0.05 }), 0, -0.02, 0.18); hmlt.renderOrder = 2; break; }
    }
    if (o.scarf) add(new THREE.TorusGeometry(0.16, 0.035, 8, 20), mat(o.scarf), 0, 0.33, 0.38, PI / 2 - 0.5, 0, 0, m0);
    if (o.bowtie) { const g = new THREE.Group(); g.position.set(0, 0.24, 0.44); g.scale.setScalar(0.55); m0.add(g); for (const sd of [-1, 1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.15, 4), mat(o.bowtie)); c.rotation.z = (PI / 2) * sd; c.position.x = 0.075 * sd; g.add(c); } }
    if (o.lei) for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; add(new THREE.SphereGeometry(0.03, 8, 6), mat(['#ff6fa8', '#ffd23f', '#ffffff', '#f77f00'][i % 4]), Math.cos(a) * 0.16, 0.33 - Math.sin(a) * 0.08, 0.38 + Math.sin(a) * 0.12, 0, 0, 0, m0); }
  }

  // ---- gear ----
  let board = null; const flames = [];
  if (gear.skateboard) {
    board = new THREE.Group(); root.add(board);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 1.25), mat('#ff006e')); deck.position.y = 0.1; board.add(deck);
    for (const x of [-0.15, 0.15]) for (const z of [-0.42, 0.42]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 12), mat('#ffd23f')); w.rotation.z = PI / 2; w.position.set(x, 0.05, z); board.add(w);
    }
  }
  if (gear.jetpack) {
    const m = mat('#c0c4cc', { metalness: 0.8, roughness: 0.25 });
    for (const s of [-1, 1]) {
      const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.16, 4, 10), m); t.rotation.x = PI / 2 - 0.3; t.position.set(0.07 * s, 0.5, -0.02); m0.add(t);
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 10), mat('#ff9f1c', { emissive: '#ff6b00', emissiveIntensity: 1.5 }));
      f.rotation.x = -PI / 2 - 0.3; f.position.set(0.07 * s, 0.46, -0.2); f.visible = false; m0.add(f); flames.push(f);
    }
  }
  if (gear.springs) {
    for (const L of legs) for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 6, 12), mat('#adb5bd', { metalness: 0.8 })); c.rotation.x = PI / 2; c.position.set(0, -0.255 - i * 0.012, 0); L.p.add(c);
    }
  }
  if (gear.magnet) {
    const mg = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.016, 8, 14, PI), mat('#e63946')); mg.position.set(0, -0.09, 0.33); mg.rotation.x = PI / 2; head.add(mg);
  }

  rig.scale.setScalar(look.size || 1);
  if (board) { board.scale.setScalar(look.size || 1); rig.position.y = 0.12 * (look.size || 1); }
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  return { root, rig, pivot, head, nose, ears, legs, legFL, legFR, legHL, legHR, tail, wings, flames, board, baseY: rig.position.y };
}

// Animate the rat: trot/gallop when moving, sniff when idle, rear up on the menu.
export function animateRat(r, t, move, air, opts = {}) {
  const onBoard = !!(r.board && r.board.visible);
  const ph = t * 15, sw = Math.sin(ph) * 0.75 * move;
  let rear = 0;
  if (opts.wave && move < 0.05) { const k = Math.sin(t * 0.9); rear = k > 0.2 ? Math.min(1, (k - 0.2) * 2.5) : 0; }
  r.pivot.rotation.x = -rear * 0.95;
  if (air) {
    r.legFL.rotation.x = r.legFR.rotation.x = -0.9; r.legHL.rotation.x = r.legHR.rotation.x = 0.9;
  } else if (onBoard) {
    for (const L of r.legs) L.p.rotation.x = 0;
  } else {
    r.legFL.rotation.x = sw; r.legHR.rotation.x = sw;          // diagonal pairs, like a real trot
    r.legFR.rotation.x = -sw; r.legHL.rotation.x = -sw;
    if (rear > 0) { r.legFL.rotation.x = r.legFR.rotation.x = -0.6 - Math.sin(t * 6) * 0.2 * rear; r.legHL.rotation.x = r.legHR.rotation.x = rear * 0.95; }
  }
  r.rig.position.y = r.baseY + (air || onBoard ? 0 : Math.abs(Math.sin(ph)) * 0.035 * move);
  // sniffing
  const sniff = move < 0.2 ? 1 : 0;
  r.head.rotation.x = sniff * (Math.sin(t * 2.3) * 0.12 + Math.sin(t * 17) * 0.02) + rear * 0.6;
  r.head.rotation.y = sniff * Math.sin(t * 0.7) * 0.3;
  r.nose.position.y = -0.035 + Math.sin(t * 22) * 0.004 * sniff;
  r.tail.rotation.y = Math.sin(t * 3) * 0.25;
  r.tail.rotation.x = air ? -0.35 : rear * 0.6;
  for (const w of r.wings) w.p.rotation.y = (0.5 + Math.sin(t * (air ? 30 : 6)) * 0.35) * -w.s;
  for (const f of r.flames) { f.visible = !!opts.thrust; f.scale.y = 0.8 + Math.random() * 0.6; }
}
