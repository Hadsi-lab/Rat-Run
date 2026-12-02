// The map: a spinning Earth you swipe to rotate, with your cities on it.
import * as THREE from 'three';
import { LEVELS, MOON } from './items.js';

// Rough continent outlines as [longitude, latitude] points.
const LAND = [
  [[-168, 66], [-162, 70], [-140, 70], [-125, 72], [-95, 75], [-80, 73], [-65, 62], [-55, 52], [-66, 45], [-70, 42], [-76, 35], [-81, 31], [-80, 26], [-82, 25], [-84, 30], [-90, 29], [-97, 27], [-97, 22], [-92, 18], [-87, 21], [-88, 15], [-83, 9], [-79, 8], [-86, 12], [-92, 14], [-105, 20], [-110, 24], [-114, 30], [-117, 33], [-121, 36], [-124, 41], [-124, 48], [-130, 55], [-140, 60], [-152, 58], [-158, 56], [-165, 60]],
  [[-45, 60], [-55, 65], [-60, 76], [-70, 78], [-60, 82], [-30, 83], [-20, 75], [-22, 70], [-40, 65]],
  [[-80, 8], [-72, 12], [-62, 10], [-52, 5], [-50, 0], [-35, -5], [-35, -10], [-40, -22], [-48, -26], [-53, -34], [-58, -38], [-65, -42], [-68, -50], [-70, -55], [-75, -50], [-73, -40], [-71, -30], [-70, -18], [-76, -14], [-81, -5], [-80, 0], [-78, 7]],
  [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [-1, 49], [2, 51], [5, 53], [8, 54], [8, 57], [5, 58], [5, 62], [10, 64], [15, 69], [25, 71], [30, 70], [40, 67], [45, 68], [60, 69], [60, 55], [50, 45], [40, 47], [36, 45], [30, 46], [28, 41], [23, 40], [22, 37], [20, 40], [19, 42], [13, 45], [12, 44], [16, 41], [18, 40], [16, 38], [12, 38], [10, 44], [7, 44], [3, 43], [0, 39], [-2, 37], [-6, 36]],
  [[-17, 21], [-13, 28], [-6, 36], [10, 37], [11, 33], [20, 31], [32, 31], [35, 28], [43, 12], [51, 12], [45, 2], [40, -10], [40, -15], [35, -24], [33, -28], [27, -34], [19, -35], [17, -29], [12, -17], [13, -8], [9, -1], [9, 4], [4, 6], [-8, 4], [-13, 8], [-17, 13]],
  [[26, 40], [36, 36], [35, 32], [43, 13], [52, 16], [57, 22], [58, 25], [50, 30], [48, 30], [57, 26], [62, 25], [67, 24], [73, 20], [77, 8], [80, 15], [87, 22], [92, 21], [98, 16], [98, 8], [103, 1], [104, 10], [109, 12], [106, 21], [110, 21], [117, 23], [122, 30], [121, 37], [118, 39], [122, 40], [125, 39], [129, 35], [130, 42], [136, 44], [141, 48], [140, 53], [135, 55], [142, 59], [155, 59], [163, 60], [170, 65], [180, 67], [180, 72], [140, 74], [113, 74], [100, 78], [80, 73], [70, 70], [60, 69], [60, 55], [50, 45], [40, 47], [36, 45], [40, 42]],
  [[130, 31], [132, 34], [136, 34], [140, 35], [141, 38], [142, 41], [140, 41], [139, 38], [137, 37], [133, 35], [130, 33]],
  [[140, 42], [145, 43], [143, 45], [141, 45]],
  [[114, -22], [114, -34], [118, -35], [124, -33], [130, -31], [135, -35], [138, -34], [140, -38], [146, -39], [150, -37], [153, -31], [153, -25], [146, -19], [142, -11], [136, -12], [135, -15], [130, -12], [125, -14], [122, -18]],
  [[145, -41], [148, -41], [147, -43.5], [145, -42]],
  [[109, 1], [117, 7], [119, 1], [116, -4], [110, -3]], [[95, 5], [106, -6], [104, -6], [95, 2]], [[131, -1], [141, -3], [150, -10], [141, -9], [137, -5]],
  [[-5, 50], [1, 51], [2, 53], [-2, 57], [-5, 58], [-6, 56], [-3, 54], [-5, 52]], [[-10, 52], [-6, 52], [-6, 55], [-10, 54]],
  [[172, -34], [178, -38], [175, -41], [172, -41]], [[173, -41], [174, -42], [170, -46], [167, -46]],
  [[44, -12], [50, -15], [47, -25], [43, -22]], [[-24, 64], [-14, 64], [-14, 66], [-22, 66.5]],
];

