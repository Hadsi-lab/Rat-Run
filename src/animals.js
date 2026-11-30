// Cats, dogs and people walking around the city.
import * as THREE from 'three';

const PI = Math.PI;
const sph = (r, w = 18, h = 14) => new THREE.SphereGeometry(r, w, h);
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const ellip = (sx, sy, sz, m, x, y, z) => { const e = new THREE.Mesh(sph(1, 20, 14), m); e.scale.set(sx, sy, sz); e.position.set(x, y, z); return e; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function furTex(base, stripe, stripes) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  if (stripes) { g.fillStyle = stripe; for (let x = 0; x < 128; x += 16) { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 8, 40, x + 2, 70); g.lineTo(x + 7, 70); g.quadraticCurveTo(x + 13, 40, x + 6, 0); g.fill(); } }
  for (let i = 0; i < 1500; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.1)'; g.fillRect(Math.random() * 128, Math.random() * 128, 1, 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// generic four-legged animal (cat or dog)
function quadruped(kind) {
  const cat = kind === 'cat';
  const coats = cat
    ? [['#d9822b', '#a85a14', true], ['#2b2b2b', '#111', false], ['#8e8e8e', '#555', true], ['#f2efe9', '#ddd', false], ['#6b5544', '#3d2e22', true]]
    : [['#c8a165', '#9c7a45', false], ['#3b2a1f', '#1d140e', false], ['#f2efe9', '#222', false], ['#e0c07a', '#b8913c', false], ['#5a5a5a', '#333', false]];
  const [base, dark, striped] = pick(coats);
  const fur = new THREE.MeshPhysicalMaterial({ map: furTex(base, dark, striped), roughness: 0.95, sheen: 0.8, sheenColor: new THREE.Color('#ffffff') });
  const S = cat ? 1 : 1.25;
  const root = new THREE.Group(), rig = new THREE.Group(); root.add(rig); rig.scale.setScalar(S);
  const H = cat ? 0.85 : 0.95; // hip height
  rig.add(ellip(0.32, 0.3, 0.75, fur, 0, H, 0));
  rig.add(ellip(0.3, 0.32, 0.35, fur, 0, H + 0.05, 0.5));
  const head = new THREE.Group(); head.position.set(0, H + 0.42, 0.9); rig.add(head);
  head.add(ellip(0.28, 0.25, 0.27, fur, 0, 0, 0));
  const eyeM = new THREE.MeshPhysicalMaterial({ color: cat ? '#c5d34a' : '#3b2412', roughness: 0.05, clearcoat: 1 });
  if (cat) {
    head.add(ellip(0.13, 0.1, 0.12, fur, 0, -0.08, 0.22));
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 4), fur); ear.position.set(0.15 * s, 0.25, -0.02); ear.rotation.z = -0.25 * s; head.add(ear);
      const eye = ellip(0.06, 0.07, 0.03, eyeM, 0.11 * s, 0.04, 0.23); head.add(eye);
      const pupil = ellip(0.015, 0.055, 0.02, mat('#000'), 0.11 * s, 0.04, 0.255); head.add(pupil);
      for (let k = -1; k <= 1; k++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.002, 0.45, 3), mat('#fff')); w.rotation.z = PI / 2 + k * 0.15 * s; w.position.set(0.2 * s, -0.1 + k * 0.025, 0.28); head.add(w); }
    }
    const nose = new THREE.Mesh(sph(0.03), mat('#e88a9a')); nose.position.set(0, -0.04, 0.33); head.add(nose);
  } else {
    const muz = ellip(0.14, 0.12, 0.22, fur, 0, -0.08, 0.28); head.add(muz);
    const nose = new THREE.Mesh(sph(0.06), mat('#111', { roughness: 0.3 })); nose.position.set(0, -0.03, 0.5); head.add(nose);
    const tongue = ellip(0.05, 0.015, 0.08, mat('#e56b7d'), 0, -0.19, 0.38); head.add(tongue);
    for (const s of [-1, 1]) {
      const ear = ellip(0.08, 0.2, 0.05, mat(dark), 0.24 * s, -0.02, -0.02); ear.rotation.z = 0.3 * s; head.add(ear);
      const eye = new THREE.Mesh(sph(0.045), eyeM); eye.position.set(0.12 * s, 0.07, 0.22); head.add(eye);
    }
  }
  const legs = [];
  for (const [x, z] of [[0.18, 0.5], [-0.18, 0.5], [0.2, -0.5], [-0.2, -0.5]]) {
    const p = new THREE.Group(); p.position.set(x, H - 0.05, z); rig.add(p);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, H - 0.05, 10), fur); l.position.y = -(H - 0.05) / 2; p.add(l);
    const paw = ellip(0.08, 0.05, 0.1, fur, 0, -(H - 0.05), 0.03); p.add(paw);
    legs.push(p);
  }
  const tail = new THREE.Group(); tail.position.set(0, H + 0.1, -0.7); rig.add(tail);
  const tc = cat
    ? new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.3, -0.3), new THREE.Vector3(0, 0.75, -0.35), new THREE.Vector3(0.1, 1.0, -0.2)])
    : new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.25, -0.2), new THREE.Vector3(0, 0.45, -0.25)]);
  tail.add(new THREE.Mesh(new THREE.TubeGeometry(tc, 20, cat ? 0.06 : 0.08, 8), fur));
  if (!cat) { const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 20), mat(pick(['#e63946', '#3a86ff', '#2a9d8f']))); collar.position.set(0, H + 0.3, 0.72); collar.rotation.x = PI / 2 - 0.6; rig.add(collar); }
  // "!" when it spots you
  const alert = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.4, 8), mat('#ff1f1f', { emissive: '#ff0000', emissiveIntensity: 1 }));
  alert.rotation.x = PI; alert.position.y = (H + 1.1) * S; alert.visible = false; root.add(alert);
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { root, rig, head, legs, tail, alert, kind };
}

