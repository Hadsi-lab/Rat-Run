// The playable part: running around a city, collecting cheese, finding the key, escaping the chef.
import * as THREE from 'three';
import { buildCity, buildMoon } from './world.js';
import { buildRat, animateRat } from './rat.js';
import { buildChef, animateChef } from './chef.js';
import { state, save, itemOn, gearObj } from './state.js';
import { LEVELS } from './items.js';
import { readInput, resetInput } from './input.js';
import * as audio from './audio.js';

const GRAV = 24, JUMP = 8, SPEED = 6.5, R = 0.35, STEP = 0.4;
const CHEF_R = 0.7, CHEF_WALK = 3, CHEF_RUN = 5.3, CHEF_SEE = 17, CHEF_SEE_DUCK = 5, CHEF_REACH = 1.2;
const COOLDOWN = { magnet: 14, sniffer: 8, bait: 12 };

function disposeTree(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) { if (m.map) m.map.dispose(); m.dispose(); }
  });
}

export class Game {
  constructor(hooks) {
    this.hooks = hooks; // { onCheese, onKey, onCaught, hud, toast }
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 900);
    this.ray = new THREE.Raycaster();
    this.hemi = new THREE.HemisphereLight('#ffffff', '#666655', 1.1);
    this.sun = new THREE.DirectionalLight('#fff4e0', 1.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -35, right: 35, top: 35, bottom: -35, near: 1, far: 140 });
    this.sun.shadow.bias = -0.0005;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.paused = false; this.running = false; this.pov = false;
  }

  start(idx) {
    this.stop();
    const L = LEVELS[idx]; this.idx = idx; this.level = L;
    this.hasKey = !L.moon && idx === state.unlocked;
    const w = L.moon ? buildMoon() : buildCity(L, idx, this.hasKey);
    this.world = w; this.scene.add(w.group);
    this.scene.background = new THREE.Color(w.sky);
    this.scene.fog = w.fog ? new THREE.Fog(w.fog, 60, 200) : null;
    this.hemi.intensity = w.moon ? 0.7 : 1.1;
    this.hemi.color.set(w.moon ? '#c8c8ff' : '#ffffff');
    this.sun.intensity = w.moon ? 2.2 : 1.8;
    for (const c of w.cheeses) c.home = { pos: c.mesh.position.clone(), baseY: c.baseY };
    this.item = itemOn();
    this.rat = buildRat(state.look, gearObj());
    this.scene.add(this.rat.root);
    if (L.chef && w.chefSpawn) {
      this.chef = { model: buildChef(L.chef), pos: new THREE.Vector3(), mode: 'patrol', node: null, prev: null, t: 0, stuck: 0, high: 0, side: 0 };
      this.scene.add(this.chef.model.root);
    }
    this.total = w.cheeses.length;
    this.resetCity(true);
    this.running = true; this.paused = false;
    this.hooks.hud({ level: L, item: this.item, hasKey: this.hasKey, moonLeft: L.moon ? this.total : null });
  }

  // back to the start of the city (when the chef catches you)
  resetCity(first = false) {
    const w = this.world;
    if (!first) {
      for (const c of w.cheeses) { c.alive = true; c.mesh.visible = true; c.mesh.position.copy(c.home.pos); c.baseY = c.home.baseY; }
    }
    this.pos = w.spawn.clone(); this.vy = 0; this.onGround = true;
    this.facing = w.spawnYaw; this.camYaw = w.spawnYaw; this.camPitch = 0.42;
    this.fuel = 1; this.t = 0; this.done = false; this.moveAmt = 0;
    this.got = 0; this.cityCheese = 0; this.duck = false; this.riding = false;
    this.magnetT = 0; this.sniffT = 0; this.cool = 0; this.removeBait();
    this.setRiding(false);
    if (this.chef) {
      const n = w.chefSpawn; this.chef.pos.set(n.x, 0, n.z); this.chef.node = n; this.chef.prev = null;
      this.chef.mode = 'patrol'; this.chef.stuck = 0; this.chef.high = 0;
    }
    resetInput();
  }

  // the chef got you: lose everything from this city
  caught() {
    const lost = Math.min(state.cheese, this.cityCheese);
    state.cheese -= lost; save();
    this.resetCity();
    return lost;
  }

  stop() {
    if (this.world) { this.scene.remove(this.world.group); disposeTree(this.world.group); this.world = null; }
    if (this.rat) { this.scene.remove(this.rat.root); disposeTree(this.rat.root); this.rat = null; }
    if (this.chef) { this.scene.remove(this.chef.model.root); disposeTree(this.chef.model.root); this.chef = null; }
    this.removeBait();
    this.running = false;
  }

  resize(w, h) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }

  setRiding(on) {
    this.riding = on;
    const r = this.rat; if (!r || !r.board) return;
    r.board.visible = on; r.baseY = on ? 0.13 * (state.look.size || 1) : 0;
  }
  removeBait() { if (this.bait) { this.scene.remove(this.bait.mesh); this.bait = null; } }
  dropBait() {
    const g = new THREE.Group();
    const wedge = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 3), new THREE.MeshStandardMaterial({ color: '#c9e265', emissive: '#6a8f00', emissiveIntensity: 0.4 }));
    wedge.position.y = 0.2; g.add(wedge);
    for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 6, 12, Math.PI), new THREE.MeshBasicMaterial({ color: '#7cb518' })); s.position.set((i - 1) * 0.25, 0.7 + i * 0.1, 0); g.add(s); }
    g.position.set(this.pos.x, this.groundAt(this.pos.x, this.pos.z, this.pos.y, R), this.pos.z);
    this.scene.add(g); this.bait = { mesh: g, t: 7 };
    if (this.chef && this.chef.pos.distanceTo(g.position) < 45) this.chef.mode = 'bait';
  }

  // ---- collision helpers ----
  blocked(x, z, y, r = R, h = this.duck ? 0.6 : 1.1) {
    for (const c of this.world.colliders) {
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ && y < c.top - STEP && y + h > c.bottom) return true;
    }
    return false;
  }
  groundAt(x, z, y, r = R) {
    let g = 0; const rr = r * 0.6;
    for (const c of this.world.colliders) {
      if (c.top <= y + STEP && c.top > g && x + rr > c.minX && x - rr < c.maxX && z + rr > c.minZ && z - rr < c.maxZ) g = c.top;
    }
    return g;
  }
  ceilingAt(x, z, y, h) {
    let ceil = Infinity;
    for (const c of this.world.colliders) {
      if (c.bottom > 0.2 && c.bottom >= y + h - 0.3 && c.bottom < ceil && x + R > c.minX && x - R < c.maxX && z + R > c.minZ && z - R < c.maxZ) ceil = c.bottom;
    }
    return ceil;
  }

  useItem(inp) {
    const it = this.item; if (!it || this.cool > 0) return;
    if (it === 'skateboard') { this.setRiding(!this.riding); this.duck = false; audio.click(); }
    else if (it === 'springs') { if (this.onGround) { this.vy = JUMP * 1.6; this.onGround = false; this.duck = false; audio.jump(); } }
    else if (it === 'magnet') { this.magnetT = 8; this.cool = COOLDOWN.magnet; audio.buy(); }
    else if (it === 'sniffer') {
      if (!this.hasKey) { this.hooks.toast(this.level.moon ? 'No keys on the moon!' : 'You already found the key here. Go to your newest city!'); return; }
      this.sniffT = 6; this.cool = COOLDOWN.sniffer; audio.click();
    }
    else if (it === 'bait') { if (this.chef) { this.removeBait(); this.dropBait(); this.cool = COOLDOWN.bait; audio.click(); } else this.hooks.toast('No chef here!'); }
  }

  update(dt) {
    if (!this.running || this.paused) return;
    dt = Math.min(dt, 0.05); this.t += dt;
    const w = this.world, p = this.pos, inp = readInput();
    this.cool = Math.max(0, this.cool - dt); this.magnetT = Math.max(0, this.magnetT - dt); this.sniffT = Math.max(0, this.sniffT - dt);

    if (inp.povPressed) this.pov = !this.pov;
    if (inp.duckPressed) { this.duck = !this.duck; if (this.duck) this.setRiding(false); }
    if (inp.itemPressed) this.useItem(inp);

    // camera turning
    this.camYaw -= inp.lx * 2.6 * dt + inp.dragX * 0.006;
    this.camPitch = Math.max(0.08, Math.min(1.2, this.camPitch + inp.ly * 1.3 * dt + inp.dragY * 0.004));

    // movement relative to the camera
    const fx = Math.sin(this.camYaw), fz = Math.cos(this.camYaw);
    const rx = -Math.cos(this.camYaw), rz = Math.sin(this.camYaw);
    const amt = Math.min(1, Math.hypot(inp.mx, inp.my));
    let vx = (fx * -inp.my + rx * inp.mx), vz = (fz * -inp.my + rz * inp.mx);
    const speed = SPEED * (this.riding ? 1.7 : 1) * (this.duck ? 0.5 : 1);
    vx *= speed; vz *= speed;
    this.moveAmt += (amt - this.moveAmt) * Math.min(1, dt * 10);
    if (this.pov) this.facing = this.camYaw;
    else if (amt > 0.05) {
      let d = Math.atan2(vx, vz) - this.facing; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.facing += d * Math.min(1, dt * 14);
    }
    const nx = p.x + vx * dt; if (!this.blocked(nx, p.z, p.y)) p.x = nx;
    const nz = p.z + vz * dt; if (!this.blocked(p.x, nz, p.y)) p.z = nz;
    if (w.moon) { const d = Math.hypot(p.x, p.z); if (d > w.radius) { p.x *= w.radius / d; p.z *= w.radius / d; } }

    // jumping, gravity, jetpack
    const g = GRAV * w.gravity;
    let thrust = false;
    if (inp.jumpPressed) {
      if (this.duck) this.duck = false;
      else if (this.onGround) { this.vy = JUMP; this.onGround = false; audio.jump(); }
    }
    const wantJet = this.item === 'jetpack' && inp.itemHeld;
    if (wantJet && this.fuel > 0 && this.vy < 2.5) {
      if (this.onGround) { this.onGround = false; this.vy = Math.max(this.vy, 1); }
      this.vy += (g + 16) * dt; this.fuel = Math.max(0, this.fuel - dt * 0.28); thrust = true; audio.jet();
    }
    this.vy -= g * dt;
    const H = this.duck ? 0.6 : 1.1;
    const prevY = p.y; p.y += this.vy * dt;
    const ceil = this.ceilingAt(p.x, p.z, prevY, H);
    if (p.y + H > ceil) { p.y = ceil - H; if (this.vy > 0) this.vy = 0; }
    const ground = this.groundAt(p.x, p.z, Math.max(p.y, prevY));
    if (p.y <= ground) { p.y = ground; this.vy = 0; this.onGround = true; }
    else if (p.y - ground > 0.05) this.onGround = false;
    if (this.onGround && !thrust) this.fuel = Math.min(1, this.fuel + dt * 0.5);

    // rat model
    const r = this.rat, s = state.look.size || 1;
    r.root.position.copy(p); r.root.rotation.y = this.facing;
    animateRat(r, this.t, this.duck ? this.moveAmt * 0.5 : this.moveAmt, !this.onGround, { thrust });
    if (this.duck) { r.rig.scale.set(s * 1.12, s * 0.6, s * 1.12); r.rig.rotation.x = 0.25; } else r.rig.scale.setScalar(s);
    r.root.visible = !this.pov;

    // cheese!
    const magnet = this.magnetT > 0;
    for (const c of w.cheeses) {
      if (!c.alive) continue;
      const m = c.mesh;
      m.rotation.y += dt * 2;
      m.position.y = c.baseY + Math.sin(this.t * 3 + c.phase) * 0.12;
      const dx = p.x - m.position.x, dz = p.z - m.position.z, dy = p.y + 0.5 - m.position.y;
      const d2 = dx * dx + dz * dz;
      if (magnet && d2 < 64 && Math.abs(dy) < 5) { m.position.x += dx * dt * 6; m.position.z += dz * dt * 6; c.baseY += dy * dt * 6; }
      if (d2 < 0.9 && Math.abs(dy) < 1.2) {
        c.alive = false; m.visible = false; this.got++; this.cityCheese += c.value;
        state.cheese += c.value; save();
        c.value > 1 ? audio.bigCoin() : audio.coin();
        this.hooks.onCheese(c.value, this.total - this.got);
      }
    }
    for (const f of w.anim) f(this.t);

    // the key
    let sniff = null;
    if (w.key && !this.done) {
      const k = w.key; k.mesh.rotation.y += dt * 2; k.mesh.position.y = k.pos.y + Math.sin(this.t * 2) * 0.15;
      k.glow.scale.setScalar(1 + Math.sin(this.t * 4) * 0.15);
      const dist = Math.hypot(p.x - k.pos.x, p.z - k.pos.z), dy = Math.abs(p.y + 0.5 - k.pos.y);
      if (this.sniffT > 0) sniff = dist;
      if (dist < 1.2 && dy < 1.6) { this.done = true; k.mesh.visible = false; audio.keyFound(); this.hooks.onKey(this.idx); }
    }

    // bait
    if (this.bait) { this.bait.t -= dt; this.bait.mesh.rotation.y += dt; if (this.bait.t <= 0) { this.removeBait(); if (this.chef?.mode === 'bait') this.chef.mode = 'patrol'; } }

    // the chef
    let chasing = false;
    if (this.chef && !this.done) chasing = this.updateChef(dt);

    this.hooks.hud({
      fuel: this.item === 'jetpack' ? this.fuel : null, sniff, chasing,
      itemState: { riding: this.riding, cool: this.cool, max: COOLDOWN[this.item] || 1, magnet: this.magnetT },
      duck: this.duck, pov: this.pov,
    });

    // shadows follow the rat
    this.sun.position.set(p.x + 25, p.y + 45, p.z + 18); this.sun.target.position.copy(p);

    // camera
    if (this.pov) {
      const eye = new THREE.Vector3(p.x, p.y + (this.duck ? 0.55 : 1.15) * s, p.z);
      const pitch = -(this.camPitch - 0.42) * 1.2;
      this.camera.position.copy(eye).addScaledVector(new THREE.Vector3(fx, 0, fz), 0.25 * s);
      this.camera.lookAt(eye.x + fx * Math.cos(pitch) * 10, eye.y + Math.sin(pitch) * 10, eye.z + fz * Math.cos(pitch) * 10);
    } else {
      const target = new THREE.Vector3(p.x, p.y + 1.0 * s * (this.duck ? 0.6 : 1), p.z);
      const cp = Math.cos(this.camPitch), dir = new THREE.Vector3(-fx * cp, Math.sin(this.camPitch), -fz * cp);
      let dist = 5.8;
      this.ray.set(target, dir); this.ray.far = dist;
      const hit = this.ray.intersectObjects(w.blockers, false)[0];
      if (hit) dist = Math.max(0.8, hit.distance - 0.3);
      this.camera.position.copy(target).addScaledVector(dir, dist);
      this.camera.lookAt(target);
    }
  }

  // ---- evil chef AI: walks the streets, chases you when he sees you ----
  updateChef(dt) {
    const c = this.chef, w = this.world, p = this.pos, cp = c.pos;
    const dist = Math.hypot(p.x - cp.x, p.z - cp.z);
    const sees = dist < (this.duck ? CHEF_SEE_DUCK : CHEF_SEE);
    const reachable = p.y < CHEF_REACH;
    let target = null, speed = CHEF_WALK;

    if (c.mode === 'bait' && this.bait) { target = this.bait.mesh.position; speed = CHEF_RUN; }
    else if (c.mode === 'chase') {
      c.high = reachable ? 0 : c.high + dt;
      if (dist > 26 || (this.duck && dist > 6) || c.high > 3) { c.mode = 'patrol'; c.node = this.nearestNode(cp); c.prev = null; }
      else { target = p; speed = CHEF_RUN; }
    } else if (sees && reachable && c.mode !== 'bait') {
      c.mode = 'chase'; c.high = 0; audio.chefAlert(); target = p; speed = CHEF_RUN;
    }
    if (!target) {
      if (!c.node) c.node = this.nearestNode(cp);
      if (Math.hypot(c.node.x - cp.x, c.node.z - cp.z) < 1) {
        const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([da, db]) => w.nodeAt(c.node.a + da, c.node.b + db)).filter((n) => n && n !== c.prev);
        c.prev = c.node; c.node = opts[Math.floor(Math.random() * opts.length)];
      }
      target = c.node;
    }

    // move with simple sliding collision; sidestep when stuck
    let dx = target.x - cp.x, dz = target.z - cp.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    if (c.side > 0) { c.side -= dt; const t = dx; dx = -dz * c.sideDir; dz = t * c.sideDir; }
    const step = speed * dt, ox = cp.x, oz = cp.z;
    if (d > 0.6) {
      if (!this.blocked(cp.x + dx * step, cp.z, cp.y, CHEF_R, 2.6)) cp.x += dx * step;
      if (!this.blocked(cp.x, cp.z + dz * step, cp.y, CHEF_R, 2.6)) cp.z += dz * step;
    }
    const moved = Math.hypot(cp.x - ox, cp.z - oz);
    cp.y = this.groundAt(cp.x, cp.z, cp.y, CHEF_R);
    if (d > 0.6 && moved < step * 0.3) {
      c.stuck += dt;
      if (c.stuck > 0.4) { c.stuck = 0; c.side = 0.7; c.sideDir = Math.random() < 0.5 ? 1 : -1; if (c.mode === 'patrol') { c.prev = c.node; c.node = this.nearestNode(cp); } }
    } else c.stuck = 0;

    const m = c.model;
    m.root.position.copy(cp);
    if (moved > 0.001) { const yaw = Math.atan2(cp.x - ox, cp.z - oz); let dd = yaw - m.root.rotation.y; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); m.root.rotation.y += dd * Math.min(1, dt * 10); }
    animateChef(m, this.t, Math.min(1, moved / (step || 1)), c.mode === 'chase');

    // caught!
    if (c.mode === 'chase' && dist < 1.15 && reachable) {
      this.paused = true; audio.caught();
      this.hooks.onCaught();
    }
    return c.mode === 'chase';
  }

  nearestNode(pos) {
    let best = null, bd = Infinity;
    for (const n of this.world.nodes) { const d = Math.hypot(n.x - pos.x, n.z - pos.z); if (d < bd) { bd = d; best = n; } }
    return best;
  }
}
