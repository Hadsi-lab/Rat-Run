// Catalogues: outfits (free), gear (costs cheese), hairstyles, designs, levels.

export const ACCESSORIES = [
  { id: 'softbow',     name: 'Soft bow',      slot: 'head',  icon: '🎀', color: '#ff6fa8' },
  { id: 'cap',         name: 'Backwards cap', slot: 'head',  icon: '🧢', color: '#2f6fe0' },
  { id: 'buckethat',   name: 'Bucket hat',    slot: 'head',  icon: '👒', color: '#e8d39a' },
  { id: 'xmashat',     name: 'X-mas hat',     slot: 'head',  icon: '🎅', color: '#d62828' },
  { id: 'bowtie',      name: 'Hard bow',      slot: 'neck',  icon: '🎗️', color: '#7b2cbf' },
  { id: 'necklace',    name: 'Necklace',      slot: 'neck',  icon: '📿', color: '#ffd23f' },
  { id: 'cheeseshirt', name: 'Cheese shirt',  slot: 'body',  icon: '👕', color: '#ffffff' },
  { id: 'singlet',     name: 'Singlet',       slot: 'body',  icon: '🎽', color: '#3a86ff' },
  { id: 'xmassuit',    name: 'X-mas suit',    slot: 'body',  icon: '🎄', color: '#d62828' },
  { id: 'tutu',        name: 'Tutu',          slot: 'legs',  icon: '🩰', color: '#ffafcc' },
  { id: 'sneakers',    name: 'Sneakers',      slot: 'feet',  icon: '👟', color: '#f1f1f1' },
  { id: 'boots',       name: 'Fluffy boots',  slot: 'feet',  icon: '🥾', color: '#c69c6d' },
  { id: 'watch',       name: 'Watch',         slot: 'wrist', icon: '⌚', color: '#222222' },
  { id: 'wings',       name: 'Fairy wings',   slot: 'back',  icon: '🧚', color: '#bde0fe' },
];
export const accById = Object.fromEntries(ACCESSORIES.map((a) => [a.id, a]));

export const HAIRSTYLES = [
  { id: 'none',     name: 'Bald',     icon: '🥚' },
  { id: 'curly',    name: 'Curly',    icon: '🌀' },
  { id: 'mohawk',   name: 'Mohawk',   icon: '🦔' },
  { id: 'spiky',    name: 'Spiky',    icon: '⚡' },
  { id: 'ponytail', name: 'Ponytail', icon: '🎐' },
  { id: 'bob',      name: 'Bob',      icon: '💇' },
];

export const DESIGNS = [
  { id: 'plain',   name: 'Plain',   icon: '⬜' },
  { id: 'spots',   name: 'Spots',   icon: '🔵' },
  { id: 'stripes', name: 'Stripes', icon: '🦓' },
  { id: 'patches', name: 'Patches', icon: '🐄' },
  { id: 'stars',   name: 'Stars',   icon: '⭐' },
  { id: 'hearts',  name: 'Hearts',  icon: '💗' },
];

export const GEAR = [
  { id: 'skateboard', name: 'Skateboard',    icon: '🛹', price: 40,  desc: 'Zoom around 70% faster.' },
  { id: 'springs',    name: 'Spring shoes',  icon: '🦘', price: 75,  desc: 'Jump way higher.' },
  { id: 'magnet',     name: 'Cheese magnet', icon: '🧲', price: 100, desc: 'Pulls nearby cheese to you.' },
  { id: 'sniffer',    name: 'Key sniffer',   icon: '👃', price: 150, desc: 'Sniffs out how close the key is.' },
  { id: 'jetpack',    name: 'Jetpack',       icon: '🚀', price: 250, desc: 'Hold jump in the air to fly!' },
];

export const SWATCHES = [
  '#ffffff', '#d9d9d9', '#a7a7ad', '#6d6d75', '#3a3a40', '#111111',
  '#f4e1c1', '#d2a679', '#a0522d', '#6b3e26', '#2b1d14', '#ffb3c6',
  '#ff6fa8', '#d62828', '#f77f00', '#ffd23f', '#a7c957', '#2a9d8f',
  '#3a86ff', '#1d3557', '#7b2cbf', '#cdb4db', '#bde0fe', '#90e0ef',
];

// strategy = where the key hides: roof (climb crates), maze (hedge maze), hole (rat hole into courtyard)
export const LEVELS = [
  { id: 'paris', country: 'France', flag: '🇫🇷', city: 'Paris', strategy: 'roof', keyH: 6,
    sky: '#9fd3ff', fog: '#cfe8ff', ground: '#5b5f66', walk: '#cfc8bb', roof: '#56687a',
    buildings: ['#efe3cb', '#ddc9a6', '#f5ecdb', '#cdb894', '#e6d6b8'], hmin: 7, hmax: 14, landmark: 'tower' },
  { id: 'lyon', country: 'France', flag: '🇫🇷', city: 'Lyon', strategy: 'maze',
    sky: '#ffd9a8', fog: '#ffe8c9', ground: '#5d5a58', walk: '#d8c7aa', roof: '#9c4a2b',
    buildings: ['#e9a86b', '#f2c17d', '#d98c5f', '#f5d6a1', '#c96f4a'], hmin: 6, hmax: 12, landmark: 'fountain' },
  { id: 'rome', country: 'Italy', flag: '🇮🇹', city: 'Rome', strategy: 'hole',
    sky: '#ffc98b', fog: '#ffe0b8', ground: '#615a52', walk: '#e3d3b5', roof: '#a3472f',
    buildings: ['#e07a5f', '#f2cc8f', '#d4a373', '#e9c46a', '#c8553d'], hmin: 6, hmax: 13, landmark: 'colosseum' },
  { id: 'venice', country: 'Italy', flag: '🇮🇹', city: 'Venice', strategy: 'roof', keyH: 8,
    sky: '#b8e0f6', fog: '#dff1fb', ground: '#585f66', walk: '#d8d2c4', roof: '#8a3b2c',
    buildings: ['#f4a7b9', '#a8dadc', '#f1e9da', '#ffd6a5', '#cdb4db'], hmin: 8, hmax: 15, landmark: 'canal' },
  { id: 'moon', country: 'Space', flag: '🌙', city: 'The Cheese Moon', moon: true },
];
