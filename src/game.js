// The playable part: running around a city, collecting cheese, finding the key,
// escaping the chef and cats, dodging dogs, feet and traffic.
import * as THREE from 'three';
import { buildCity, buildMoon } from './world.js';
import { buildRat, animateRat } from './rat.js';
import { buildChef, animateChef } from './chef.js';
import { buildCat, buildDog, buildHuman, animateAnimal, animateHuman } from './animals.js';
import { state, save, itemOn, gearObj } from './state.js';
import { keeperLook, randomRatLook, SQUEAKS } from './ratfolk.js';
import { LEVELS, GEAR } from './items.js';
import { readInput, resetInput } from './input.js';
import * as audio from './audio.js';

const GRAV = 24, JUMP = 8, SPEED = 6.5, R = 0.33, STEP = 0.4;
const COOLDOWN = { magnet: 14, sniffer: 8, bait: 12 };
// how each enemy behaves
const KINDS = {
  chef: { walk: 3, run: 5.3, see: 17, seeDuck: 5, reach: 1.2, chaseFor: Infinity, harmful: true, r: 0.7, h: 2.6, catchDist: 1.15 },
  cat:  { walk: 2.4, run: 6.0, see: 12, seeDuck: 3.5, reach: 1.2, chaseFor: 6, harmful: true, r: 0.45, h: 1.2, catchDist: 1.0 },
  cook: { walk: 2, run: 4.6, see: 9, seeDuck: 3, reach: 1.25, chaseFor: 6, harmful: true, r: 0.6, h: 2.6, catchDist: 1.1 },
  dog:  { walk: 3, run: 6.3, see: 14, seeDuck: 4, reach: 1.2, chaseFor: 8, harmful: false, r: 0.55, h: 1.4, catchDist: 1.1 },
};

export const PHONE = matchMedia('(pointer: coarse)').matches;
function disposeTree(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) {
      if (m.userData.keep) continue;
      for (const k of ['map', 'emissiveMap']) { const t = m[k]; if (t && !t.userData.keep) { t.dispose(); if (t.image && t.image.getContext) { t.image.width = 0; t.image.height = 0; } } }
      m.dispose();
    }
  });
}