function earthTexture() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d');
  const X = (lon) => ((lon + 180) / 360) * 2048, Y = (lat) => ((90 - lat) / 180) * 1024;
  const sea = g.createLinearGradient(0, 0, 0, 1024); sea.addColorStop(0, '#2d6cc0'); sea.addColorStop(0.5, '#3f8fe0'); sea.addColorStop(1, '#2d6cc0');
  g.fillStyle = sea; g.fillRect(0, 0, 2048, 1024);
  g.lineJoin = 'round';
  for (const poly of LAND) {
    g.beginPath(); poly.forEach(([lo, la], i) => (i ? g.lineTo(X(lo), Y(la)) : g.moveTo(X(lo), Y(la)))); g.closePath();
    g.fillStyle = '#5bbf5a'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#2f7d3a'; g.stroke();
  }
  // deserts & snow
  g.fillStyle = 'rgba(233, 196, 106, 0.8)';
  for (const [lo, la, rx, ry] of [[15, 23, 140, 50], [45, 25, 50, 30], [130, -25, 70, 35]]) { g.beginPath(); g.ellipse(X(lo), Y(la), rx, ry, 0, 0, 7); g.fill(); }
  g.fillStyle = '#f4f8ff'; g.fillRect(0, Y(-68), 2048, 1024); g.fillRect(0, 0, 2048, Y(80));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

const toVec = (lat, lon, r) => {
  const a = THREE.MathUtils.degToRad(lat), o = THREE.MathUtils.degToRad(lon);
  return new THREE.Vector3(Math.cos(a) * Math.cos(o) * r, Math.sin(a) * r, -Math.cos(a) * Math.sin(o) * r);
};

