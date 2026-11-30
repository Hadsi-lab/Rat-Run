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
  { id: 'long',     name: 'Long',      icon: '💁' },
  { id: 'wavy',     name: 'Wavy long', icon: '🌊' },
  { id: 'plait',    name: 'Plait',     icon: '🥖' },
  { id: 'braids',   name: 'Two braids', icon: '🎀' },
  { id: 'pigtails', name: 'Pigtails',  icon: '👧' },
  { id: 'bun',      name: 'Bun',       icon: '🍙' },
  { id: 'spacebuns', name: 'Space buns', icon: '🪐' },
  { id: 'afro',     name: 'Afro',      icon: '☁️' },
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
  { id: 'skateboard', name: 'Skateboard',    icon: '🛹', price: 40,  desc: 'ITEM hops on or off. 70% faster.' },
  { id: 'springs',    name: 'Spring shoes',  icon: '🦘', price: 75,  desc: 'ITEM does a super jump.' },
  { id: 'bait',       name: 'Cheese bait',   icon: '🧀', price: 90,  desc: 'ITEM drops smelly cheese. The chef goes for it instead of you.' },
  { id: 'magnet',     name: 'Cheese magnet', icon: '🧲', price: 100, desc: 'ITEM pulls in nearby cheese for 8 seconds.' },
  { id: 'sniffer',    name: 'Key sniffer',   icon: '👃', price: 150, desc: 'ITEM sniffs how close the key is.' },
  { id: 'jetpack',    name: 'Jetpack',       icon: '🚀', price: 250, desc: 'Hold ITEM to fly!' },
];

export const SWATCHES = [
  '#ffffff', '#d9d9d9', '#a7a7ad', '#6d6d75', '#3a3a40', '#111111',
  '#f4e1c1', '#d2a679', '#a0522d', '#6b3e26', '#2b1d14', '#ffb3c6',
  '#ff6fa8', '#d62828', '#f77f00', '#ffd23f', '#a7c957', '#2a9d8f',
  '#3a86ff', '#1d3557', '#7b2cbf', '#cdb4db', '#bde0fe', '#90e0ef',
];

// strategy = where the key hides: roof (climb crates), maze (hedge maze), hole (rat hole into courtyard)
// chef = what the evil chef wears in that city
export const LEVELS = [
  { id: 'sydney', country: 'Australia', flag: '🇦🇺', city: 'Sydney', lat: -33.87, lon: 151.21, strategy: 'roof', keyH: 6, chef: 'sydney', driveLeft: true,
    sky: '#8fd3ff', fog: '#cdeeff', ground: '#5c6066', walk: '#e2d3b5', roof: '#6b7c8c',
    buildings: ['#e8d2a6', '#f4efe6', '#9ec9e2', '#d8b98a', '#c9d6df'], hmin: 7, hmax: 16, landmark: 'opera' },
  { id: 'melbourne', country: 'Australia', flag: '🇦🇺', city: 'Melbourne', lat: -37.81, lon: 144.96, strategy: 'maze', chef: 'melbourne', driveLeft: true,
    sky: '#b7cde0', fog: '#dde7f0', ground: '#55595e', walk: '#c9c4bc', roof: '#4a4f57',
    buildings: ['#9a8f86', '#b5543c', '#d8cfc4', '#6f7c87', '#c58b5a'], hmin: 7, hmax: 15, landmark: 'clock' },
  { id: 'tokyo', country: 'Japan', flag: '🇯🇵', city: 'Tokyo', lat: 35.68, lon: 139.69, strategy: 'hole', chef: 'tokyo', driveLeft: true,
    sky: '#ffc8dd', fog: '#ffe3ee', ground: '#4f5257', walk: '#d4d0cb', roof: '#3d4148',
    buildings: ['#e5e5e5', '#b8c0c8', '#f2d0d9', '#a0b4c8', '#d9d2c5'], hmin: 9, hmax: 18, landmark: 'redtower' },
  { id: 'kyoto', country: 'Japan', flag: '🇯🇵', city: 'Kyoto', lat: 35.01, lon: 135.77, strategy: 'maze', chef: 'kyoto', driveLeft: true,
    sky: '#ffd6c2', fog: '#fff0e6', ground: '#5d5853', walk: '#d8ccb8', roof: '#3b3a3a',
    buildings: ['#f3ead8', '#8b5e3c', '#e9dcc3', '#6e4b33', '#d6c7a9'], hmin: 4, hmax: 8, landmark: 'pagoda' },
  { id: 'paris', country: 'France', flag: '🇫🇷', city: 'Paris', lat: 48.86, lon: 2.35, strategy: 'roof', keyH: 6, chef: 'paris',
    sky: '#9fd3ff', fog: '#cfe8ff', ground: '#5b5f66', walk: '#cfc8bb', roof: '#56687a',
    buildings: ['#efe3cb', '#ddc9a6', '#f5ecdb', '#cdb894', '#e6d6b8'], hmin: 7, hmax: 14, landmark: 'tower' },
  { id: 'lyon', country: 'France', flag: '🇫🇷', city: 'Lyon', lat: 45.76, lon: 4.84, strategy: 'maze', chef: 'lyon',
    sky: '#ffd9a8', fog: '#ffe8c9', ground: '#5d5a58', walk: '#d8c7aa', roof: '#9c4a2b',
    buildings: ['#e9a86b', '#f2c17d', '#d98c5f', '#f5d6a1', '#c96f4a'], hmin: 6, hmax: 12, landmark: 'fountain' },
  { id: 'rome', country: 'Italy', flag: '🇮🇹', city: 'Rome', lat: 41.9, lon: 12.5, strategy: 'hole', chef: 'rome',
    sky: '#ffc98b', fog: '#ffe0b8', ground: '#615a52', walk: '#e3d3b5', roof: '#a3472f',
    buildings: ['#e07a5f', '#f2cc8f', '#d4a373', '#e9c46a', '#c8553d'], hmin: 6, hmax: 13, landmark: 'colosseum' },
  { id: 'venice', country: 'Italy', flag: '🇮🇹', city: 'Venice', lat: 45.44, lon: 12.32, strategy: 'roof', keyH: 8, chef: 'venice',
    sky: '#b8e0f6', fog: '#dff1fb', ground: '#585f66', walk: '#d8d2c4', roof: '#8a3b2c',
    buildings: ['#f4a7b9', '#a8dadc', '#f1e9da', '#ffd6a5', '#cdb4db'], hmin: 8, hmax: 15, landmark: 'canal' },
  { id: 'moon', country: 'Space', flag: '🌙', city: 'The Cheese Moon', moon: true },
];
export const MOON = LEVELS.length - 1;
