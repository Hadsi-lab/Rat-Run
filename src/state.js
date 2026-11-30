// Save data (kept in the browser's localStorage).
const KEY = 'ratrun-save-v2';

export const DEFAULTS = {
  cheese: 0,
  unlocked: 0,          // highest level index the player can play
  owned: {},            // gear bought with cheese
  item: null,           // gear on the ITEM button
  look: {
    fur: '#a7a7ad',
    skin: '#ffb3c6',      // ears, nose, hands, feet, tail
    pattern: '#6d6d75',
    design: 'plain',
    hair: 'curly',
    hairColor: '#2b1d14',
    size: 1,
    acc: { head: 'xmashat', neck: 'necklace', body: 'cheeseshirt', legs: 'tutu' },
    accColors: {},
  },
  settings: { volume: 0.7, brightness: 1, track: 'Mouse_Trap 2.0' },
  moonDone: false,
};

function merge(base, over) {
  for (const k in over) {
    const v = over[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object') merge(base[k], v);
    else base[k] = v;
  }
  return base;
}

function load() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* private mode etc. */ }
  return merge(structuredClone(DEFAULTS), saved || {});
}

export const state = load();

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
}

export function resetSave() {
  const fresh = structuredClone(DEFAULTS);
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, fresh);
  save();
}

export const itemOn = () => (state.item && state.owned[state.item] ? state.item : null);
export const gearObj = () => { const i = itemOn(); return i ? { [i]: true } : {}; };