export class Globe {
  constructor(labelsEl, onPick) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    this.camera.position.set(0, 0, 7.2);
    this.scene.add(new THREE.AmbientLight('#ffffff', 1.2));
    const sun = new THREE.DirectionalLight('#ffffff', 1.6); sun.position.set(3, 2, 5); this.scene.add(sun);
    this.tilt = new THREE.Group(); this.scene.add(this.tilt);
    this.spin = new THREE.Group(); this.tilt.add(this.spin);
    this.earth = new THREE.Mesh(new THREE.SphereGeometry(2, 64, 48), new THREE.MeshStandardMaterial({ map: earthTexture(), roughness: 0.9 }));
    this.spin.add(this.earth);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(2.12, 48, 32), new THREE.MeshBasicMaterial({ color: '#9fd8ff', transparent: true, opacity: 0.18, side: THREE.BackSide }));
    this.scene.add(glow);
    this.moon = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 16), new THREE.MeshStandardMaterial({ color: '#ffd447', emissive: '#6b4f00', emissiveIntensity: 0.5 }));
    this.scene.add(this.moon);

    this.labelsEl = labelsEl; this.onPick = onPick; this.markers = [];
    LEVELS.forEach((L, i) => {
      if (L.moon) return;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshStandardMaterial({ color: '#888' }));
      m.position.copy(toVec(L.lat, L.lon, 2.02)); this.spin.add(m);
      this.markers.push({ i, m, L });
    });
    this.markers.push({ i: MOON, m: this.moon, L: LEVELS[MOON] });
    this.vel = 0; this.rotY = 0; this.rotX = 0.3; this.drag = null;
  }

  // build the clickable labels; greyed = locked
  refresh(unlocked) {
    this.labelsEl.innerHTML = '';
    for (const mk of this.markers) {
      const open = mk.i <= unlocked, isKey = mk.i === unlocked;
      const b = document.createElement('button');
      b.className = `city-label ${open ? 'open' : 'locked'} ${isKey ? 'key' : ''} ${mk.i % 2 ? 'below' : ''}`;
      b.innerHTML = `${open ? (isKey ? '🔑 ' : '') : '🔒 '}${mk.L.city}`;
      b.disabled = !open;
      b.addEventListener('click', (e) => { e.stopPropagation(); if (open) this.onPick(mk.i); });
      this.labelsEl.appendChild(b); mk.el = b; mk.prio = isKey ? 3 : open ? 2 : 1;
      if (mk.m !== this.moon) mk.m.material.color.set(open ? (isKey ? '#ff3b3b' : '#ffd447') : '#8a8a8a');
    }
    // face the newest city
    const L = LEVELS[Math.min(unlocked, MOON - 1)];
    this.rotY = -Math.PI / 2 - THREE.MathUtils.degToRad(L.lon); this.rotX = THREE.MathUtils.degToRad(L.lat) * 0.7; this.vel = 0;
  }

  bind(el) {
    el.addEventListener('pointerdown', (e) => { this.drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; el.setPointerCapture(e.pointerId); this.vel = 0; });
    el.addEventListener('pointermove', (e) => {
      if (!this.drag || e.pointerId !== this.drag.id) return;
      const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
      this.rotY += dx * 0.008; this.vel = dx * 0.008; this.rotX = Math.max(-1, Math.min(1, this.rotX + dy * 0.005));
      this.drag.x = e.clientX; this.drag.y = e.clientY;
    });
    const end = () => { this.drag = null; };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }

  render(renderer, rect, dt, t) {
    if (!this.drag) { this.rotY += this.vel; this.vel *= 0.94; }
    this.spin.rotation.y = this.rotY; this.tilt.rotation.x = this.rotX;
    this.moon.position.set(Math.cos(t * 0.2) * 3.3, 1.1, Math.sin(t * 0.2) * 3.3 - 0.5);
    this.camera.aspect = rect.width / rect.height;
    this.camera.position.z = 7.2 / Math.min(1, this.camera.aspect * 0.95); // keep the whole Earth on narrow phones
    this.camera.updateProjectionMatrix();
    this.scene.updateMatrixWorld();
    // position the labels over the markers, hide ones on the far side
    const v = new THREE.Vector3(), camDir = new THREE.Vector3();
    for (const mk of this.markers) {
      if (!mk.el) continue;
      mk.m.getWorldPosition(v);
      const facing = mk.m === this.moon ? v.z > -1 : v.clone().normalize().dot(camDir.copy(this.camera.position).normalize()) > 0.15;
      v.project(this.camera);
      mk.vis = facing; mk.sx = (v.x * 0.5 + 0.5) * rect.width; mk.sy = (-v.y * 0.5 + 0.5) * rect.height;
    }
    // don't let labels pile up: the key city wins, then unlocked cities, then locked ones
    const placed = [];
    const order = this.markers.filter((mk) => mk.el).sort((a, b) => (b.prio || 0) - (a.prio || 0));
    for (const mk of order) {
      const w2 = mk.el.offsetWidth / 2 || 40, h = mk.el.offsetHeight || 20, below = mk.el.classList.contains('below');
      const y0 = below ? mk.sy + h * 0.5 : mk.sy - h * 1.5;
      const clash = placed.some((r) => Math.abs(r.x - mk.sx) < r.w + w2 + 2 && Math.abs(r.y - y0) < h + 1);
      const show = mk.vis && !clash;
      mk.el.style.display = show ? '' : 'none';
      if (show) { placed.push({ x: mk.sx, y: y0, w: w2 }); mk.el.style.left = `${mk.sx}px`; mk.el.style.top = `${mk.sy}px`; }
    }
    renderer.render(this.scene, this.camera);
  }
}