export const buildCat = () => quadruped('cat');
export const buildDog = () => quadruped('dog');

export function animateAnimal(a, t, move, chasing) {
  const sp = chasing ? 16 : 9, sw = Math.sin(t * sp) * 0.7 * move;
  a.legs[0].rotation.x = sw; a.legs[3].rotation.x = sw; a.legs[1].rotation.x = -sw; a.legs[2].rotation.x = -sw;
  a.rig.position.y = Math.abs(Math.sin(t * sp)) * 0.05 * move;
  a.tail.rotation.y = Math.sin(t * (a.kind === 'dog' ? 14 : 3)) * (a.kind === 'dog' ? 0.6 : 0.3);
  a.head.rotation.x = chasing ? 0.2 : Math.sin(t * 1.5) * 0.08;
  a.alert.visible = chasing; a.alert.position.y += (Math.sin(t * 8) * 0.004);
}

// ---- people ----
const SKIN = ['#f1c9a5', '#e0ac69', '#c68642', '#8d5524', '#ffdbac', '#a0673e'];
const SHIRTS = ['#e63946', '#457b9d', '#2a9d8f', '#f4a261', '#ffffff', '#264653', '#8338ec', '#ffb703', '#6c757d'];
const PANTS = ['#1d3557', '#343a40', '#6b4f3a', '#adb5bd', '#264653', '#111'];
const HAIR = ['#111', '#3b2416', '#7a4b26', '#d9b26f', '#888', '#b5472a'];

