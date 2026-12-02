// Buildings you can go inside: restaurant kitchens, shops, houses and cafés/bakeries.
// Each one has a front door and a sneaky rat hole in a side wall.
import * as THREE from 'three';
import { building, facadeTexture, canvasTex, std, CURB, mixc } from './world.js';

const PI = Math.PI, ROOM = 3.6, WT = 0.3;

const SIGNS = {
  Australia: { kitchen: 'BISTRO', shop: 'MILK BAR', cafe: 'CAFE', bakery: 'BAKERY' },
  Japan: { kitchen: 'RAMEN', shop: 'KONBINI', cafe: 'KISSATEN', bakery: 'PAN-YA' },
  France: { kitchen: 'BISTRO', shop: 'ÉPICERIE', cafe: 'CAFÉ', bakery: 'BOULANGERIE' },
  Italy: { kitchen: 'TRATTORIA', shop: 'ALIMENTARI', cafe: 'CAFFÈ', bakery: 'PANETTERIA' },
  China: { kitchen: '面馆 NOODLES', shop: '超市 MARKET', cafe: '茶馆 TEA', bakery: '包子 BUNS' },
  India: { kitchen: 'CURRY HOUSE', shop: 'KIRANA STORE', cafe: 'CHAI STALL', bakery: 'MITHAI SWEETS' },
  Egypt: { kitchen: 'KOSHARY', shop: 'SOUK', cafe: 'AHWA CAFÉ', bakery: 'FATEER' },
  'United Kingdom': { kitchen: 'FISH & CHIPS', shop: 'CORNER SHOP', cafe: 'TEA ROOM', bakery: 'BAKERY' },
  Norway: { kitchen: 'RESTAURANT', shop: 'BUTIKK', cafe: 'KAFÉ', bakery: 'BAKERI' },
  USA: { kitchen: 'DINER', shop: 'DELI', cafe: 'COFFEE', bakery: 'BAGELS' },
  Brazil: { kitchen: 'CHURRASCARIA', shop: 'MERCADO', cafe: 'CAFÉ', bakery: 'PADARIA' },
};
export const PLACE_NAMES = { kitchen: 'a restaurant kitchen', shop: 'a shop', house: 'someone\'s house', cafe: 'a café', bakery: 'a bakery' };
const ICON = { kitchen: '🍳', shop: '🛒', house: '🏠', cafe: '☕', bakery: '🥐' };

