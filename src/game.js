// The playable part: running around a city, collecting cheese, finding the key.
import * as THREE from 'three';
import { buildCity, buildMoon } from './world.js';
import { buildRat, animateRat } from './rat.js';
import { state, save, gearOn } from './state.js';
import { LEVELS } from './items.js';
import { readInput, resetInput } from './input.js';
import * as audio from './audio.js';

const GRAV = 24, JUMP = 8, SPEED = 6.5, R = 0.35, H = 1.1, STEP = 0.4;

function disposeTree(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) { if (m.map) m.map.dispose(); m.dispose(); }
  });
}

export class Game {
  constructor(hooks) {
    this.hooks = hooks; // { onCheese, onKey, onMessage, hud }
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
    this.paused = false; this.running = false;
  }

  start(idx) {
    this.stop();
    const L = LEVELS[idx]; this.idx = idx; this.level = L;
    const w = L.moon ? buildMoon() : buildCity(L, idx);
    this.world = w; this.scene.add(w.group);
    this.scene.background = new THREE.Color(w.sky);
    this.scene.fog = w.fog ? new THREE.Fog(w.fog, 60, 200) : null;
    this.hemi.intensity = w.moon ? 0.7 : 1.1;
    this.hemi.color.set(w.moon ? '#c8c8ff' : '#ffffff');
    this.sun.intensity = w.moon ? 2.2 : 1.8;
    this.gear = { skateboard: gearOn('skateboard'), jetpack: gearOn('jetpack'), springs: gearOn('springs'), magnet: gearOn('magnet'), sniffer: gearOn('sniffer') };
    this.rat = buildRat(state.look, this.gear);
    this.scene.add(this.rat.root);
    this.pos = w.spawn.clone(); this.vy = 0; this.onGround = true;
    this.facing = w.spawnYaw; this.camYaw = w.spawnYaw; this.camPitch = 0.42;
    this.fuel = 1; this.t = 0; this.done = false; this.running = true; this.paused = false; this.moveAmt = 0;
    this.total = w.cheeses.length; this.got = 0;
    resetInput();
    this.hooks.hud({ level: L, gear: this.gear, fuel: this.fuel, moonLeft: L.moon ? this.total : null });
  }

  stop() {
    if (this.world) { this.scene.remove(this.world.group); disposeTree(this.world.group); this.world = null; }
    if (this.rat) { this.scene.remove(this.rat.root); disposeTree(this.rat.root); this.rat = null; }
    this.running = false;
  }

