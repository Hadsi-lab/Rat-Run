// The little movie: your rat climbs into a rocket, blasts off from Earth, flies through space
// and lands on the Cheese Moon.
import * as THREE from 'three';
import { buildRat, animateRat } from './rat.js';

const PI = Math.PI;
const m = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
const ease = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.max(0, Math.min(1, t));

function cheeseTex(size = 256, holes = 30) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
  x.fillStyle = '#ffd447'; x.fillRect(0, 0, size, size); x.fillStyle = '#e2a91a';
  for (let i = 0; i < holes; i++) { x.beginPath(); x.arc(Math.random() * size, Math.random() * size, 4 + Math.random() * size / 16, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

function buildRocket() {
  const g = new THREE.Group();
  const white = m('#f4f4f2', { metalness: 0.3, roughness: 0.35 }), red = m('#e63946', { roughness: 0.4 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 4.2, 28), white); body.position.y = 2.6; g.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2, 28), red); nose.position.y = 5.7; g.add(nose);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.13, 1.13, 0.3, 28), red); band.position.y = 1.2; g.add(band);
  for (let i = 0; i < 3; i++) { // fins
    const a = (i / 3) * PI * 2, s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(1.2, -0.6); s.lineTo(1.2, 0.3); s.lineTo(0, 2); s.closePath();
    const fin = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }), red);
    fin.position.set(Math.cos(a) * 1.05, 0.6, Math.sin(a) * 1.05); fin.rotation.y = -a; g.add(fin);
  }
  // round window with the rat peeking out
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.09, 10, 24), m('#9aa3ad', { metalness: 0.8 })); rim.position.set(0, 3.4, 1.12); g.add(rim);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), new THREE.MeshPhysicalMaterial({ color: '#bde0fe', transparent: true, opacity: 0.35, roughness: 0.05 })); glass.position.set(0, 3.4, 1.13); g.add(glass);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.4, 0.1), m('#c9ced6', { metalness: 0.5 })); door.position.set(0, 1.9, 1.17); g.add(door);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.85, 0.6, 20), m('#555', { metalness: 0.7 })); nozzle.position.y = 0.2; g.add(nozzle);
  // flame
  const flame = new THREE.Group(); flame.position.y = -0.2; g.add(flame);
  const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.75, 3, 16), new THREE.MeshBasicMaterial({ color: '#ff9f1c', transparent: true, opacity: 0.9 })); f1.rotation.x = PI; f1.position.y = -1.5; flame.add(f1);
  const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2, 16), new THREE.MeshBasicMaterial({ color: '#fff3b0' })); f2.rotation.x = PI; f2.position.y = -1.0; flame.add(f2);
  flame.visible = false;
  // landing legs
  for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + PI / 3, leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 6), m('#9aa3ad', { metalness: 0.7 })); leg.position.set(Math.cos(a) * 1.3, 0.4, Math.sin(a) * 1.3); leg.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); g.add(leg); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { g, flame, door };
}