// ---- textures for inside ----
const tex = {};
const tile = (a, b, n = 8) => canvasTex(128, 128, (g, w) => { const s = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * s, y * s, s, s); } g.strokeStyle = 'rgba(0,0,0,0.15)'; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, w); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); } });
const planks = (c) => canvasTex(128, 128, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.1})`; g.fillRect(0, y, w, 16); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, y, w, 1); g.fillRect(((y * 7) % w), y, 1, 16); } });
const paper = (c, motif) => canvasTex(64, 64, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); if (motif) { g.fillStyle = 'rgba(0,0,0,0.08)'; for (let y = 8; y < h; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < w; x += 16) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } } });
function mats() {
  if (tex.ready) return tex;
  Object.assign(tex, {
    ready: true,
    kitchenFloor: new THREE.MeshStandardMaterial({ map: tile('#e9e5dc', '#2b2b2b'), roughness: 0.5 }),
    kitchenWall: new THREE.MeshStandardMaterial({ map: tile('#f4f4f0', '#e6eef2', 10), roughness: 0.4 }),
    shopFloor: new THREE.MeshStandardMaterial({ map: tile('#d9d9d2', '#cfcfc6', 6), roughness: 0.4 }),
    shopWall: std('#f1efe8'),
    houseFloor: new THREE.MeshStandardMaterial({ map: planks('#a0714a'), roughness: 0.7 }),
    houseWall: new THREE.MeshStandardMaterial({ map: paper('#e8dcc7', true), roughness: 0.9 }),
    cafeFloor: new THREE.MeshStandardMaterial({ map: planks('#7a5232'), roughness: 0.7 }),
    cafeWall: new THREE.MeshStandardMaterial({ map: paper('#d9b48f', false), roughness: 0.9 }),
    ceiling: std('#f4f2ee', { side: THREE.DoubleSide }),
    steel: std('#c9ced3', { metalness: 0.3, roughness: 0.35 }), black: std('#1d1d1d', { roughness: 0.4 }), white: std('#f7f7f5'),
    wood: new THREE.MeshStandardMaterial({ map: planks('#8b5a33'), roughness: 0.7 }), darkWood: std('#4a3020'),
    fabric: std('#3d5a80', { roughness: 1 }), fabric2: std('#b5654a', { roughness: 1 }), rug: std('#9c3d54', { roughness: 1 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#cfe8f0', roughness: 0.05, transparent: true, opacity: 0.35 }),
    lamp: new THREE.MeshBasicMaterial({ color: '#fff6dc' }), screen: new THREE.MeshBasicMaterial({ color: '#4fa3d9' }),
    fridgeGlow: std('#e8f6ff', { emissive: '#bfe6ff', emissiveIntensity: 0.6 }), pot: std('#aab3bf', { metalness: 0.3, roughness: 0.3 }),
    plant: std('#3f7d3a'), terracotta: std('#b5651d'), cheeseWheel: std('#f2c14e', { roughness: 0.6 }), bread: std('#c98b45', { roughness: 0.8 }),
    lit: true,
    products: ['#e63946', '#457b9d', '#f4a261', '#2a9d8f', '#ffb703', '#8338ec', '#ffffff', '#06d6a0'].map((c) => std(c, { roughness: 0.6 })),
  });
  for (const v of Object.values(tex)) for (const m of Array.isArray(v) ? v : [v]) if (m && m.isMaterial) { m.userData.keep = true; if (m.map) m.map.userData.keep = true; }
  // rooms are lit from inside: give room surfaces a soft glow of their own colour
  for (const k of ['kitchenFloor', 'kitchenWall', 'shopFloor', 'shopWall', 'houseFloor', 'houseWall', 'cafeFloor', 'cafeWall', 'ceiling', 'wood', 'fabric', 'rug', 'white']) {
    const m = tex[k]; m.emissive = new THREE.Color(m.map ? '#ffffff' : m.color); if (m.map) m.emissiveMap = m.map; m.emissiveIntensity = m.map ? 0.28 : 0.22;
  }
  return tex;
}
function signTex(text, bg, fg) {
  return canvasTex(512, 96, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = fg; g.font = 'bold 58px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 3, w - 40); });
}
function stripeTex(a) { return canvasTex(64, 16, (g, w, h) => { for (let x = 0; x < w; x += 16) { g.fillStyle = a; g.fillRect(x, 0, 8, h); g.fillStyle = '#f4f1ea'; g.fillRect(x + 8, 0, 8, h); } }, [3, 1]); }

// a little builder that works in the room's own coordinates (door on the local -z wall)
function roomBuilder(w, x, z, k) {
  const grp = new THREE.Group(); grp.position.set(x, CURB, z); grp.rotation.y = -k * PI / 2; w.static.add(grp);
  const toW = (lx, lz) => [[x + lx, z + lz], [x - lz, z + lx], [x - lx, z - lz], [x + lz, z - lx]][k];
  const col = (lx, lz, wd, dp, y0, y1) => {
    const [ax, az] = toW(lx - wd / 2, lz - dp / 2), [bx, bz] = toW(lx + wd / 2, lz + dp / 2);
    w.col(Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz), y0 + CURB, y1 + CURB);
  };
  const add = (geo, m, lx, y, lz, o = {}) => {
    const me = new THREE.Mesh(geo, m); me.position.set(lx, y, lz);
    if (o.ry) me.rotation.y = o.ry; if (o.rx) me.rotation.x = o.rx; if (o.rz) me.rotation.z = o.rz;
    me.castShadow = !!o.cast; me.receiveShadow = false; if (o.noMerge) me.userData.noMerge = true; if (o.block) me.userData.block = true;
    grp.add(me); return me;
  };
  const box = (lx, y, lz, wd, h, dp, m, o = {}) => { const me = add(new THREE.BoxGeometry(wd, h, dp), m, lx, y + h / 2, lz, o); if (o.collide !== false) col(lx, lz, wd, dp, y, y + h); return me; };
  const cheese = (lx, lz, y, gold) => { const [wx, wz] = toW(lx, lz); w.cheese(wx, wz, { y: y + CURB, gold }); };
  return { grp, toW, col, add, box, cheese };
}

const pick = (a) => a[Math.floor(Math.random() * a.length)];

// lot centre x,z; lot size bw x bd; front = which side faces the street (0:-z 1:+x 2:+z 3:-x)
export function enterableBuilding(w, L, M, x, z, bw, bd, H, color, type, k, style) {
  const T = mats();
  const W = k % 2 ? bd : bw, D = k % 2 ? bw : bd;
  const r = roomBuilder(w, x, z, k);
  const floorM = { kitchen: T.kitchenFloor, shop: T.shopFloor, house: T.houseFloor, cafe: T.cafeFloor, bakery: T.cafeFloor }[type];
  const wallM = { kitchen: T.kitchenWall, shop: T.shopWall, house: T.houseWall, cafe: T.cafeWall, bakery: T.cafeWall }[type];
  floorM.map.repeat.set(W / 3, D / 3);
  r.add(new THREE.PlaneGeometry(W, D), floorM, 0, 0.012, 0, { rx: -PI / 2 });
  r.add(new THREE.PlaneGeometry(W, D), T.ceiling, 0, ROOM - 0.02, 0, { rx: PI / 2 });

  // outside walls: real windows/brick on the outside, wallpaper or tiles inside
  const outer = (len) => new THREE.MeshStandardMaterial({ map: facadeTexture(color, len, ROOM, style, false), roughness: 0.85 });
  const wall = (lx, lz, wd, dp, outIdx, y0 = 0, h = ROOM, len = wd) => {
    const ms = [wallM, wallM, wallM, wallM, wallM, wallM]; ms[outIdx] = outer(len); ms[2] = std(color);
    const me = r.add(new THREE.BoxGeometry(wd, h, dp), ms, lx, y0 + h / 2, lz, { cast: true, block: true });
    r.col(lx, lz, wd, dp, y0, y0 + h); return me;
  };
  const house = type === 'house';
  const doorW = house ? 1.5 : 2.4, doorH = 2.7, doorX = (Math.random() - 0.5) * Math.max(0, W - doorW - 4);
  const fz = -D / 2 + WT / 2, bzz = D / 2 - WT / 2;
  // front wall with the door
  const lw = doorX - doorW / 2 + W / 2, rw = W / 2 - (doorX + doorW / 2);
  if (lw > 0.05) wall(-W / 2 + lw / 2, fz, lw, WT, 5);
  if (rw > 0.05) wall(W / 2 - rw / 2, fz, rw, WT, 5);
  wall(doorX, fz, doorW, WT, 5, doorH, ROOM - doorH);
  // back wall
  wall(0, bzz, W, WT, 4);
  // side walls, one with a rat hole
  const holeSide = Math.random() < 0.5 ? 1 : -1, holeZ = (Math.random() - 0.5) * Math.min(2, D - 3), holeW = 0.8, holeH = 0.7;
  for (const sd of [-1, 1]) {
    const sx = sd * (W / 2 - WT / 2), outIdx = sd > 0 ? 0 : 1, inner = D - 2 * WT;
    if (sd !== holeSide) { wall(sx, 0, WT, inner, outIdx, 0, ROOM, inner); continue; }
    const a = holeZ - holeW / 2 + inner / 2, b = inner / 2 - (holeZ + holeW / 2);
    wall(sx, -inner / 2 + a / 2, WT, a, outIdx, 0, ROOM, a);
    wall(sx, inner / 2 - b / 2, WT, b, outIdx, 0, ROOM, b);
    wall(sx, holeZ, WT, holeW, outIdx, holeH, ROOM - holeH, holeW);
    // dark arch round the hole so you can spot it
    const arch = r.add(new THREE.CircleGeometry(holeW / 2 + 0.08, 20, 0, PI), T.black, sx + sd * (WT / 2 + 0.01), holeH - 0.05, holeZ, { ry: sd * PI / 2 });
    arch.scale.set(1, 0.4, 1);
  }
  // the floors above
  building(w, M, x, z, bw, bd, Math.max(2.5, H - ROOM), color, CURB + ROOM);

  // door frame, open door, sign, awning, lights
  r.box(doorX - doorW / 2 - 0.08, 0, fz - 0.05, 0.16, doorH + 0.1, WT + 0.12, T.darkWood, { collide: false });
  r.box(doorX + doorW / 2 + 0.08, 0, fz - 0.05, 0.16, doorH + 0.1, WT + 0.12, T.darkWood, { collide: false });
  r.box(doorX, doorH, fz - 0.05, doorW + 0.32, 0.14, WT + 0.12, T.darkWood, { collide: false });
  const leaf = r.add(new THREE.BoxGeometry(0.07, doorH - 0.05, house ? doorW - 0.05 : doorW / 2), house ? std(pick(['#2a6f97', '#b23a48', '#386641', '#e09f3e'])) : T.glass, doorX - doorW / 2 + 0.04, doorH / 2, fz + (house ? doorW : doorW / 2) / 2 + 0.15);
  leaf.userData.noMerge = true;
  if (!house) {
    const names = SIGNS[L.country] || SIGNS.France;
    const sign = r.add(new THREE.PlaneGeometry(Math.min(W - 0.5, 5), 0.85), new THREE.MeshStandardMaterial({ map: signTex(names[type], pick(['#1d3557', '#540b0e', '#264653', '#2b2b2b']), '#f2e3b3'), roughness: 0.6 }), doorX, ROOM - 0.5, fz - WT / 2 - 0.02, { ry: PI, noMerge: true });
    sign.rotation.y = PI;
    const aw = r.add(new THREE.BoxGeometry(Math.min(W - 0.5, 5.2), 0.05, 1.3), new THREE.MeshStandardMaterial({ map: stripeTex(pick(['#b23a48', '#2a6f97', '#386641', '#e09f3e'])), roughness: 0.9 }), doorX, doorH + 0.15, fz - 0.75, { rx: 0.35, noMerge: true, cast: true });
    aw.rotation.x = -0.35;
  } else {
    r.add(new THREE.BoxGeometry(0.5, 0.06, 0.5), T.darkWood, doorX, 0.03, fz - 0.5); // doormat
    r.add(new THREE.SphereGeometry(0.12, 10, 8), T.lamp, doorX + doorW / 2 + 0.4, 2.3, fz - WT / 2 - 0.1);
  }
  for (let lx = -W / 2 + 2; lx <= W / 2 - 2 + 0.01; lx += Math.max(3, (W - 4) / 2 || 3)) for (const lz of [-D / 4, D / 4]) r.add(new THREE.BoxGeometry(0.9, 0.06, 0.9), T.lamp, lx, ROOM - 0.06, lz);

  const info = { type, icon: ICON[type], name: house ? 'someone\'s house' : (SIGNS[L.country] || SIGNS.France)[type], patrol: [], enemy: null };
  // keep furniture clear of the door and the rat hole
  const iw = W / 2 - WT - 0.2, id = D / 2 - WT - 0.2;
  ({ kitchen: kitchenRoom, shop: shopRoom, house: houseRoom, cafe: cafeRoom, bakery: cafeRoom })[type](r, T, W, D, iw, id, doorX, info);
  const [ax, az] = r.toW(-W / 2, -D / 2), [bx, bz] = r.toW(W / 2, D / 2);
  info.bounds = { minX: Math.min(ax, bx), maxX: Math.max(ax, bx), minZ: Math.min(az, bz), maxZ: Math.max(az, bz) };
  const [ox, oz] = r.toW(doorX, -D / 2 - 2.5), [ix, iz] = r.toW(doorX, -D / 2 + 1.2), dir = [[0, 1], [-1, 0], [0, -1], [1, 0]][k];
  info.door = { outX: ox, outZ: oz, inX: ix, inZ: iz, yaw: Math.atan2(dir[0], dir[1]) };
  const [hx, hz] = r.toW(holeSide * (W / 2 + 1.2), holeZ), hd = [[-holeSide, 0], [0, -holeSide], [holeSide, 0], [0, holeSide]][k];
  info.hole = { outX: hx, outZ: hz, yaw: Math.atan2(hd[0], hd[1]) };
  info.patrol = info.patrol.map(([lx, lz]) => { const [px, pz] = r.toW(lx, lz); return { x: px, z: pz }; });
  w.interiors.push(info);
}

// ---- rooms ----
function table(r, T, x, z, s = 1, round = false) {
  const top = 1.15 * s;
  if (round) r.add(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 20), T.wood, x, top, z, { cast: true });
  else r.add(new THREE.BoxGeometry(1.5, 0.08, 1.1), T.wood, x, top, z, { cast: true });
  r.col(x, z, round ? 1.3 : 1.5, round ? 1.3 : 1.1, top - 0.08, top + 0.04);           // you can run under tables
  if (round) r.box(x, 0, z, 0.12, top - 0.04, 0.12, T.black); else for (const a of [-0.65, 0.65]) for (const b of [-0.45, 0.45]) r.box(x + a, 0, z + b, 0.08, top - 0.04, 0.08, T.darkWood);
  return top + 0.04;
}
function chair(r, T, x, z, face) {
  r.box(x, 0.68, z, 0.6, 0.07, 0.6, T.darkWood);
  r.col(x, z, 0.6, 0.6, 0.6, 0.75);
  for (const a of [-0.25, 0.25]) for (const b of [-0.25, 0.25]) r.box(x + a, 0, z + b, 0.06, 0.68, 0.06, T.darkWood, { collide: false });
  r.box(x, 0.75, z + face * 0.27, 0.6, 0.8, 0.06, T.darkWood);
}
function kitchenRoom(r, T, W, D, iw, id, doorX, info) {
  // counters along the back wall, stove, fridge, shelf of cheese wheels
  r.box(0, 0, id - 0.5, W - 1.2, 1.3, 1.0, T.steel);
  for (let x = -iw + 1.5; x < iw - 1; x += 1.6) {
    r.add(new THREE.CylinderGeometry(0.3, 0.28, 0.4, 16), T.pot, x, 1.5, id - 0.5, { cast: true });
    r.cheese(x + 0.6, id - 0.5, 1.3, Math.random() < 0.4);
  }
  r.box(iw - 0.5, 0, id - 2.2, 1.0, 2.6, 1.0, T.white);
  r.box(-iw + 0.4, 0, id - 2.4, 0.7, 1.0, 2, T.wood);
  r.box(-iw + 0.4, 1.0, id - 2.4, 0.5, 1.0, 2, T.wood);
  for (let i = 0; i < 3; i++) r.add(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 18), T.cheeseWheel, -iw + 0.4, 1.12, id - 3 + i * 0.6, { rz: PI / 2 });
  r.cheese(-iw + 0.4, id - 2.4, 2.0, true);
  // dining room in front
  for (let x = -iw + 1.6; x < iw - 1.2; x += 3.2) for (let z = -id + 2.6; z < id - 3.4; z += 3) {
    if (Math.abs(x - doorX) < 1.6 && z < -id + 3) continue;
    const top = table(r, T, x, z); chair(r, T, x, z - 0.9, -1); chair(r, T, x, z + 0.9, 1); r.cheese(x, z, top, false);
  }
  for (let i = 0; i < 6; i++) r.cheese((Math.random() - 0.5) * (W - 2), (Math.random() - 0.5) * (D - 3), 0, false);
  info.patrol = [[-iw + 2.0, id - 1.7], [iw - 2.2, id - 1.7], [0, -id + 1.4]]; info.enemy = 'cook';
}
function shopRoom(r, T, W, D, iw, id, doorX, info) {
  // aisles of shelves you can climb: low shelf, then a higher one behind it
  const rows = Math.max(1, Math.floor((D - 4) / 2.6));
  for (let i = 0; i < rows; i++) {
    const z = -id + 3 + i * 2.6, len = W - 3.2, cheeseRow = i === rows - 1;
    r.box(0, 0, z - 0.25, len, 0.8, 0.5, T.white); r.box(0, 0, z + 0.25, len, 1.7, 0.5, T.white);
    for (let x = -len / 2 + 0.3; x < len / 2; x += 0.45) {
      r.add(new THREE.BoxGeometry(0.3, 0.35, 0.3), pick(T.products), x, 0.98, z - 0.25 + 0.02);
      r.add(new THREE.BoxGeometry(0.3, 0.4, 0.3), pick(T.products), x, 1.9, z + 0.25);
    }
    for (let x = -len / 2 + 0.8; x < len / 2; x += 1.8) r.cheese(x, z - 0.25, 0.8, false);
    if (cheeseRow) for (let x = -len / 2 + 0.6; x < len / 2; x += 1.2) r.cheese(x, z + 0.25, 1.7, true);
  }
  // fridges glowing along the back, a checkout by the door
  r.box(0, 0, id - 0.4, W - 1.2, 2.4, 0.8, T.fridgeGlow);
  const cx = doorX + (doorX > 0 ? -2.4 : 2.4);
  r.box(cx, 0, -id + 1.2, 1.2, 1.1, 2, T.wood); r.add(new THREE.BoxGeometry(0.5, 0.35, 0.4), T.black, cx, 1.28, -id + 1.0, { cast: true }); r.cheese(cx, -id + 1.6, 1.1, true);
}
function houseRoom(r, T, W, D, iw, id, doorX, info) {
  // lounge: rug, couch, coffee table, TV
  r.add(new THREE.PlaneGeometry(Math.min(4, W - 2), 3), T.rug, 0, 0.02, -id + 3.4, { rx: -PI / 2 });
  const cz = -id + 4.8;
  r.box(0, 0, cz, 3, 0.8, 1.1, T.fabric); r.box(0, 0.8, cz + 0.45, 3, 0.8, 0.25, T.fabric);
  for (const s of [-1, 1]) r.box(s * 1.6, 0, cz, 0.3, 1.1, 1.1, T.fabric);
  r.box(0, 0, -id + 3.3, 1.4, 0.7, 0.8, T.wood);
  r.box(0, 0, -id + 1.6, 2.2, 0.9, 0.5, T.darkWood); r.add(new THREE.BoxGeometry(1.8, 1.0, 0.08), T.black, 0, 1.45, -id + 1.6, { cast: true }); r.add(new THREE.PlaneGeometry(1.7, 0.9), T.screen, 0, 1.45, -id + 1.65);
  r.cheese(0, cz, 0.8, false); r.cheese(0, -id + 3.3, 0.7, false); r.cheese(1.2, cz + 0.45, 1.6, true);
  // kitchenette and dining table at the back
  if (D > 9) {
    r.box(0, 0, id - 0.5, W - 1.2, 1.25, 1.0, T.wood); r.box(iw - 0.5, 0, id - 2, 1.0, 2.4, 1.0, T.white);
    r.cheese(-1, id - 0.5, 1.25, true);
  }
  const tz = D > 9 ? id - 3.2 : id - 1.4, top = table(r, T, -iw + 1.6, tz); chair(r, T, -iw + 1.6, tz - 0.9, -1); r.cheese(-iw + 1.6, tz, top, true);
  r.add(new THREE.CylinderGeometry(0.25, 0.2, 0.5, 12), T.terracotta, iw - 0.6, 0.25, -id + 0.8, { cast: true }); r.add(new THREE.IcosahedronGeometry(0.5, 1), T.plant, iw - 0.6, 0.9, -id + 0.8, { cast: true });
  r.box(-iw + 0.3, 0, 0, 0.5, 2.2, Math.min(2.5, D - 4), T.darkWood);
  for (let i = 0; i < 4; i++) r.cheese((Math.random() - 0.5) * (W - 3), (Math.random() - 0.2) * (D - 4) * 0.5, 0, false);
  if (Math.random() < 0.6) { info.enemy = 'cat'; info.patrol = [[-iw + 1.5, -id + 2.2], [iw - 1.5, -id + 2.2], [iw - 1.5, id - 2.5], [-iw + 1.5, id - 2.5]]; }
}
function cafeRoom(r, T, W, D, iw, id, doorX, info) {
  // counter with a glass case of pastries, coffee machine, little round tables
  r.box(0, 0, id - 1.0, W - 2.4, 1.3, 0.9, T.darkWood);
  r.add(new THREE.BoxGeometry(W - 2.4, 0.5, 0.8), T.glass, 0, 1.55, id - 1.0);
  for (let x = -(W - 2.4) / 2 + 0.4; x < (W - 2.4) / 2; x += 0.5) {
    const c = r.add(new THREE.TorusGeometry(0.12, 0.06, 8, 14, PI), T.bread, x, 1.38, id - 1.0, { rx: -PI / 2 }); c.rotation.z = Math.random();
  }
  r.box(-iw + 0.8, 1.3, id - 1.0, 0.6, 0.7, 0.5, T.steel);
  for (let x = -(W - 2.4) / 2 + 0.7; x < (W - 2.4) / 2; x += 1.6) r.cheese(x, id - 1.0, 1.8, Math.random() < 0.5);
  r.box(0, 0, id - 0.2, W - 1, 2.2, 0.3, T.wood);
  for (let x = -iw + 1.5; x < iw - 1; x += 2.6) for (let z = -id + 2.4; z < id - 3; z += 2.4) {
    if (Math.abs(x - doorX) < 1.5 && z < -id + 3) continue;
    const top = table(r, T, x, z, 0.85, true); chair(r, T, x + 0.9, z, 1); r.cheese(x, z, top, false);
  }
  for (let i = 0; i < 5; i++) r.cheese((Math.random() - 0.5) * (W - 2), (Math.random() - 0.5) * (D - 4), 0, false);
}
