// The evil chef: same fat, angry chef in every city, but dressed for where he is.
import * as THREE from 'three';

const PI = Math.PI;
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const sph = (r, w = 18, h = 14) => new THREE.SphereGeometry(r, w, h);

function stripes(a, b, n = 8, vertical = false) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = a; g.fillRect(0, 0, 64, 64); g.fillStyle = b;
  for (let i = 0; i < n; i++) vertical ? g.fillRect(i * (64 / n), 0, 32 / n, 64) : g.fillRect(0, i * (64 / n), 64, 32 / n);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function canvasTex(draw) {
  const c = document.createElement('canvas'); c.width = c.height = 64; draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function floral(base, dots) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 14; i++) { g.fillStyle = dots[i % dots.length]; g.beginPath(); g.arc((i * 37) % 64, (i * 23) % 64, 4, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildChef(outfit) {
  const root = new THREE.Group();
  const rig = new THREE.Group(); root.add(rig);
  const skin = mat('#f2b98f'), dark = mat('#1a1a1a'), white = mat('#ffffff');

  // fat belly + body
  const belly = new THREE.Mesh(sph(0.85, 24, 18), skin); belly.scale.set(1, 1.05, 0.95); belly.position.y = 1.35; rig.add(belly);
  // head
  const head = new THREE.Group(); head.position.y = 2.45; rig.add(head);
  head.add(new THREE.Mesh(sph(0.48, 22, 16), skin));
  const nose = new THREE.Mesh(sph(0.13), mat('#e07a6a')); nose.position.set(0, -0.02, 0.48); head.add(nose);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(sph(0.06), dark); eye.position.set(0.17 * s, 0.1, 0.42); head.add(eye);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.06), dark); brow.position.set(0.17 * s, 0.22, 0.42); brow.rotation.z = -0.45 * s; head.add(brow);
    const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.2, 4, 8), mat('#3b2416')); stache.rotation.z = (PI / 2) + 0.35 * s; stache.position.set(0.14 * s, -0.14, 0.45); head.add(stache);
    const cheek = new THREE.Mesh(sph(0.09), mat('#ee8f7b')); cheek.position.set(0.3 * s, -0.08, 0.34); head.add(cheek);
  }
  const frown = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 6, 12, PI), dark); frown.position.set(0, -0.3, 0.42); head.add(frown);

  // arms
  const limb = (len, r, m) => { const p = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.9, len, 10), m); c.position.y = -len / 2; p.add(c); return p; };
  const armL = limb(0.85, 0.17, skin), armR = limb(0.85, 0.17, skin);
  armL.position.set(0.85, 1.85, 0); armR.position.set(-0.85, 1.85, 0); armL.rotation.z = 0.3; armR.rotation.z = -0.3;
  for (const a of [armL, armR]) { const h = new THREE.Mesh(sph(0.17), skin); h.position.y = -0.9; a.add(h); rig.add(a); }
  // legs
  const legL = limb(0.6, 0.2, skin), legR = limb(0.6, 0.2, skin);
  legL.position.set(0.35, 0.62, 0); legR.position.set(-0.35, 0.62, 0);
  const feet = [];
  for (const l of [legL, legR]) { const f = new THREE.Mesh(sph(0.2), skin); f.scale.set(1, 0.5, 1.5); f.position.set(0, -0.6, 0.1); l.add(f); feet.push(f); rig.add(l); }

  // frying pan (a baguette in Paris)
  const weapon = new THREE.Group(); weapon.position.set(0, -0.95, 0.1); armR.add(weapon);
  if (outfit === 'paris') {
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 1.1, 4, 10), mat('#d4a056')); b.position.y = -0.4; weapon.add(b);
  } else {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8), dark); handle.position.y = -0.3; weapon.add(handle);
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.08, 24), mat('#2b2b2b', { metalness: 0.6, roughness: 0.4 })); pan.position.y = -0.8; pan.rotation.x = PI / 2; weapon.add(pan);
  }

  // ---- outfit pieces ----
  const torso = (m, frac = 0.62) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.87, 24, 16, 0, PI * 2, 0, PI * frac), m); s.scale.copy(belly.scale); s.position.copy(belly.position); rig.add(s); return s; };
  const shorts = (m, len = 0.35) => {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.82, 0.4, 20), m); s.position.y = 0.72; rig.add(s);
    for (const l of [legL, legR]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.25, len, 12), m); p.position.y = -len / 2; l.add(p); }
  };
  const pants = (m, wide = 0.26) => { shorts(m, 0.62); for (const l of [legL, legR]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(wide, wide * 1.2, 0.62, 12), m); p.position.y = -0.31; l.add(p); } };
  const sleeves = (m, len = 0.35) => { for (const a of [armL, armR]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, len, 10), m); s.position.y = -len / 2 + 0.05; a.add(s); } };
  const robe = (m, bottom = 0.1) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.95, 1.4 - bottom, 24), m); r.position.y = 0.7 + bottom / 2 + 0.05; rig.add(r); torso(m, 0.7); };
  const shoes = (m, flat = false) => { for (const [i, l] of [legL, legR].entries()) { feet[i].visible = flat ? true : false; const s = new THREE.Mesh(flat ? new THREE.BoxGeometry(0.34, 0.05, 0.6) : sph(0.21), m); if (!flat) s.scale.set(1, 0.55, 1.6); s.position.set(0, flat ? -0.69 : -0.6, 0.1); l.add(s); } };
  const thongStrap = (m) => { for (const l of [legL, legR]) { const s = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 6, 12, PI), m); s.position.set(0, -0.6, 0.15); s.rotation.x = -0.3; l.add(s); } };
  const hatOn = (obj, y = 0.38) => { obj.position.y = y; head.add(obj); return obj; };

  switch (outfit) {
    case 'sydney': case 'melbourne': {
      const singlet = mat(outfit === 'sydney' ? '#1d3fa0' : '#3a3a3a');
      torso(singlet, 0.6);
      shorts(new THREE.MeshStandardMaterial({ map: floral('#f2a541', ['#e63946', '#2a9d8f', '#ffffff']), roughness: 0.8 }));
      shoes(mat('#1d3557'), true); thongStrap(mat('#1d3557'));
      if (outfit === 'sydney') {
        const shades = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.13, 0.05), dark); shades.position.set(0, 0.11, 0.46); head.add(shades);
        const zinc = new THREE.Mesh(sph(0.135), white); zinc.position.copy(nose.position); head.add(zinc); nose.visible = false;
      } else {
        const shades = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.13, 0.05), mat('#6b3e26')); shades.position.set(0, 0.11, 0.46); head.add(shades);
      }
    } break;
    case 'tokyo': {
      const kim = mat('#2b3a67'); robe(kim); sleeves(kim, 0.7);
      for (const a of [armL, armR]) { const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.4, 12), kim); cuff.position.y = -0.55; a.add(cuff); }
      const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.3, 24), mat('#c1121f')); obi.position.y = 1.05; rig.add(obi);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.05, 8, 24), white); band.rotation.x = PI / 2; band.position.y = 0.18; head.add(band);
      const dot = new THREE.Mesh(new THREE.CircleGeometry(0.08, 16), mat('#d62828')); dot.position.set(0, 0.2, 0.505); head.add(dot);
      shoes(mat('#8b5a2b'), true);
    } break;
    case 'kyoto': {
      const top = mat('#e9e2d0'); torso(top, 0.62); sleeves(top, 0.7);
      for (const s of [-1, 1]) { const sh = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.7), mat('#3d405b')); sh.position.set(0.55 * s, 2.0, 0); sh.rotation.z = -0.25 * s; rig.add(sh); }
      pants(mat('#3d405b'), 0.36);
      const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.18, 24), mat('#14213d')); obi.position.y = 0.95; rig.add(obi);
      shoes(mat('#8b5a2b'), true);
    } break;
    case 'paris': {
      const shirt = new THREE.MeshStandardMaterial({ map: stripes('#ffffff', '#1d3557', 6), roughness: 0.8 }); torso(shirt, 0.66); sleeves(shirt, 0.6);
      pants(mat('#222222'));
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.1, 8, 20), mat('#d62828')); scarf.rotation.x = PI / 2; scarf.position.y = 2.05; rig.add(scarf);
      shoes(mat('#3b2416'));
    } break;
    case 'lyon': {
      torso(white, 0.75); sleeves(white, 0.6); pants(mat('#333333'));
      for (let i = 0; i < 2; i++) for (const s of [-1, 1]) { const b = new THREE.Mesh(sph(0.05), dark); b.position.set(0.22 * s, 1.85 - i * 0.3, 0.82 - i * 0.03); rig.add(b); }
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.09, 8, 20), mat('#d62828')); scarf.rotation.x = PI / 2; scarf.position.y = 2.05; rig.add(scarf);
      shoes(dark);
    } break;
    case 'rome': {
      robe(white, 0.3);
      const sash = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.09, 8, 24), mat('#6a0dad')); sash.position.y = 1.5; sash.rotation.set(PI / 2, 0.6, 0); rig.add(sash);
      const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.07, 8, 24), mat('#4f772d')); wreath.rotation.x = PI / 2; wreath.position.y = 0.25; head.add(wreath);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2, leaf = new THREE.Mesh(sph(0.08, 8, 6), mat('#6a994e')); leaf.scale.set(1, 0.5, 1.6); leaf.position.set(Math.cos(a) * 0.46, 0.27, Math.sin(a) * 0.46); head.add(leaf); }
      shoes(mat('#8b5a2b'), true); thongStrap(mat('#8b5a2b'));
    } break;
    case 'beijing': case 'shanghai': { // silk tang suit / long changshan robe with knot buttons
      const silk = mat(outfit === 'beijing' ? '#b3261e' : '#1f4e8c', { roughness: 0.35 });
      if (outfit === 'shanghai') robe(silk, 0.2); else { torso(silk, 0.72); pants(mat('#1b1b1b')); }
      sleeves(silk, 0.7);
      for (let i = 0; i < 4; i++) { const k = new THREE.Mesh(sph(0.045), mat('#e1a92a', { metalness: 0.6 })); k.position.set(0.0, 2.0 - i * 0.25, 0.86 - i * 0.02); rig.add(k); }
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.36, 0.15, 16), silk); collar.position.y = 2.15; rig.add(collar);
      shoes(mat('#1b1b1b'), true);
    } break;
    case 'delhi': case 'agra': { // long kurta with a scarf
      const k = mat(outfit === 'delhi' ? '#f4f1ea' : '#2a9d8f'); robe(k, 0.55); sleeves(k, 0.7); pants(mat('#f4f1ea'), 0.22);
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.1, 8, 20), mat(outfit === 'delhi' ? '#f77f00' : '#e9c46a')); scarf.rotation.x = PI / 2; scarf.position.y = 2.05; rig.add(scarf);
      if (outfit === 'agra') { const vest = new THREE.Mesh(new THREE.SphereGeometry(0.9, 20, 12, 0, PI * 2, 0, PI * 0.5), mat('#c9a227', { metalness: 0.3 })); vest.scale.copy(belly.scale); vest.position.copy(belly.position); rig.add(vest); }
      shoes(mat('#8b5a2b'), true); thongStrap(mat('#8b5a2b'));
    } break;
    case 'cairo': { const g = mat('#f4f1ea'); robe(g, 0); sleeves(g, 0.75); const sash = new THREE.Mesh(new THREE.TorusGeometry(0.87, 0.08, 8, 24), mat('#c1121f')); sash.rotation.x = PI / 2; sash.position.y = 1.15; rig.add(sash); shoes(mat('#8b5a2b'), true); } break;
    case 'giza': { // ancient Egyptian: white kilt, gold belt and a big gold collar
      shorts(mat('#f4f1ea'), 0.3);
      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.06, 8, 24), mat('#d4a64a', { metalness: 0.8 })); belt.rotation.x = PI / 2; belt.position.y = 0.92; rig.add(belt);
      const coll = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.75, 0.25, 24, 1, true), new THREE.MeshStandardMaterial({ map: stripes('#d4a64a', '#1f4e8c', 4), side: THREE.DoubleSide, metalness: 0.5 })); coll.position.y = 2.05; rig.add(coll);
      shoes(mat('#c9a227'), true); thongStrap(mat('#c9a227'));
    } break;
    case 'london': { // tweed suit and a red tie
      const tweed = new THREE.MeshStandardMaterial({ map: stripes('#6b6b63', '#57574f', 10, true), roughness: 1 }); torso(tweed, 0.75); sleeves(tweed, 0.75); pants(tweed);
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.6, 0.04), mat('#c1121f')); tie.position.set(0, 1.85, 0.88); rig.add(tie);
      shoes(dark);
    } break;
    case 'edinburgh': { // tartan kilt with a sporran and long socks
      const tart = canvasTex((g) => { g.fillStyle = '#9b1b1b'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(20,40,90,0.7)'; for (let i = 0; i < 64; i += 16) { g.fillRect(i, 0, 6, 64); g.fillRect(0, i, 64, 6); } g.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 8; i < 64; i += 16) { g.fillRect(i, 0, 1, 64); g.fillRect(0, i, 64, 1); } });
      torso(white, 0.66); sleeves(white, 0.6);
      const kilt = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.95, 0.65, 24), new THREE.MeshStandardMaterial({ map: tart, roughness: 1 })); kilt.position.y = 0.7; rig.add(kilt);
      const sporran = new THREE.Mesh(sph(0.15), mat('#5a3b22')); sporran.position.set(0, 0.85, 0.88); rig.add(sporran);
      for (const l of [legL, legR]) { const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.35, 10), mat('#f2eee6')); sock.position.y = -0.4; l.add(sock); }
      shoes(dark);
    } break;
    case 'oslo': { // knitted Norwegian jumper and jeans
      const knit = canvasTex((g) => { g.fillStyle = '#1d3557'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#f1faee'; for (let y = 6; y < 64; y += 20) for (let x = 0; x < 64; x += 8) { g.beginPath(); g.moveTo(x + 4, y); g.lineTo(x + 8, y + 4); g.lineTo(x + 4, y + 8); g.lineTo(x, y + 4); g.fill(); } g.fillRect(0, 17, 64, 2); g.fillRect(0, 37, 64, 2); });
      const k = new THREE.MeshStandardMaterial({ map: knit, roughness: 1 }); torso(k, 0.75); sleeves(k, 0.75); pants(mat('#3d5a80')); shoes(mat('#5a3b22'));
    } break;
    case 'bergen': { const y = mat('#f6c90e', { roughness: 0.3 }); torso(y, 0.82); sleeves(y, 0.75); pants(mat('#2b2b2b')); for (const l of [legL, legR]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.4, 12), mat('#1d3557')); b.position.y = -0.45; l.add(b); } shoes(mat('#1d3557')); } break;
    case 'newyork': { // I ❤ NY t-shirt
      const tee = canvasTex((g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#111'; g.font = 'bold 13px sans-serif'; g.fillText('I', 14, 38); g.fillStyle = '#d62828'; g.fillText('♥', 22, 38); g.fillStyle = '#111'; g.fillText('NY', 36, 38); });
      tee.offset.x = 0.62; torso(new THREE.MeshStandardMaterial({ map: tee, roughness: 0.9 }), 0.66); sleeves(white, 0.3); pants(mat('#3d5a80')); shoes(white);
    } break;
    case 'honolulu': { // aloha shirt, shorts and a flower lei
      const aloha = new THREE.MeshStandardMaterial({ map: floral('#e63946', ['#ffffff', '#ffd23f', '#2a9d8f']), roughness: 0.8 }); torso(aloha, 0.66); sleeves(aloha, 0.3);
      shorts(mat('#e9c46a')); shoes(mat('#2a9d8f'), true); thongStrap(mat('#2a9d8f'));
      for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, f = new THREE.Mesh(sph(0.08, 8, 6), mat(['#ff6fa8', '#ffd23f', '#ffffff', '#f77f00'][i % 4])); f.position.set(Math.cos(a) * 0.45, 2.05 - Math.max(0, Math.sin(a)) * 0.15, Math.sin(a) * 0.45 + 0.05); rig.add(f); }
    } break;
    case 'rio': { const j = new THREE.MeshStandardMaterial({ map: stripes('#ffdf00', '#009c3b', 10), roughness: 0.6 }); torso(j, 0.66); sleeves(mat('#009c3b'), 0.3); shorts(mat('#002776')); shoes(white); } break;
    case 'saopaulo': { const h = mat('#6c757d', { roughness: 1 }); torso(h, 0.8); sleeves(h, 0.75); pants(mat('#3d5a80')); shoes(mat('#e63946')); } break;
    case 'venice': {
      const shirt = new THREE.MeshStandardMaterial({ map: stripes('#ffffff', '#c1121f', 6), roughness: 0.8 }); torso(shirt, 0.66); sleeves(shirt, 0.3);
      pants(mat('#111111'));
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.05), mat('#ffd700', { metalness: 0.6, roughness: 0.3 })); mask.position.set(0, 0.11, 0.46); head.add(mask);
      shoes(dark);
    } break;
  }

  // every chef wears a tall white chef's hat
  const toque = hatOn(new THREE.Group(), 0.36);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.4, 0.5, 24), white); band.position.y = 0.18; toque.add(band);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2, puff = new THREE.Mesh(sph(0.3), white); puff.position.set(Math.cos(a) * 0.28, 0.6, Math.sin(a) * 0.28); toque.add(puff); }
  const top = new THREE.Mesh(sph(0.36), white); top.scale.set(1, 0.7, 1); top.position.y = 0.68; toque.add(top);
  for (const o of [band, top]) o.castShadow = true;

  // "!" when he spots you
  const alert = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 8), mat('#ff1f1f', { emissive: '#ff0000', emissiveIntensity: 1 }));
  alert.rotation.x = PI; alert.position.y = 4.3; alert.visible = false; root.add(alert);
  const dotM = new THREE.Mesh(sph(0.1), alert.material); dotM.position.y = -0.4; alert.add(dotM);

  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { root, rig, head, armL, armR, legL, legR, alert };
}

export function animateChef(c, t, move, chasing) {
  const sp = chasing ? 14 : 8;
  const sw = Math.sin(t * sp) * 0.6 * move;
  c.legL.rotation.x = sw; c.legR.rotation.x = -sw;
  c.armL.rotation.x = -sw * 0.6;
  c.armR.rotation.x = chasing ? -2.2 + Math.sin(t * 10) * 0.6 : sw * 0.6; // waves the pan when chasing
  c.rig.rotation.z = Math.sin(t * sp) * 0.06 * move;
  c.rig.position.y = Math.abs(Math.sin(t * sp)) * 0.08 * move;
  c.alert.visible = chasing;
  c.alert.position.y = 4.3 + Math.sin(t * 8) * 0.1;
}
