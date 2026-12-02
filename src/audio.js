// All sounds are made in code with the Web Audio API (no sound files needed).
let ctx = null, master, sfx, musicBus, noiseBuf;
let volume = 0.7;
let track = null, timer = null, step = 0, nextTime = 0;

const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function parse(seq) {
  return seq.split(/\s+/).filter((s) => s && s !== '|').map((s) => {
    if (s === '.') return null;
    const m = s.match(/^([A-G]#?)(\d)$/);
    return NOTE[m[1]] + 12 * (+m[2] + 1);
  });
}

// Each token is an eighth note. "." is a rest.
export const TRACKS = {
  'Mouse_Trap 2.0': {
    bpm: 150, leadWave: 'square', bassWave: 'triangle',
    lead: parse('A4 C5 E5 C5 A4 . E5 D5 | C5 A4 F4 A4 C5 . D5 C5 | B4 D5 G5 D5 B4 . D5 E5 | E5 . B4 . G#4 . E4 . | A4 C5 E5 A5 G5 E5 C5 E5 | F5 E5 D5 C5 A4 . C5 . | B4 . D5 . G5 F5 E5 D5 | E5 . . . . . . .'),
    bass: parse('A2 A2 A3 A2 A2 A2 A3 A2 | F2 F2 F3 F2 F2 F2 F3 F2 | G2 G2 G3 G2 G2 G2 G3 G2 | E2 E2 E3 E2 E2 E2 E3 E2 | A2 A2 A3 A2 A2 A2 A3 A2 | F2 F2 F3 F2 F2 F2 F3 F2 | G2 G2 G3 G2 G2 G2 G3 G2 | E2 E2 E3 E2 E2 E2 E3 E2'),
  },
  'Cheese Groove': {
    bpm: 118, leadWave: 'triangle', bassWave: 'square',
    lead: parse('E5 . G5 E5 D5 . C5 . | D5 . E5 . G4 . . . | A4 . C5 A4 G4 . E4 . | G4 . A4 C5 . . . . | E5 . G5 E5 D5 . C5 . | D5 . E5 . G5 . A5 . | G5 . E5 . D5 . C5 . | C5 . . . . . . .'),
    bass: parse('C3 . C3 G2 C3 . G2 . | G2 . G2 D3 G2 . D3 . | A2 . A2 E3 A2 . E3 . | F2 . F2 C3 G2 . G2 . | C3 . C3 G2 C3 . G2 . | G2 . G2 D3 G2 . D3 . | F2 . F2 C3 G2 . G2 . | C3 . G2 . C3 . . .'),
  },
  'Moon Lullaby': {
    bpm: 84, leadWave: 'sine', bassWave: 'triangle', soft: true,
    lead: parse('E5 G5 B5 G5 D5 G5 B5 G5 | C5 E5 A5 E5 B4 D5 G5 D5 | A4 C5 E5 C5 B4 D5 F#5 D5 | E5 . G5 . E5 . . .'),
    bass: parse('E3 . . . D3 . . . | C3 . . . B2 . . . | A2 . . . B2 . . . | E2 . . . . . . .'),
  },
};
export const TRACK_NAMES = [...Object.keys(TRACKS), 'Off'];

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = volume; master.connect(ctx.destination);
  sfx = ctx.createGain(); sfx.gain.value = 0.9; sfx.connect(master);
  musicBus = ctx.createGain(); musicBus.gain.value = 0.32; musicBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  if (track) playTrack(track);
}

export function setVolume(v) { volume = v; if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.02); }

function tone(freq, t, dur, { type = 'square', vol = 0.2, bus = sfx, slideTo = null } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
}
function noise(t, dur, vol, bus = sfx, hp = 6000) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(bus); s.start(t); s.stop(t + dur);
}

const ok = () => ctx && ctx.state === 'running';