export function buildHuman() {
  const root = new THREE.Group(), rig = new THREE.Group(); root.add(rig);
  const skin = mat(pick(SKIN), { roughness: 0.6 }), shirt = mat(pick(SHIRTS)), pants = mat(pick(PANTS)), shoes = mat(pick(['#111', '#5a3b22', '#eee'])), hairM = mat(pick(HAIR), { roughness: 0.95 });
  const tall = 0.92 + Math.random() * 0.16; rig.scale.setScalar(tall);
  const limb = (r0, r1, len, m) => { const p = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, len, 12), m); c.position.y = -len / 2; p.add(c); return p; };
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const hip = limb(0.17, 0.14, 0.85, pants); hip.position.set(0.17 * s, 1.65, 0); rig.add(hip);
    const knee = limb(0.13, 0.11, 0.8, pants); knee.position.y = -0.85; hip.add(knee);
    const shoe = ellip(0.13, 0.08, 0.24, shoes, 0, -0.82, 0.08); knee.add(shoe);
    legs.push({ hip, knee });
    const sh = limb(0.11, 0.1, 0.62, shirt); sh.position.set(0.42 * s, 2.72, 0); sh.rotation.z = 0.08 * s; rig.add(sh);
    const fore = limb(0.09, 0.08, 0.55, skin); fore.position.y = -0.62; sh.add(fore);
    const hand = new THREE.Mesh(sph(0.09), skin); hand.position.y = -0.6; fore.add(hand);
    arms.push({ sh, fore });
  }
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.33, 0.7, 6, 16), shirt); torso.scale.set(1, 1, 0.65); torso.position.y = 2.3; rig.add(torso);
  const hips = ellip(0.33, 0.2, 0.22, pants, 0, 1.68, 0); rig.add(hips);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.2, 10), skin); neck.position.y = 2.9; rig.add(neck);
  const head = new THREE.Group(); head.position.y = 3.15; rig.add(head);
  head.add(ellip(0.21, 0.26, 0.23, skin, 0, 0, 0));
  for (const s of [-1, 1]) { const e = new THREE.Mesh(sph(0.025), mat('#1b1b1b')); e.position.set(0.08 * s, 0.03, 0.2); head.add(e); const ear = ellip(0.04, 0.06, 0.03, skin, 0.21 * s, 0, 0); head.add(ear); }
  const nose = ellip(0.03, 0.05, 0.04, skin, 0, -0.03, 0.23); head.add(nose);
  const style = Math.random();
  if (style < 0.4) head.add(new THREE.Mesh(new THREE.SphereGeometry(0.235, 18, 12, 0, PI * 2, 0, PI * 0.5), hairM));
  else if (style < 0.75) { const long = new THREE.Mesh(new THREE.SphereGeometry(0.245, 18, 12, PI * 0.75, PI * 1.5, 0, PI * 0.72), hairM); head.add(long); head.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 10, 0, PI * 2, 0, PI * 0.35), hairM)); }
  else { const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 10, 0, PI * 2, 0, PI * 0.45), mat(pick(SHIRTS))); head.add(cap); const brim = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.2), cap.material); brim.position.set(0, 0.06, 0.25); head.add(brim); }
  if (Math.random() < 0.3) { const bag = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.4, 0.35), mat(pick(['#6b4f3a', '#111', '#c1121f']))); bag.position.set(0.55, 1.8, 0); rig.add(bag); }
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { root, rig, legs, arms, head };
}

export function animateHuman(h, t, phase) {
  const p = t * 5.5 + phase, s = Math.sin(p);
  h.legs[0].hip.rotation.x = s * 0.45; h.legs[1].hip.rotation.x = -s * 0.45;
  h.legs[0].knee.rotation.x = Math.max(0, -Math.cos(p)) * 0.6; h.legs[1].knee.rotation.x = Math.max(0, Math.cos(p)) * 0.6;
  h.arms[0].sh.rotation.x = -s * 0.35; h.arms[1].sh.rotation.x = s * 0.35;
  h.arms[0].fore.rotation.x = -0.25; h.arms[1].fore.rotation.x = -0.25;
  h.rig.position.y = Math.abs(Math.cos(p)) * 0.05;
}
