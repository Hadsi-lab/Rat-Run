// Flying saucer trip to the cheese moon.
import * as THREE from 'three';
import { buildRat } from './rat.js';

export class Cutscene {
  constructor() {
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#05010f');
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 2000);
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#333355', 1.2));
    const sun = new THREE.DirectionalLight('#ffffff', 2); sun.position.set(5, 10, 8); this.scene.add(sun);
    const n = 1500, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) pos.set([(Math.random() - 0.5) * 200, (Math.random() - 0.5) * 200, -Math.random() * 600], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff', size: 0.6 })); this.scene.add(this.stars);
    // the cheese moon
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#ffd447'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#e2a91a';
    for (let i = 0; i < 30; i++) { x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, 5 + Math.random() * 16, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.moon = new THREE.Mesh(new THREE.SphereGeometry(40, 48, 32), new THREE.MeshStandardMaterial({ map: t, emissive: '#5a4300', emissiveIntensity: 0.4 }));
    this.scene.add(this.moon);
    // saucer
    this.ship = new THREE.Group(); this.scene.add(this.ship);
    const hull = new THREE.MeshStandardMaterial({ color: '#c9ced6', metalness: 0.7, roughness: 0.3 });
    this.ship.add(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.6, 0.6, 40), hull));
    const lights = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: '#fff', emissive: i % 2 ? '#ff4d6d' : '#4cc9f0', emissiveIntensity: 2 }));
      l.position.set(Math.cos(a) * 2.2, -0.05, Math.sin(a) * 2.2); this.ship.add(l); lights.push(l);
    }
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1.15, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#bde0fe', transparent: true, opacity: 0.35 }));
    this.dome.position.y = 0.3; this.ship.add(this.dome);
    this.lights = lights;
  }
  start(look, onDone) {
    if (this.rat) this.ship.remove(this.rat.root);
    this.rat = buildRat({ ...look, size: 1 }); this.rat.root.position.y = 0.3; this.rat.root.rotation.y = 0.3; this.ship.add(this.rat.root);
    this.rat.armL.rotation.z = 2.5; // waving
    this.t = 0; this.onDone = onDone; this.finished = false;
  }
  resize(w, h) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  skip() { if (!this.finished) { this.finished = true; this.onDone(); } }
  update(dt) {
    this.t += dt; const t = this.t;
    const p = this.stars.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { let z = p.getZ(i) + dt * (60 + t * 40); if (z > 20) z -= 620; p.setZ(i, z); }
    p.needsUpdate = true;
    this.ship.position.set(Math.sin(t * 1.3) * 0.4, Math.sin(t * 2) * 0.3, 0);
    this.ship.rotation.z = Math.sin(t * 1.3) * 0.15; this.ship.rotation.x = 0.15;
    this.lights.forEach((l, i) => { l.visible = (Math.floor(t * 8) + i) % 2 === 0; });
    this.rat.armL.rotation.z = 2.4 + Math.sin(t * 7) * 0.4;
    const k = Math.min(1, t / 6);
    this.moon.position.set(3, -1 - k * 9, -500 + k * 430);
    this.moon.rotation.y = t * 0.2;
    this.camera.position.set(Math.sin(t * 0.4) * 5, 2 + Math.sin(t * 0.5), 6.5);
    this.camera.lookAt(0, 0.5, 0);
    if (t > 6.5) this.skip();
  }
}