export class Game {
  constructor(hooks) {
    this.hooks = hooks; // { onCheese, onKey, onCaught, onHurt, hud, toast }
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.05, 1500);
    this.ray = new THREE.Raycaster();
    this.hemi = new THREE.HemisphereLight('#dfeeff', '#5a5040', 0.9);
    this.sun = new THREE.DirectionalLight('#fff1dc', 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(PHONE ? 1024 : 2048, PHONE ? 1024 : 2048);
    Object.assign(this.sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 160 });
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.02;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.paused = false; this.running = false; this.pov = false;
    this.enemies = []; this.people = []; this.rats = []; this.keeper = null; this.shopMode = false;
  }

  // arrive = { side: 'east'|'west', z } when walking in through a border
  start(idx, arrive = null) {
    this.stop();
    const L = LEVELS[idx]; this.idx = idx; this.level = L;
    this.hasKey = !L.moon && idx === state.unlocked;
    // cities in the same country are joined by a border: east side to the next city, west side back to the previous one
    const borders = [];
    if (LEVELS[idx + 1] && !LEVELS[idx + 1].moon && LEVELS[idx + 1].country === L.country) borders.push({ side: 'east', to: idx + 1, name: LEVELS[idx + 1].city, open: state.unlocked >= idx + 1 });
    if (LEVELS[idx - 1] && LEVELS[idx - 1].country === L.country) borders.push({ side: 'west', to: idx - 1, name: LEVELS[idx - 1].city, open: true });
    const w = L.moon ? buildMoon() : buildCity(L, idx, this.hasKey, borders);
    this.world = w; this.scene.add(w.group);
    this.scene.background = new THREE.Color(w.moon ? w.sky : w.fog);
    this.scene.fog = w.fog ? new THREE.Fog(w.fog, 70, 230) : null;
    this.hemi.intensity = w.moon ? 0.6 : 0.9;
    this.sun.intensity = w.moon ? 2.4 : 2.6;
    for (const c of w.cheeses) c.home = { pos: c.mesh.position.clone(), baseY: c.baseY };
    this.item = itemOn();
    this.rat = buildRat(state.look, gearObj());
    this.scene.add(this.rat.root);
    // enemies: the chef, two cats, two dogs
    if (L.chef && w.nodes) {
      const far = (min) => { const ok = w.nodes.filter((n) => Math.hypot(n.x - w.spawn.x, n.z - w.spawn.z) > min); return ok[Math.floor(Math.random() * ok.length)]; };
      const add = (kind, model, node) => { this.enemies.push({ kind, P: KINDS[kind], model, home: node, pos: new THREE.Vector3(), mode: 'patrol', node: null, prev: null, stuck: 0, high: 0, side: 0, chaseT: 0, bored: 0 }); this.scene.add(model.root); };
      add('chef', buildChef(L.chef), w.chefSpawn);
      for (let i = 0; i < 2; i++) add('cat', buildCat(), far(35));
      for (let i = 0; i < 2; i++) add('dog', buildDog(), far(30));
    }
    // cooks in kitchens, pet cats in houses: they stay in their own room
    for (const room of w.interiors) {
      if (!room.enemy) continue;
      const model = room.enemy === 'cook' ? buildChef('lyon') : buildCat();
      if (room.enemy === 'cook') model.root.scale.setScalar(0.9);
      this.enemies.push({ kind: room.enemy, P: KINDS[room.enemy], model, home: room.patrol[0], patrol: room.patrol, pi: 0, room, pos: new THREE.Vector3(), mode: 'patrol', stuck: 0, high: 0, side: 0, chaseT: 0, bored: 0 });
      this.scene.add(model.root);
    }
    // the shopkeeper behind his stall
    if (w.shop) {
      this.keeper = buildRat(keeperLook(L.moon ? 'moon' : L.id));
      this.keeper.root.position.set(w.shop.keeperX, w.shop.keeperY, w.shop.keeperZ); this.keeper.root.rotation.y = Math.PI;
      this.scene.add(this.keeper.root);
      // the gear for sale, laid out on the counter
      this.shopItems = [];
      GEAR.forEach((g, i) => {
        const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
        x.font = '96px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(g.icon, 64, 70);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t })); sp.scale.set(0.55, 0.55, 1);
        sp.position.set(w.shop.x - 2.1 + i * 0.84, w.shop.y + 1.3, w.shop.z - 0.4); sp.userData.gear = g.id;
        this.scene.add(sp); this.shopItems.push(sp);
      });
    }
    // other rats hanging out around town: some scurry about, some just chill
    const loops = w.walkLoops;
    for (let i = 0; i < 10; i++) {
      const model = buildRat(randomRatLook()); this.scene.add(model.root);
      const runner = i % 2 === 0;
      const r = { model, runner, wave: 0, bumpT: 0, pause: 0, phase: Math.random() * 6 };
      if (loops.length) {
        r.loop = i < 2 && w.shop ? { cx: w.shop.x, cz: w.shop.z + 2, r: 6.5 } : loops[Math.floor(Math.random() * loops.length)];
        r.u = Math.random() * r.loop.r * 8; r.dir = Math.random() < 0.5 ? 1 : -1; r.speed = runner ? 3 + Math.random() * 2.5 : 0;
      } else { const a = Math.random() * Math.PI * 2, d = 6 + Math.random() * 40; r.home = new THREE.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d); r.speed = runner ? 2.5 : 0; r.u = 0; }
      r.yaw = Math.random() * Math.PI * 2;
      this.rats.push(r);
    }
    // people walking the footpaths
    for (let i = 0; i < (w.walkLoops.length ? 12 : 0); i++) {
      const loop = w.walkLoops[Math.floor(Math.random() * w.walkLoops.length)];
      const h = buildHuman(); this.scene.add(h.root);
      this.people.push({ model: h, loop, u: Math.random() * loop.r * 8, dir: Math.random() < 0.5 ? 1 : -1, speed: 1.8 + Math.random() * 0.8, phase: Math.random() * 6 });
    }
    this.total = w.cheeses.length;
    this.resetCity(true);
    this.crossing = false;
    if (arrive) { // step in from the edge you came through, facing into the city
      const sx = arrive.side === 'east' ? 1 : -1, H = w.cityHalf;
      let z = Math.max(-H + 3, Math.min(H - 3, arrive.z)), x = sx * (H - 3);
      for (let i = 0; i < 40 && w.solid(x, z, 0.5); i++) z += (i % 2 ? -1 : 1) * (i + 1) * 0.8;
      this.pos.set(x, 0, z); this.facing = this.camYaw = sx > 0 ? -Math.PI / 2 : Math.PI / 2; this.inv = 2;
    }
    this.running = true; this.paused = false;
    this.hooks.hud({ level: L, item: this.item, hasKey: this.hasKey, moonLeft: L.moon ? this.total : null });
  }

  // back to the start of the city (when the chef or a cat catches you)
  resetCity(first = false) {
    const w = this.world;
    if (!first) for (const c of w.cheeses) { c.alive = true; c.mesh.visible = true; c.mesh.position.copy(c.home.pos); c.baseY = c.home.baseY; }
    this.pos = w.spawn.clone(); this.vy = 0; this.onGround = true;
    this.facing = w.spawnYaw; this.camYaw = w.spawnYaw; this.camPitch = 0.38;
    this.fuel = 1; this.t = 0; this.done = false; this.moveAmt = 0;
    this.got = 0; this.cityCheese = 0; this.duck = false; this.riding = false;
    this.magnetT = 0; this.sniffT = 0; this.cool = 0; this.inv = 0; this.stun = 0; this.squashT = 0; this.push = new THREE.Vector2();
    this.removeBait(); this.setRiding(false);
    this.room = null;
    for (const e of this.enemies) { e.pi = 0; e.pos.set(e.home.x, 0, e.home.z); e.node = e.patrol ? null : e.home; e.prev = null; e.mode = 'patrol'; e.stuck = 0; e.high = 0; e.chaseT = 0; e.bored = 0; }
    resetInput();
  }

  // the chef or a cat got you: lose everything from this city
  caught() {
    const lost = Math.min(state.cheese, this.cityCheese);
    state.cheese -= lost; save();
    this.resetCity();
    return lost;
  }

  // bumped by a car, a person or a dog: no cheese lost, just knocked onto your back for a moment
  knockOver(msg, sound) {
    this.inv = 2.6; this.stun = 1.3; this.squashT = 1.3; this.duck = false; this.setRiding(false);
    audio[sound]?.();
    this.hooks.onHurt(msg);
  }

  stop() {
    if (this.world) { this.scene.remove(this.world.group); disposeTree(this.world.group); this.world = null; }
    if (this.rat) { this.scene.remove(this.rat.root); disposeTree(this.rat.root); this.rat = null; }
    for (const e of this.enemies) { this.scene.remove(e.model.root); disposeTree(e.model.root); }
    for (const p of this.people) { this.scene.remove(p.model.root); disposeTree(p.model.root); }
    for (const r of this.rats) { this.scene.remove(r.model.root); disposeTree(r.model.root); }
    if (this.keeper) { this.scene.remove(this.keeper.root); disposeTree(this.keeper.root); this.keeper = null; }
    for (const sp of this.shopItems || []) { this.scene.remove(sp); sp.material.map.dispose(); sp.material.dispose(); }
    this.shopItems = []; this.shopMode = false;
    this.enemies = []; this.people = []; this.rats = [];
    this.removeBait();
    this.running = false;
  }

  // key picked up but we stay in this city: the border to the next city opens
  keyTaken() {
    this.done = false; this.hasKey = false; this.sniffT = 0;
    if (this.world.key) { this.world.key.mesh.removeFromParent(); this.world.key = null; }
    for (const b of this.world.borders) if (b.side === 'east') b.setOpen(true, true);
  }

  get chef() { return this.enemies.find((e) => e.kind === 'chef'); }

  resize(w, h) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }

  setRiding(on) {
    this.riding = on;
    const r = this.rat; if (!r || !r.board) return;
    r.board.visible = on; r.baseY = on ? 0.12 * (state.look.size || 1) : 0;
  }
  removeBait() { if (this.bait) { this.scene.remove(this.bait.mesh); this.bait = null; } }
  dropBait() {
    const g = new THREE.Group();
    const wedge = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 3), new THREE.MeshStandardMaterial({ color: '#c9e265', emissive: '#6a8f00', emissiveIntensity: 0.4 }));
    wedge.position.y = 0.17; g.add(wedge);
    for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 12, Math.PI), new THREE.MeshBasicMaterial({ color: '#7cb518' })); s.position.set((i - 1) * 0.22, 0.6 + i * 0.1, 0); g.add(s); }
    g.position.set(this.pos.x, this.groundAt(this.pos.x, this.pos.z, this.pos.y, R), this.pos.z);
    this.scene.add(g); this.bait = { mesh: g, t: 7 };
    for (const e of this.enemies) if (e.pos.distanceTo(g.position) < 45) e.mode = 'bait';
  }

  // ---- collision helpers ----
  blocked(x, z, y, r = R, h = this.duck ? 0.4 : 0.6) {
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

  useItem() {
    const it = this.item; if (!it || this.cool > 0) return;
    if (it === 'skateboard') { this.setRiding(!this.riding); this.duck = false; audio.click(); }
    else if (it === 'springs') { if (this.onGround) { this.vy = JUMP * 1.6; this.onGround = false; this.duck = false; audio.jump(); } }
    else if (it === 'magnet') { this.magnetT = 8; this.cool = COOLDOWN.magnet; audio.buy(); }
    else if (it === 'sniffer') {
      if (!this.hasKey) { this.hooks.toast(this.level.moon ? 'No keys on the moon!' : 'You already found the key here. Go to your newest city!'); return; }
      this.sniffT = 6; this.cool = COOLDOWN.sniffer; audio.click();
    }
    else if (it === 'bait') { if (this.enemies.length) { this.removeBait(); this.dropBait(); this.cool = COOLDOWN.bait; audio.click(); } else this.hooks.toast('Nobody to trick here!'); }
  }

  // ---- the shop: stand at the counter facing the shopkeeper ----
  enterShop(walkedUp = false) {
    const sh = this.world?.shop; if (!sh || this.shopMode) return false;
    this.shopReturn = walkedUp ? { pos: new THREE.Vector3(sh.standX, sh.y, sh.standZ - 2.6), facing: Math.PI, camYaw: Math.PI } : { pos: this.pos.clone(), facing: this.facing, camYaw: this.camYaw };
    this.pos.set(sh.standX, sh.y, sh.standZ); this.vy = 0; this.facing = 0; this.duck = false; this.setRiding(false);
    this.shopMode = true; this.keeperWave = 1.5; resetInput();
    return true;
  }
  leaveShop() {
    if (!this.shopMode) return;
    const r = this.shopReturn; this.pos.copy(r.pos); this.facing = r.facing; this.camYaw = r.camYaw; this.camPitch = 0.38;
    this.shopMode = false; this.inv = 1.5; this.shopCool = 2; resetInput();
  }
  // tapping something on the counter: which item was it?
  pickShopItem(nx, ny) {
    if (!this.shopMode || !this.shopItems?.length) return null;
    this.ray.setFromCamera(new THREE.Vector2(nx, ny), this.camera); this.ray.far = 50;
    const hit = this.ray.intersectObjects(this.shopItems, false)[0];
    return hit ? hit.object.userData.gear : null;
  }
  animateFolk(dt) {
    const w = this.world, p = this.pos;
    if (this.keeper) {
      this.keeperWave = Math.max(0, (this.keeperWave || 0) - dt);
      const k = this.keeper; animateRat(k, this.t, 0, false);
      k.pivot.rotation.x = -1.15; // standing up on his back legs behind the counter
      k.legFL.rotation.x = -0.7 + Math.sin(this.t * 2) * 0.15; k.legFR.rotation.x = this.keeperWave > 0 ? -2.0 + Math.sin(this.t * 9) * 0.4 : -0.7 - Math.sin(this.t * 2) * 0.15;
      k.legHL.rotation.x = k.legHR.rotation.x = 1.05;
      k.head.rotation.x = 0.85; k.head.rotation.y = Math.sin(this.t * 0.8) * 0.25;
    }
    for (const it of this.shopItems || []) it.position.y = w.shop.y + 1.3 + Math.sin(this.t * 2 + it.position.x) * 0.05;
    for (const r of this.rats) {
      const m = r.model; let move = 0;
      r.pause = Math.max(0, r.pause - dt); r.wave = Math.max(0, r.wave - dt); r.bumpT = Math.max(0, r.bumpT - dt);
      if (r.loop) {
        if (r.speed && !r.pause) {
          const lp = r.loop, P = lp.r * 8; r.u = (r.u + r.dir * r.speed * dt + P) % P; move = 1;
          if (Math.random() < dt * 0.15) r.pause = 1 + Math.random() * 2;            // stop for a sniff now and then
        }
        const lp = r.loop, side = Math.floor(r.u / (lp.r * 2)), f = (r.u % (lp.r * 2)) - lp.r;
        const [x, z, yaw] = [[lp.cx + f, lp.cz - lp.r, Math.PI / 2], [lp.cx + lp.r, lp.cz + f, 0], [lp.cx - f, lp.cz + lp.r, -Math.PI / 2], [lp.cx - lp.r, lp.cz - f, Math.PI]][side];
        m.root.position.set(x, 0.15, z); if (r.speed) m.root.rotation.y = r.dir > 0 ? yaw : yaw + Math.PI; else m.root.rotation.y = r.yaw;
      } else {
        if (r.speed && !r.pause) { r.u += dt * 0.4; move = 1; m.root.position.set(r.home.x + Math.cos(r.u) * 6, 0, r.home.z + Math.sin(r.u) * 6); m.root.rotation.y = -r.u; }
        else if (!r.speed) { m.root.position.copy(r.home); m.root.rotation.y = r.yaw; }
      }
      const near = Math.abs(m.root.position.x - p.x) < 45 && Math.abs(m.root.position.z - p.z) < 45;
      m.root.visible = near;
      if (!near) continue;
      animateRat(m, this.t + r.phase, move, false, { wave: !r.speed || r.wave > 0 });
      // bump into them for a friendly hello
      const dx = p.x - m.root.position.x, dz = p.z - m.root.position.z, d = Math.hypot(dx, dz);
      if (!this.shopMode && d < 0.75 && Math.abs(p.y - m.root.position.y) < 0.8) {
        if (r.bumpT <= 0) { r.bumpT = 4; r.wave = 2; r.pause = 2; this.hooks.toast(SQUEAKS[Math.floor(Math.random() * SQUEAKS.length)]); audio.squeak?.(); }
        const k = (0.75 - d) / (d || 1); p.x += dx * k; p.z += dz * k;
      }
    }
  }

  update(dt) {
    if (!this.running || this.paused) return;
    dt = Math.min(dt, 0.05); this.t += dt;
    const w = this.world, p = this.pos, inp = readInput(), s = state.look.size || 1;
    if (this.shopMode) {
      // at the counter: the rat waits, the shopkeeper chats, the camera looks over your shoulder at him
      const r = this.rat; r.root.position.copy(p); r.root.rotation.y = 0; r.root.visible = true; r.rig.scale.setScalar(s);
      animateRat(r, this.t, 0, false);
      this.animateFolk(dt); for (const f of w.anim) f(this.t);
      const sh = w.shop;
      this.camera.position.set(sh.standX + 0.9, sh.y + 2.5, sh.standZ - 3.4);
      this.camera.lookAt(sh.keeperX, sh.y + 1.75, sh.keeperZ - 0.4);
      this.sun.position.set(p.x + 30, p.y + 55, p.z + 20); this.sun.target.position.copy(p);
      return;
    }
    this.shopCool = Math.max(0, (this.shopCool || 0) - dt);
    this.cool = Math.max(0, this.cool - dt); this.magnetT = Math.max(0, this.magnetT - dt); this.sniffT = Math.max(0, this.sniffT - dt);
    this.inv = Math.max(0, this.inv - dt); this.stun = Math.max(0, this.stun - dt); this.squashT = Math.max(0, this.squashT - dt);

    if (inp.povPressed) this.pov = !this.pov;
    if (inp.duckPressed) { this.duck = !this.duck; if (this.duck) this.setRiding(false); }
    if (inp.itemPressed && this.stun <= 0) this.useItem();

    // camera turning
    this.camYaw -= inp.lx * 2.6 * dt + inp.dragX * 0.006;
    this.camPitch = Math.max(0.05, Math.min(1.2, this.camPitch + inp.ly * 1.3 * dt + inp.dragY * 0.004));

    // movement relative to the camera
    const fx = Math.sin(this.camYaw), fz = Math.cos(this.camYaw);
    const rx = -Math.cos(this.camYaw), rz = Math.sin(this.camYaw);
    const stunned = this.stun > 0;
    const amt = stunned ? 0 : Math.min(1, Math.hypot(inp.mx, inp.my));
    let vx = stunned ? 0 : (fx * -inp.my + rx * inp.mx), vz = stunned ? 0 : (fz * -inp.my + rz * inp.mx);
    const speed = SPEED * (this.riding ? 1.7 : 1) * (this.duck ? 0.5 : 1);
    vx = vx * speed + this.push.x; vz = vz * speed + this.push.y;
    this.push.multiplyScalar(Math.max(0, 1 - dt * 5));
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
    if (inp.jumpPressed && !stunned) {
      if (this.duck) this.duck = false;
      else if (this.onGround) { this.vy = JUMP; this.onGround = false; audio.jump(); }
    }
    if (this.item === 'jetpack' && inp.itemHeld && !stunned && this.fuel > 0 && this.vy < 2.5) {
      if (this.onGround) { this.onGround = false; this.vy = Math.max(this.vy, 1); }
      this.vy += (g + 16) * dt; this.fuel = Math.max(0, this.fuel - dt * 0.28); thrust = true; audio.jet();
    }
    this.vy -= g * dt;
    const Hh = this.duck ? 0.4 : 0.6;
    const prevY = p.y; p.y += this.vy * dt;
    const ceil = this.ceilingAt(p.x, p.z, prevY, Hh);
    if (p.y + Hh > ceil) { p.y = ceil - Hh; if (this.vy > 0) this.vy = 0; }
    const ground = this.groundAt(p.x, p.z, Math.max(p.y, prevY));
    if (p.y <= ground) { p.y = ground; this.vy = 0; this.onGround = true; }
    else if (p.y - ground > 0.05) this.onGround = false;
    if (this.onGround && !thrust) this.fuel = Math.min(1, this.fuel + dt * 0.5);

    // fell in the harbour? splash back to the nearest shore
    if (w.water && p.y < 0.4) for (const zn of w.water) {
      if (p.x > zn.minX && p.x < zn.maxX && p.z > zn.minZ && p.z < zn.maxZ) {
        p.z = p.z - zn.minZ < zn.maxZ - p.z ? zn.minZ - 1.4 : zn.maxZ + 1.4; p.y = 0.2; this.vy = 0;
        this.stun = 0.6; this.inv = 1; audio.squish?.(); this.hooks.toast('💦 Splash! Rats can swim, but not that far. Back to shore!');
        break;
      }
    }

    // rat model
    const r = this.rat;
    r.root.position.copy(p); r.root.rotation.y = this.facing;
    animateRat(r, this.t, this.duck ? this.moveAmt * 0.5 : this.moveAmt, !this.onGround, { thrust });
    r.rig.rotation.z = 0;
    if (this.squashT > 0) { // lying on its back, legs wiggling in the air
      r.rig.scale.setScalar(s); r.rig.rotation.z = Math.PI; r.rig.position.y = 0.58 * s;
      r.pivot.rotation.x = 0; r.tail.rotation.x = -0.3;
      for (const [i, L] of r.legs.entries()) L.p.rotation.x = Math.sin(this.t * 24 + i * 1.7) * 0.7;
      r.head.rotation.x = Math.sin(this.t * 6) * 0.2;
    } else if (this.duck) r.rig.scale.set(s * 1.1, s * 0.7, s * 1.05);
    else r.rig.scale.setScalar(s);
    r.root.visible = !this.pov && !(this.inv > 0 && this.squashT <= 0 && Math.floor(this.t * 12) % 2);

    // cheese!
    const magnet = this.magnetT > 0;
    for (const c of w.cheeses) {
      if (!c.alive) continue;
      const m = c.mesh;
      const far = Math.abs(m.position.x - p.x) > 70 || Math.abs(m.position.z - p.z) > 70;
      m.visible = !far; if (far && !magnet) continue;
      m.rotation.y += dt * 2;
      m.position.y = c.baseY + Math.sin(this.t * 3 + c.phase) * 0.1;
      const dx = p.x - m.position.x, dz = p.z - m.position.z, dy = p.y + 0.3 - m.position.y;
      const d2 = dx * dx + dz * dz;
      if (magnet && d2 < 64 && Math.abs(dy) < 5) { m.position.x += dx * dt * 6; m.position.z += dz * dt * 6; c.baseY += dy * dt * 6; }
      if (d2 < 0.8 && Math.abs(dy) < 1.1) {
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
      const dist = Math.hypot(p.x - k.pos.x, p.z - k.pos.z), dy = Math.abs(p.y + 0.4 - k.pos.y);
      if (this.sniffT > 0) sniff = dist;
      if (dist < 1.2 && dy < 1.7) { this.done = true; k.mesh.visible = false; audio.keyFound(); this.hooks.onKey(this.idx); }
    }

    // bait
    if (this.bait) {
      this.bait.t -= dt; this.bait.mesh.rotation.y += dt;
      if (this.bait.t <= 0) { this.removeBait(); for (const e of this.enemies) if (e.mode === 'bait') e.mode = 'patrol'; }
    }

    // traffic
    for (const c of w.traffic) {
      c.t += c.dir * c.speed * dt;
      if (c.t > c.max) c.t = c.min; if (c.t < c.min) c.t = c.max;
      const cx = c.axis === 'x' ? c.t : c.lane, cz = c.axis === 'x' ? c.lane : c.t;
      const cy = c.yAt ? c.yAt(c.t) : 0; c.mesh.position.set(cx, cy, cz);
      if (this.inv <= 0 && !this.done && p.y > cy - 0.5 && p.y < cy + 1.2) {
        const along = c.axis === 'x' ? p.x - cx : p.z - cz, across = c.axis === 'x' ? p.z - cz : p.x - cx;
        if (Math.abs(along) < c.hl + 0.1 && Math.abs(across) < c.hw + 0.1) {
          const side = Math.sign(across) || 1, push = 9;
          if (c.axis === 'x') this.push.set(c.dir * 4, side * push); else this.push.set(side * push, c.dir * 4);
          this.vy = 5; this.onGround = false;
          this.knockOver('🚗 Bonk! A car knocked you over!', 'honk');
        }
      }
    }

    // people walking (watch your tail!)
    for (const h of this.people) {
      const lp = h.loop, P = lp.r * 8; h.u = (h.u + h.dir * h.speed * dt + P) % P;
      const side = Math.floor(h.u / (lp.r * 2)), f = (h.u % (lp.r * 2)) - lp.r;
      const [x, z, yaw] = [[lp.cx + f, lp.cz - lp.r, Math.PI / 2], [lp.cx + lp.r, lp.cz + f, 0], [lp.cx - f, lp.cz + lp.r, -Math.PI / 2], [lp.cx - lp.r, lp.cz - f, Math.PI]][side];
      h.model.root.position.set(x, 0.15, z); h.model.root.rotation.y = h.dir > 0 ? yaw : yaw + Math.PI;
      const near = Math.abs(x - p.x) < 60 && Math.abs(z - p.z) < 60;
      h.model.root.visible = near;
      if (near) animateHuman(h.model, this.t * h.speed / 2, h.phase);
      if (this.inv <= 0 && !this.done && p.y < 0.6 && Math.hypot(x - p.x, z - p.z) < 0.6) {
        this.push.set((p.x - x) * 6, (p.z - z) * 6); this.knockOver('👟 Oops! Someone kicked you over!', 'squish');
      }
    }

    // borders to the other city in this country
    for (const b of w.borders) {
      b.update(dt, this.t);
      const H = w.cityHalf, out = b.side === 'east' ? p.x > H - 1.3 : p.x < -H + 1.3;
      if (b.open && out && !this.crossing) { this.crossing = true; this.hooks.onBorder(b.to, b.side === 'east' ? 'west' : 'east', p.z); }
    }

    // which building are we in?
    const room = w.interiors.find((b) => p.x > b.bounds.minX && p.x < b.bounds.maxX && p.z > b.bounds.minZ && p.z < b.bounds.maxZ) || null;
    if (room !== this.room) { this.room = room; if (room) this.hooks.toast(`${room.icon} You snuck into ${room.type === 'house' ? room.name : `the ${room.name}`}!`); }

    // other rats and the shopkeeper
    this.animateFolk(dt);
    if (w.shop && this.shopCool <= 0 && Math.abs(p.x - w.shop.standX) < 2.4 && p.z > w.shop.standZ - 0.6 && p.z < w.shop.standZ + 0.3 && p.y < w.shop.y + 0.5) {
      if (this.enterShop(true)) this.hooks.onShop?.();
    }

    // the chef, cats and dogs
    let chasing = false;
    if (!this.done) for (const e of this.enemies) if (this.updateEnemy(e, dt) && e.P.harmful) chasing = true;

    this.hooks.hud({
      fuel: this.item === 'jetpack' ? this.fuel : null, sniff, chasing,
      itemState: { riding: this.riding, cool: this.cool, max: COOLDOWN[this.item] || 1, magnet: this.magnetT },
      duck: this.duck, pov: this.pov,
    });

    // shadows follow the rat
    this.sun.position.set(p.x + 30, p.y + 55, p.z + 20); this.sun.target.position.copy(p);

    // camera
    if (this.pov) {
      const eye = new THREE.Vector3(p.x, p.y + (this.duck ? 0.28 : 0.42) * s, p.z).addScaledVector(new THREE.Vector3(fx, 0, fz), 0.55 * s);
      const pitch = -(this.camPitch - 0.38) * 1.2;
      this.camera.position.copy(eye);
      this.camera.lookAt(eye.x + fx * Math.cos(pitch) * 10, eye.y + Math.sin(pitch) * 10, eye.z + fz * Math.cos(pitch) * 10);
    } else {
      const target = new THREE.Vector3(p.x, p.y + 0.45 * s, p.z);
      const cp = Math.cos(this.camPitch), dir = new THREE.Vector3(-fx * cp, Math.sin(this.camPitch), -fz * cp);
      let dist = 4.4 * Math.max(1, s);
      this.ray.set(target, dir); this.ray.far = dist;
      const hit = this.ray.intersectObjects(w.blockers, false)[0];
      if (hit) dist = Math.max(0.6, hit.distance - 0.25);
      this.camera.position.copy(target).addScaledVector(dir, dist);
      this.camera.lookAt(target);
    }
  }

  // ---- enemy AI: walk the streets, chase you when they see you ----
  updateEnemy(e, dt) {
    const P = e.P, w = this.world, p = this.pos, cp = e.pos;
    const dist = Math.hypot(p.x - cp.x, p.z - cp.z);
    const sameSpace = (e.room || null) === this.room; // walls block their view
    const sees = sameSpace && dist < (this.duck ? P.seeDuck : P.see) && e.bored <= 0 && this.inv <= 0;
    const reachable = p.y < P.reach;
    let target = null, speed = P.walk;
    e.bored = Math.max(0, e.bored - dt);

    if (e.mode === 'bait' && this.bait) { target = this.bait.mesh.position; speed = P.run; }
    else if (e.mode === 'chase') {
      e.high = reachable ? 0 : e.high + dt; e.chaseT += dt;
      if (!sameSpace || dist > 26 || (this.duck && dist > 6) || e.high > 3 || e.chaseT > P.chaseFor) { e.mode = 'patrol'; e.node = e.patrol ? null : this.nearestNode(cp); e.prev = null; if (e.chaseT > P.chaseFor) e.bored = 6; }
      else { target = p; speed = P.run; }
    } else if (sees && reachable) {
      e.mode = 'chase'; e.high = 0; e.chaseT = 0;
      ({ chef: audio.chefAlert, cat: audio.meow, dog: audio.bark })[e.kind]?.();
      target = p; speed = P.run;
    }
    if (!target && e.patrol) {
      let t = e.patrol[e.pi];
      if (Math.hypot(t.x - cp.x, t.z - cp.z) < 0.8) { e.pi = (e.pi + 1) % e.patrol.length; t = e.patrol[e.pi]; }
      target = t;
    }
    if (!target) {
      if (!e.node) e.node = this.nearestNode(cp);
      if (Math.hypot(e.node.x - cp.x, e.node.z - cp.z) < 1) {
        const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([da, db]) => w.nodeAt(e.node.a + da, e.node.b + db)).filter((n) => n && n !== e.prev);
        e.prev = e.node; e.node = opts[Math.floor(Math.random() * opts.length)];
      }
      target = e.node;
    }

    let dx = target.x - cp.x, dz = target.z - cp.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    if (e.side > 0) { e.side -= dt; const t = dx; dx = -dz * e.sideDir; dz = t * e.sideDir; }
    const step = speed * dt, ox = cp.x, oz = cp.z;
    if (d > 0.6) {
      const trapped = this.blocked(cp.x, cp.z, cp.y, P.r, P.h); // already overlapping something: let them walk out
      if (trapped || !this.blocked(cp.x + dx * step, cp.z, cp.y, P.r, P.h)) cp.x += dx * step;
      if (trapped || !this.blocked(cp.x, cp.z + dz * step, cp.y, P.r, P.h)) cp.z += dz * step;
    }
    const moved = Math.hypot(cp.x - ox, cp.z - oz);
    cp.y = this.groundAt(cp.x, cp.z, cp.y, P.r);
    if (d > 0.6 && moved < step * 0.3) {
      e.stuck += dt;
      if (e.stuck > 0.4) { e.stuck = 0; e.side = 0.7; e.sideDir = Math.random() < 0.5 ? 1 : -1; if (e.patrol && e.mode === 'patrol') e.pi = (e.pi + 1) % e.patrol.length; else if (e.mode === 'patrol') { e.prev = e.node; e.node = this.nearestNode(cp); } }
    } else e.stuck = 0;

    const m = e.model, near = Math.abs(cp.x - p.x) < 70 && Math.abs(cp.z - p.z) < 70;
    m.root.visible = near;
    m.root.position.copy(cp);
    if (moved > 0.001) { const yaw = Math.atan2(cp.x - ox, cp.z - oz); let dd = yaw - m.root.rotation.y; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); m.root.rotation.y += dd * Math.min(1, dt * 10); }
    if (near) (e.kind === 'chef' || e.kind === 'cook' ? animateChef : animateAnimal)(m, this.t, Math.min(1, moved / (step || 1)), e.mode === 'chase');

    if (e.mode === 'chase' && dist < P.catchDist && reachable && this.inv <= 0) {
      if (P.harmful) { this.paused = true; audio.caught(); this.hooks.onCaught(e.kind); }
      else { // a dog bowls you over, then gets bored
        const k = 1 / (dist || 1); this.push.set((p.x - cp.x) * k * 8, (p.z - cp.z) * k * 8); this.vy = 4; this.onGround = false;
        e.mode = 'patrol'; e.bored = 6; e.node = e.patrol ? null : this.nearestNode(cp);
        this.knockOver('🐶 Woof! A dog knocked you over!', 'bark');
      }
    }
    return e.mode === 'chase';
  }

  nearestNode(pos) {
    let best = null, bd = Infinity;
    for (const n of this.world.nodes) { const d = Math.hypot(n.x - pos.x, n.z - pos.z); if (d < bd) { bd = d; best = n; } }
    return best;
  }
}