  resize(w, h) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }

  // ---- collision helpers ----
  blocked(x, z, y) {
    for (const c of this.world.colliders) {
      if (x + R > c.minX && x - R < c.maxX && z + R > c.minZ && z - R < c.maxZ && y < c.top - STEP && y + H > c.bottom) return true;
    }
    return false;
  }
  groundAt(x, z, y) {
    let g = 0; const r = R * 0.6;
    for (const c of this.world.colliders) {
      if (c.top <= y + STEP && c.top > g && x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) g = c.top;
    }
    return g;
  }
  ceilingAt(x, z, y) {
    let ceil = Infinity;
    for (const c of this.world.colliders) {
      if (c.bottom > 0.2 && c.bottom >= y + H - 0.3 && c.bottom < ceil && x + R > c.minX && x - R < c.maxX && z + R > c.minZ && z - R < c.maxZ) ceil = c.bottom;
    }
    return ceil;
  }

  update(dt) {
    if (!this.running || this.paused) return;
    dt = Math.min(dt, 0.05); this.t += dt;
    const w = this.world, p = this.pos, inp = readInput();

    // camera turning
    this.camYaw -= inp.lx * 2.6 * dt + inp.dragX * 0.006;
    this.camPitch = Math.max(0.08, Math.min(1.2, this.camPitch + inp.ly * 1.3 * dt + inp.dragY * 0.004));

    // movement relative to the camera
    const fx = Math.sin(this.camYaw), fz = Math.cos(this.camYaw);
    const rx = -Math.cos(this.camYaw), rz = Math.sin(this.camYaw);
    const amt = Math.min(1, Math.hypot(inp.mx, inp.my));
    let vx = (fx * -inp.my + rx * inp.mx), vz = (fz * -inp.my + rz * inp.mx);
    const speed = SPEED * (this.gear.skateboard ? 1.7 : 1);
    vx *= speed; vz *= speed;
    this.moveAmt += (amt - this.moveAmt) * Math.min(1, dt * 10);
    if (amt > 0.05) {
      const target = Math.atan2(vx, vz);
      let d = target - this.facing; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.facing += d * Math.min(1, dt * 14);
    }
    const nx = p.x + vx * dt; if (!this.blocked(nx, p.z, p.y)) p.x = nx;
    const nz = p.z + vz * dt; if (!this.blocked(p.x, nz, p.y)) p.z = nz;
    if (w.moon) { const d = Math.hypot(p.x, p.z); if (d > w.radius) { p.x *= w.radius / d; p.z *= w.radius / d; } }

    // jumping, gravity, jetpack
    const g = GRAV * w.gravity;
    let thrust = false;
    if (inp.jumpPressed && this.onGround) { this.vy = JUMP * (this.gear.springs ? 1.3 : 1); this.onGround = false; audio.jump(); }
    else if (this.gear.jetpack && inp.jumpHeld && !this.onGround && this.fuel > 0 && this.vy < 2.5) {
      this.vy += (g + 16) * dt; this.fuel = Math.max(0, this.fuel - dt * 0.28); thrust = true; audio.jet();
    }
    this.vy -= g * dt;
    const prevY = p.y; p.y += this.vy * dt;
    const ceil = this.ceilingAt(p.x, p.z, prevY);
    if (p.y + H > ceil) { p.y = ceil - H; if (this.vy > 0) this.vy = 0; }
    const ground = this.groundAt(p.x, p.z, Math.max(p.y, prevY));
    if (p.y <= ground) { p.y = ground; this.vy = 0; this.onGround = true; }
    else if (p.y - ground > 0.05) this.onGround = false;
    if (this.onGround) this.fuel = Math.min(1, this.fuel + dt * 0.5);

    // rat model
    const r = this.rat;
    r.root.position.copy(p); r.root.rotation.y = this.facing;
    animateRat(r, this.t, this.moveAmt, !this.onGround, { thrust });

    // cheese!
    for (const c of w.cheeses) {
      if (!c.alive) continue;
      const m = c.mesh;
      m.rotation.y += dt * 2;
      m.position.y = c.baseY + Math.sin(this.t * 3 + c.phase) * 0.12;
      const dx = p.x - m.position.x, dz = p.z - m.position.z, dy = p.y + 0.5 - m.position.y;
      const d2 = dx * dx + dz * dz;
      if (this.gear.magnet && d2 < 36 && Math.abs(dy) < 4) {
        m.position.x += dx * dt * 6; m.position.z += dz * dt * 6; c.baseY += dy * dt * 6;
      }
      if (d2 < 0.9 && Math.abs(dy) < 1.2) {
        c.alive = false; m.visible = false; this.got++;
        state.cheese += c.value; save();
        c.value > 1 ? audio.bigCoin() : audio.coin();
        this.hooks.onCheese(c.value, this.total - this.got);
      }
    }
    for (const f of w.anim) f(this.t);

    // the key
    if (w.key && !this.done) {
      const k = w.key; k.mesh.rotation.y += dt * 2; k.mesh.position.y = k.pos.y + Math.sin(this.t * 2) * 0.15;
      k.glow.scale.setScalar(1 + Math.sin(this.t * 4) * 0.15);
      const dist = Math.hypot(p.x - k.pos.x, p.z - k.pos.z), dy = Math.abs(p.y + 0.5 - k.pos.y);
      if (this.gear.sniffer) this.hooks.hud({ sniff: dist });
      if (dist < 1.2 && dy < 1.6) {
        this.done = true; k.mesh.visible = false; audio.keyFound(); this.hooks.onKey(this.idx);
      }
    }
    if (this.gear.jetpack) this.hooks.hud({ fuel: this.fuel });

    // shadows follow the rat
    this.sun.position.set(p.x + 25, p.y + 45, p.z + 18); this.sun.target.position.copy(p);

    // third-person camera that doesn't go through walls
    const target = new THREE.Vector3(p.x, p.y + 1.0 * (state.look.size || 1), p.z);
    const cp = Math.cos(this.camPitch), dir = new THREE.Vector3(-Math.sin(this.camYaw) * cp, Math.sin(this.camPitch), -Math.cos(this.camYaw) * cp);
    let dist = 5.8;
    this.ray.set(target, dir); this.ray.far = dist;
    const hit = this.ray.intersectObjects(w.blockers, false)[0];
    if (hit) dist = Math.max(0.8, hit.distance - 0.3);
    this.camera.position.copy(target).addScaledVector(dir, dist);
    this.camera.lookAt(target);
  }
}