export class Cutscene {
  constructor() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 3000);
    this.hemi = new THREE.HemisphereLight('#ffffff', '#556644', 1.2); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#ffffff', 2.2); this.sun.position.set(10, 20, 12); this.scene.add(this.sun);

    // --- the launch pad on Earth ---
    this.earthSet = new THREE.Group(); this.scene.add(this.earthSet);
    const grass = new THREE.Mesh(new THREE.CircleGeometry(200, 48), m('#5f9e4a', { roughness: 1 })); grass.rotation.x = -PI / 2; this.earthSet.add(grass);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.4, 0.6, 32), m('#9c968c')); pad.position.y = 0.3; this.earthSet.add(pad);
    const tower = new THREE.Group(); tower.position.set(-3.2, 0, -1.5); this.earthSet.add(tower);
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 1.2), m('#c1121f')); b.position.y = 0.6 + i * 1.3; tower.add(b); }
    for (const [x, z] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7.8, 6), m('#c1121f')); p.position.set(x, 3.9, z); tower.add(p); }
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 3.4), m('#9aa3ad', { metalness: 0.5 })); ramp.position.set(0, 1.0, 2.8); ramp.rotation.x = 0.42; this.earthSet.add(ramp);
    for (let i = 0; i < 14; i++) { // city skyline in the distance
      const h = 6 + Math.random() * 22, b = new THREE.Mesh(new THREE.BoxGeometry(6, h, 6), m(['#c9d6df', '#e8d2a6', '#9aa5ae'][i % 3])); b.position.set(-70 + i * 11, h / 2, -60 - Math.random() * 20); this.earthSet.add(b);
    }
    // smoke puffs for take-off
    this.smoke = [];
    for (let i = 0; i < 26; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: '#e9ecef', transparent: true, opacity: 0, roughness: 1 })); this.earthSet.add(s); this.smoke.push({ s, a: Math.random() * PI * 2, sp: 2 + Math.random() * 4 }); }

    // --- space ---
    this.spaceSet = new THREE.Group(); this.scene.add(this.spaceSet);
    const n = 1800, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) pos.set([(Math.random() - 0.5) * 400, (Math.random() - 0.5) * 400, (Math.random() - 0.5) * 400], i * 3);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 0.8 })); this.spaceSet.add(this.stars);
    const ec = document.createElement('canvas'); ec.width = 256; ec.height = 128; const eg = ec.getContext('2d');
    eg.fillStyle = '#2b6cd4'; eg.fillRect(0, 0, 256, 128); eg.fillStyle = '#3fa34d';
    for (let i = 0; i < 14; i++) { eg.beginPath(); eg.ellipse(Math.random() * 256, 20 + Math.random() * 88, 10 + Math.random() * 25, 6 + Math.random() * 15, Math.random() * 3, 0, 7); eg.fill(); }
    const et = new THREE.CanvasTexture(ec); et.colorSpace = THREE.SRGBColorSpace;
    this.earth = new THREE.Mesh(new THREE.SphereGeometry(40, 40, 30), new THREE.MeshStandardMaterial({ map: et, emissive: '#10306a', emissiveIntensity: 0.4 })); this.spaceSet.add(this.earth);
    this.moon = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 36), new THREE.MeshStandardMaterial({ map: cheeseTex(), emissive: '#5a4300', emissiveIntensity: 0.35 })); this.spaceSet.add(this.moon);

    // --- landing on the moon ---
    this.moonSet = new THREE.Group(); this.scene.add(this.moonSet);
    const mt = cheeseTex(256, 40); mt.repeat.set(12, 12);
    const moonGround = new THREE.Mesh(new THREE.CircleGeometry(300, 48), new THREE.MeshStandardMaterial({ map: mt, roughness: 0.8 })); moonGround.rotation.x = -PI / 2; this.moonSet.add(moonGround);
    const wedgeT = cheeseTex(128, 12);
    for (let i = 0; i < 9; i++) { const r = 3 + Math.random() * 5, h = 2 + Math.random() * 4, wd = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 3), new THREE.MeshStandardMaterial({ map: wedgeT })); wd.position.set((Math.random() - 0.5) * 80, h / 2, -15 - Math.random() * 60); wd.rotation.y = Math.random() * 6; this.moonSet.add(wd); }
    const moonStars = new THREE.Points(sg, this.stars.material); this.moonSet.add(moonStars);
    this.dust = [];
    for (let i = 0; i < 20; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshStandardMaterial({ color: '#f2d06b', transparent: true, opacity: 0 })); this.moonSet.add(d); this.dust.push({ d, a: Math.random() * PI * 2, sp: 1 + Math.random() * 3 }); }

    const r = buildRocket(); this.rocket = r.g; this.flame = r.flame; this.door = r.door; this.scene.add(this.rocket);
    this.caption = null;
  }

  start(look, onDone) {
    if (this.rat) { this.scene.remove(this.rat.root); }
    if (this.peek) { this.rocket.remove(this.peek.root); }
    this.rat = buildRat({ ...look, size: 1 }); this.scene.add(this.rat.root);
    this.peek = buildRat({ ...look, size: 0.9, acc: { head: look.acc?.head || null } }); this.peek.root.position.set(0, 2.9, 0.75); this.peek.root.visible = false; this.rocket.add(this.peek.root);
    this.t = 0; this.onDone = onDone; this.finished = false;
    this.caption = document.querySelector('#cutscene .cut-text');
  }
  resize(w, h) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  skip() { if (!this.finished) { this.finished = true; this.onDone(); } }
  say(text) { if (this.caption && this.caption.dataset.t !== text) { this.caption.dataset.t = text; this.caption.innerHTML = `${text}<small>tap to skip</small>`; } }

  update(dt) {
    this.t += dt; const t = this.t, rk = this.rocket, cam = this.camera, rat = this.rat;
    const show = (earth, space, moon) => { this.earthSet.visible = earth; this.spaceSet.visible = space; this.moonSet.visible = moon; };
    this.flame.children.forEach((f) => { f.scale.y = 0.8 + Math.random() * 0.5; });
    if (t < 4) {
      // 1) the rat runs up the ramp and climbs in
      show(true, false, false); this.scene.background = new THREE.Color('#8fd3ff'); this.scene.fog = new THREE.Fog('#cdeeff', 60, 220);
      rk.position.set(0, 0.6, 0); rk.rotation.set(0, 0, 0); this.flame.visible = false; this.door.visible = true;
      const k = clamp01(t / 3.2), run = ease(k);
      rat.root.visible = k < 1; this.peek.root.visible = k >= 1;
      rat.root.position.set(0, run < 0.55 ? 0.6 : 0.6 + (run - 0.55) / 0.45 * 1.2, 9 - run * 7.6);
      rat.root.rotation.y = PI;
      animateRat(rat, t, k < 1 ? 1 : 0, false);
      cam.position.set(9, 3.5, 9); cam.lookAt(0, 2.5, 2);
      this.say(t < 2.2 ? 'All aboard for the Cheese Moon!' : 'Climbing in…');
    } else if (t < 7.5) {
      // 2) countdown and blast off
      show(true, false, false); rat.root.visible = false; this.peek.root.visible = true; this.door.visible = true;
      const k = t - 4;
      this.say(k < 0.8 ? '3…' : k < 1.6 ? '2…' : k < 2.2 ? '1…' : 'BLAST OFF! 🚀');
      const up = Math.max(0, k - 2.2);
      this.flame.visible = k > 1.8;
      rk.position.set(Math.sin(t * 40) * 0.03 * (k > 1.8 ? 1 : 0), 0.6 + up * up * 6, 0);
      this.smoke.forEach((s, i) => { const age = Math.max(0, k - 1.8 - i * 0.03); s.s.material.opacity = age > 0 ? Math.max(0, 0.85 - age * 0.25) : 0; s.s.position.set(Math.cos(s.a) * age * s.sp, 0.8 + age * 0.4, Math.sin(s.a) * age * s.sp); s.s.scale.setScalar(1 + age * 1.5); });
      cam.position.set(14, 4 + up * 3, 14); cam.lookAt(0, Math.max(3, rk.position.y), 0);
      this.peek.legFL.rotation.x = -1.6 + Math.sin(t * 7) * 0.5; // waving a front paw
    } else if (t < 11.5) {
      // 3) flying through space past the Earth
      show(false, true, false); this.scene.background = new THREE.Color('#05010f'); this.scene.fog = null;
      const k = (t - 7.5) / 4;
      this.flame.visible = true;
      rk.position.set(0, 0, 0); rk.rotation.set(-PI / 2 + Math.sin(t * 1.3) * 0.08, 0, Math.sin(t) * 0.15);
      this.earth.position.set(-30, -30, 60 + k * 140); this.earth.rotation.y = t * 0.1;
      this.moon.position.set(25, 10, -420 + k * 220); this.moon.rotation.y = t * 0.05;
      const p = this.stars.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) { let z = p.getZ(i) + dt * 120; if (z > 200) z -= 400; p.setZ(i, z); }
      p.needsUpdate = true;
      cam.position.set(6 + Math.sin(t * 0.4) * 2, 2.5, 5); cam.lookAt(0, 0, -2);
      this.peek.legFL.rotation.x = -1.6 + Math.sin(t * 7) * 0.5; // waving a front paw
      this.say(k < 0.5 ? 'Bye bye, Earth! 👋' : 'Next stop: the Cheese Moon 🧀🌕');
    } else if (t < 15.5) {
      // 4) touchdown, then the rat hops out
      show(false, false, true); this.scene.background = new THREE.Color('#05010f');
      const k = clamp01((t - 11.5) / 2.2), land = ease(k);
      rk.rotation.set(0, 0, 0); rk.position.set(0, 0.6 + (1 - land) * 30, 0);
      this.flame.visible = k < 1;
      this.dust.forEach((d, i) => { const age = Math.max(0, t - 13.3 - i * 0.02); d.d.material.opacity = age > 0 ? Math.max(0, 0.8 - age * 0.4) : 0; d.d.position.set(Math.cos(d.a) * age * d.sp * 2, 0.4 + age * 0.3, Math.sin(d.a) * age * d.sp * 2); d.d.scale.setScalar(1 + age); });
      const out = clamp01((t - 13.8) / 1.2);
      this.door.visible = out <= 0; this.peek.root.visible = out <= 0;
      rat.root.visible = out > 0;
      rat.root.position.set(0, 0.6 + Math.sin(out * PI) * 1.2, 1.4 + out * 4);
      rat.root.rotation.y = 0;
      animateRat(rat, t, out < 1 ? 1 : 0, out > 0 && out < 1, { wave: out >= 1 });
      cam.position.set(10, 4 + (1 - land) * 10, 12); cam.lookAt(0, 2 + (1 - land) * 18, 0);
      this.say(k < 1 ? 'Landing…' : 'Touchdown! The Cheese Moon! 🌕');
    } else this.skip();
  }
}