// The cheese "coin" sound.
export function coin() {
  if (!ok()) return; const t = ctx.currentTime;
  tone(988, t, 0.08, { vol: 0.16 });
  tone(1319, t + 0.07, 0.32, { vol: 0.16 });
}
export function bigCoin() {
  if (!ok()) return; const t = ctx.currentTime;
  [988, 1319, 1568, 1976].forEach((f, i) => tone(f, t + i * 0.06, 0.25, { vol: 0.14 }));
}
export function jump() {
  if (!ok()) return; tone(300, ctx.currentTime, 0.18, { type: 'square', vol: 0.07, slideTo: 700 });
}
export function keyFound() {
  if (!ok()) return; const t = ctx.currentTime;
  [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.11, 0.35, { type: 'triangle', vol: 0.22 }));
}
export function buy() {
  if (!ok()) return; const t = ctx.currentTime;
  tone(660, t, 0.1, { vol: 0.15 }); tone(880, t + 0.1, 0.1, { vol: 0.15 }); tone(1320, t + 0.2, 0.3, { vol: 0.15 });
}
export function chefAlert() {
  if (!ok()) return; const t = ctx.currentTime;
  tone(220, t, 0.18, { type: 'sawtooth', vol: 0.12, slideTo: 260 }); tone(160, t + 0.18, 0.35, { type: 'sawtooth', vol: 0.12, slideTo: 110 });
}
export function caught() {
  if (!ok()) return; const t = ctx.currentTime;
  [392, 370, 349, 330].forEach((f, i) => tone(f, t + i * 0.28, i === 3 ? 0.8 : 0.3, { type: 'sawtooth', vol: 0.1, slideTo: i === 3 ? 250 : null }));
}
export function meow() {
  if (!ok()) return; const t = ctx.currentTime;
  tone(600, t, 0.25, { type: 'sawtooth', vol: 0.07, slideTo: 900 }); tone(900, t + 0.22, 0.35, { type: 'sawtooth', vol: 0.07, slideTo: 450 });
}
export function bark() {
  if (!ok()) return; const t = ctx.currentTime;
  for (const d of [0, 0.22]) { tone(260, t + d, 0.12, { type: 'square', vol: 0.12, slideTo: 140 }); noise(t + d, 0.1, 0.12, sfx, 900); }
}
export function honk() {
  if (!ok()) return; const t = ctx.currentTime;
  tone(415, t, 0.35, { type: 'square', vol: 0.1 }); tone(349, t, 0.35, { type: 'square', vol: 0.1 });
}
export function squish() {
  if (!ok()) return; const t = ctx.currentTime;
  tone(500, t, 0.25, { type: 'sine', vol: 0.25, slideTo: 80 }); noise(t, 0.15, 0.15, sfx, 300);
}
export function squeak() {
  if (!ok()) return; const t = ctx.currentTime;
  tone(1800, t, 0.08, { type: 'sine', vol: 0.12, slideTo: 2600 }); tone(2200, t + 0.1, 0.1, { type: 'sine', vol: 0.1, slideTo: 3000 });
}
export function click() { if (ok()) tone(880, ctx.currentTime, 0.05, { type: 'triangle', vol: 0.1 }); }
export function nope() { if (ok()) tone(200, ctx.currentTime, 0.2, { type: 'sawtooth', vol: 0.08, slideTo: 120 }); }
export function whoosh() {
  if (!ok()) return; const t = ctx.currentTime;
  noise(t, 1.2, 0.25, sfx, 400); tone(120, t, 1.5, { type: 'sawtooth', vol: 0.05, slideTo: 600 });
}
let jetT = 0;
export function jet() {
  if (!ok()) return; const t = ctx.currentTime; if (t - jetT < 0.07) return; jetT = t;
  noise(t, 0.12, 0.08, sfx, 800);
}

// ---- music sequencer ----
export function playTrack(name) {
  track = name;
  if (timer) { clearInterval(timer); timer = null; }
  if (!ctx || !TRACKS[name]) return;
  step = 0; nextTime = ctx.currentTime + 0.1;
  const tr = TRACKS[name];
  const stepDur = 60 / tr.bpm / 2;
  timer = setInterval(() => {
    if (ctx.state !== 'running') return;
    while (nextTime < ctx.currentTime + 0.15) {
      const i = step % tr.lead.length;
      const ln = tr.lead[i], bn = tr.bass[step % tr.bass.length];
      if (ln) tone(mtof(ln), nextTime, stepDur * 0.9, { type: tr.leadWave, vol: tr.soft ? 0.25 : 0.12, bus: musicBus });
      if (bn) tone(mtof(bn), nextTime, stepDur * 0.95, { type: tr.bassWave, vol: tr.soft ? 0.25 : 0.2, bus: musicBus });
      if (!tr.soft) {
        if (step % 2 === 1) noise(nextTime, 0.04, 0.05, musicBus);
        if (step % 4 === 0) tone(110, nextTime, 0.15, { type: 'sine', vol: 0.5, bus: musicBus, slideTo: 40 });
        if (step % 4 === 2) noise(nextTime, 0.12, 0.12, musicBus, 1500);
      }
      nextTime += stepDur; step++;
    }
  }, 25);
}
