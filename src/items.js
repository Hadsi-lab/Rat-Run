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
// chef = what the evil chef wears there. The rest describes how the city looks:
//   styles: building fronts · roofs: flat/pitched/chinese/mixed · trees: normal/palm/cherry/pine/plane/none
//   terrain: beach/fjord/desert · backdrop: scenery beyond the edge · vehicles & props: street life · landmarks: famous places
const C = (o) => ({ hmin: 7, hmax: 14, roofs: 'flat', trees: 'normal', vehicles: ['car'], props: [], ...o });
export const LEVELS = [
  C({ id: 'sydney', country: 'Australia', flag: '🇦🇺', city: 'Sydney', lat: -33.87, lon: 151.21, strategy: 'roof', keyH: 6, chef: 'sydney', driveLeft: true,
    sky: '#8fd3ff', fog: '#cdeeff', ground: '#5c6066', walk: '#e2d3b5', roof: '#6b7c8c', buildings: ['#e8d2a6', '#f4efe6', '#9ec9e2', '#d8b98a', '#c9d6df'], hmin: 8, hmax: 26,
    styles: ['modern', 'modern', 'stone', 'plaster'], trees: 'normal', streetTrees: true, vehicles: ['car', 'car', 'citybus'], props: ['bin', 'bike'], terrain: 'sydneyharbour', landmarks: ['circularquay', 'sydneytower'] }),
  C({ id: 'melbourne', country: 'Australia', flag: '🇦🇺', city: 'Melbourne', lat: -37.81, lon: 144.96, strategy: 'maze', chef: 'melbourne', driveLeft: true,
    sky: '#b7cde0', fog: '#dde7f0', ground: '#55595e', walk: '#c9c4bc', roof: '#4a4f57', buildings: ['#9a8f86', '#b5543c', '#d8cfc4', '#6f7c87', '#c58b5a'], hmin: 7, hmax: 24,
    styles: ['brick', 'stone', 'modern'], streetTrees: true, vehicles: ['car', 'tram', 'tram'], props: ['bike', 'cafetables'], landmarks: ['clock', 'eureka'] }),
  C({ id: 'tokyo', country: 'Japan', flag: '🇯🇵', city: 'Tokyo', lat: 35.68, lon: 139.69, strategy: 'hole', chef: 'tokyo', driveLeft: true,
    sky: '#ffc8dd', fog: '#ffe3ee', ground: '#4f5257', walk: '#d4d0cb', roof: '#3d4148', buildings: ['#e5e5e5', '#b8c0c8', '#f2d0d9', '#a0b4c8', '#d9d2c5'], hmin: 9, hmax: 30,
    styles: ['modern', 'neon', 'plaster'], vehicles: ['car', 'jptaxi'], props: ['vending', 'vending', 'bike'], landmarks: ['redtower', 'shibuya'] }),
  C({ id: 'kyoto', country: 'Japan', flag: '🇯🇵', city: 'Kyoto', lat: 35.01, lon: 135.77, strategy: 'roof', chef: 'kyoto', driveLeft: true,
    sky: '#ffd6c2', fog: '#fff0e6', ground: '#5d5853', walk: '#d8ccb8', roof: '#3b3a3a', buildings: ['#f3ead8', '#8b5e3c', '#e9dcc3', '#6e4b33', '#d6c7a9'], hmin: 4, hmax: 8,
    styles: ['wood', 'machiya', 'plaster'], roofs: 'japanese', trees: 'cherry', streetTrees: true, vehicles: ['car', 'jptaxi'], props: ['stonelantern', 'vending'], backdrop: 'hills', landmarks: ['pagoda', 'goldenpavilion'] }),
  C({ id: 'beijing', country: 'China', flag: '🇨🇳', city: 'Beijing', lat: 39.9, lon: 116.4, strategy: 'maze', keyH: 6, chef: 'beijing',
    sky: '#cfe3f2', fog: '#e6ecef', ground: '#56575a', walk: '#c9c3b6', roof: '#3d3f45', buildings: ['#8a8d91', '#a33b2b', '#c9b18a', '#7b7f86', '#b84a32'], hmin: 4, hmax: 12,
    styles: ['chinese', 'chinese', 'brick'], roofs: 'chinese', trees: 'normal', streetTrees: true, vehicles: ['car', 'tuktuk', 'citybus'], props: ['lanterns', 'bike', 'bike'], backdrop: 'greatwall', landmarks: ['forbiddencity', 'templeofheaven'] }),
  C({ id: 'shanghai', country: 'China', flag: '🇨🇳', city: 'Shanghai', lat: 31.23, lon: 121.47, strategy: 'hole', chef: 'shanghai',
    sky: '#c6dbe9', fog: '#e1e8ee', ground: '#4e5156', walk: '#cfcabf', roof: '#3d3f45', buildings: ['#d8d2c4', '#a7b6c2', '#c48a5c', '#e6e1d6', '#8fa3b3'], hmin: 12, hmax: 40,
    styles: ['modern', 'modern', 'stone', 'chinese'], vehicles: ['car', 'citybus'], props: ['lanterns', 'bike'], landmarks: ['pearltower', 'shanghaitower', 'bund'] }),
  C({ id: 'delhi', country: 'India', flag: '🇮🇳', city: 'Delhi', lat: 28.61, lon: 77.21, strategy: 'roof', keyH: 6, chef: 'delhi', driveLeft: true,
    sky: '#f2d8b8', fog: '#efe0cc', ground: '#5e5a54', walk: '#d6c4a4', roof: '#b07a52', buildings: ['#e8c9a0', '#d98c5f', '#f2e3c6', '#c97b63', '#e9d8a6', '#9fb8a6'], hmin: 5, hmax: 14,
    styles: ['plaster', 'mudbrick', 'brick'], roofs: 'minarets', trees: 'normal', streetTrees: true, vehicles: ['tuktuk', 'tuktuk', 'car', 'citybus'], props: ['stall', 'cow', 'stall', 'lanterns'], landmarks: ['indiagate', 'redfort', 'lotus'] }),
  C({ id: 'agra', country: 'India', flag: '🇮🇳', city: 'Agra', lat: 27.18, lon: 78.04, strategy: 'maze', chef: 'agra', driveLeft: true,
    sky: '#f6dcb6', fog: '#f2e4cf', ground: '#605a52', walk: '#ddc9a6', roof: '#b07a52', buildings: ['#e9c79a', '#d4a373', '#f0dcc0', '#c48a62', '#e2b98f'], hmin: 4, hmax: 10,
    styles: ['plaster', 'mudbrick', 'mudbrick'], roofs: 'minarets', trees: 'palm', vehicles: ['tuktuk', 'tuktuk', 'car'], props: ['cow', 'stall', 'cow'], landmarks: ['tajmahal', 'agrafort'] }),
  C({ id: 'cairo', country: 'Egypt', flag: '🇪🇬', city: 'Cairo', lat: 30.04, lon: 31.24, strategy: 'hole', chef: 'cairo',
    sky: '#f2dcb0', fog: '#f0dfc0', ground: '#6b6358', walk: '#d9c7a2', roof: '#b8a07a', buildings: ['#d9bf8f', '#c9a46e', '#e6d3ad', '#b8875a', '#d2b48c'], hmin: 5, hmax: 14,
    styles: ['mudbrick', 'mudbrick', 'plaster'], roofs: 'minarets', trees: 'palm', vehicles: ['car', 'egtaxi', 'tuktuk'], props: ['stall', 'stall', 'lanterns'], backdrop: 'dunes', landmarks: ['mosque', 'bazaar', 'nile'] }),
  C({ id: 'giza', country: 'Egypt', flag: '🇪🇬', city: 'Giza', lat: 29.98, lon: 31.13, strategy: 'roof', keyH: 6, chef: 'giza',
    sky: '#f7d99c', fog: '#f5e2b8', ground: '#b89a6a', walk: '#e2cc9c', roof: '#c9a46e', buildings: ['#dcc28f', '#c9a46e', '#e8d6ae', '#c29a63'], hmin: 4, hmax: 9,
    styles: ['mudbrick'], roofs: 'minarets', trees: 'palm', vehicles: ['tuktuk', 'egtaxi'], props: ['stall', 'camel', 'camel'], terrain: 'desert', backdrop: 'dunes', noLines: true, landmarks: ['pyramids', 'sphinx'] }),
  C({ id: 'rome', country: 'Italy', flag: '🇮🇹', city: 'Rome', lat: 41.9, lon: 12.5, strategy: 'maze', chef: 'rome',
    sky: '#ffc98b', fog: '#ffe0b8', ground: '#615a52', walk: '#e3d3b5', roof: '#a3472f', buildings: ['#e07a5f', '#f2cc8f', '#d4a373', '#e9c46a', '#c8553d'], hmin: 6, hmax: 13,
    styles: ['plaster', 'stone', 'brick'], roofs: 'tiles', trees: 'pine', vehicles: ['car', 'scooter', 'scooter'], props: ['cafetables', 'scooterparked'], landmarks: ['colosseum', 'pantheon', 'trevi'] }),
  C({ id: 'venice', country: 'Italy', flag: '🇮🇹', city: 'Venice', lat: 45.44, lon: 12.32, strategy: 'hole', keyH: 8, chef: 'venice',
    sky: '#b8e0f6', fog: '#dff1fb', ground: '#585f66', walk: '#d8d2c4', roof: '#8a3b2c', buildings: ['#f4a7b9', '#a8dadc', '#f1e9da', '#ffd6a5', '#cdb4db', '#e9a27a'], hmin: 8, hmax: 15,
    styles: ['plaster', 'brick', 'plaster'], roofs: 'tiles', trees: 'none', vehicles: ['car', 'scooter'], props: ['cafetables', 'gondolapole'], terrain: 'lagoon', landmarks: ['canal', 'stmarks'] }),
  C({ id: 'paris', country: 'France', flag: '🇫🇷', city: 'Paris', lat: 48.86, lon: 2.35, strategy: 'roof', keyH: 6, chef: 'paris',
    sky: '#9fd3ff', fog: '#cfe8ff', ground: '#5b5f66', walk: '#cfc8bb', roof: '#56687a', buildings: ['#efe3cb', '#ddc9a6', '#f5ecdb', '#cdb894', '#e6d6b8'], hmin: 7, hmax: 14,
    styles: ['haussmann', 'haussmann', 'stone'], roofs: 'mansard', trees: 'plane', streetTrees: true, vehicles: ['car', 'scooter'], props: ['morris', 'cafetables'], landmarks: ['tower', 'arc', 'louvre'] }),
  C({ id: 'lyon', country: 'France', flag: '🇫🇷', city: 'Lyon', lat: 45.76, lon: 4.84, strategy: 'maze', chef: 'lyon',
    sky: '#ffd9a8', fog: '#ffe8c9', ground: '#5d5a58', walk: '#d8c7aa', roof: '#9c4a2b', buildings: ['#e9a86b', '#f2c17d', '#d98c5f', '#f5d6a1', '#c96f4a'], hmin: 6, hmax: 12,
    styles: ['plaster', 'stone', 'haussmann'], roofs: 'tiles', trees: 'plane', streetTrees: true, vehicles: ['car', 'tram'], props: ['cafetables', 'bike'], backdrop: 'hills', landmarks: ['fountain', 'basilica'] }),
  C({ id: 'london', country: 'United Kingdom', flag: '🇬🇧', city: 'London', lat: 51.51, lon: -0.13, strategy: 'hole', chef: 'london', driveLeft: true,
    sky: '#c3d3df', fog: '#dde3e8', ground: '#4f5357', walk: '#c2c0ba', roof: '#4d4f55', buildings: ['#b5583f', '#e9e4d8', '#c78a5a', '#8d8f93', '#d9c9a8'], hmin: 7, hmax: 18,
    styles: ['brick', 'brick', 'stucco', 'stone'], roofs: 'pitched', trees: 'plane', streetTrees: true, vehicles: ['bus', 'blackcab', 'car', 'bus'], props: ['phonebox', 'postbox', 'phonebox'], landmarks: ['bigben', 'londoneye', 'towerbridge'] }),
  C({ id: 'edinburgh', country: 'United Kingdom', flag: '🇬🇧', city: 'Edinburgh', lat: 55.95, lon: -3.19, strategy: 'roof', keyH: 6, chef: 'edinburgh', driveLeft: true,
    sky: '#b9c6d2', fog: '#d6dde3', ground: '#4c4f53', walk: '#b8b4ac', roof: '#3f4247', buildings: ['#7d7a73', '#8f8a80', '#6b6863', '#9a948a'], hmin: 7, hmax: 15,
    styles: ['stone', 'stone', 'stone'], roofs: 'pitched', trees: 'pine', vehicles: ['car', 'bus', 'blackcab'], props: ['postbox', 'phonebox'], backdrop: 'hills', landmarks: ['castle', 'scottmonument'] }),
  C({ id: 'oslo', country: 'Norway', flag: '🇳🇴', city: 'Oslo', lat: 59.91, lon: 10.75, strategy: 'maze', chef: 'oslo',
    sky: '#b6d4ea', fog: '#dce9f2', ground: '#55585c', walk: '#c8c6c0', roof: '#3b3e44', buildings: ['#e8e2d6', '#c9a27e', '#b5543c', '#f0d98a', '#9fb4c4'], hmin: 6, hmax: 14,
    styles: ['plaster', 'brick', 'modern', 'clapboard'], roofs: 'mixed', trees: 'pine', streetTrees: true, vehicles: ['car', 'tram'], props: ['bike', 'bike', 'flowerbox'], terrain: 'fjord', backdrop: 'mountains', landmarks: ['operaoslo', 'cityhall'] }),
  C({ id: 'bergen', country: 'Norway', flag: '🇳🇴', city: 'Bergen', lat: 60.39, lon: 5.32, strategy: 'hole', chef: 'bergen',
    sky: '#aac7dc', fog: '#d4e2ec', ground: '#55585c', walk: '#c2bfb8', roof: '#3b3e44', buildings: ['#b0352c', '#f2f0ea', '#e8c25a', '#a8392f', '#d9d4c8', '#c94a3a'], hmin: 4, hmax: 9,
    styles: ['clapboard', 'clapboard', 'clapboard', 'plaster'], roofs: 'pitched', trees: 'pine', vehicles: ['car'], props: ['flowerbox', 'bike', 'boatcrate'], terrain: 'fjord', backdrop: 'mountains', landmarks: ['bryggen', 'fishmarket'] }),
  C({ id: 'newyork', country: 'USA', flag: '🇺🇸', city: 'New York', lat: 40.71, lon: -74.01, strategy: 'roof', keyH: 8, chef: 'newyork',
    sky: '#a9cdea', fog: '#d4e3ef', ground: '#4b4e52', walk: '#bfbcb5', roof: '#45484e', buildings: ['#8a5a44', '#c9b79c', '#9aa5ae', '#6d5245', '#d6cdbd'], hmin: 12, hmax: 48,
    styles: ['brownstone', 'modern', 'stone', 'brownstone'], roofs: 'watertowers', trees: 'normal', vehicles: ['nytaxi', 'nytaxi', 'car', 'nytaxi'], props: ['hydrant', 'hotdog', 'mailbox', 'hydrant'], landmarks: ['liberty', 'empire', 'timessquare'] }),
  C({ id: 'honolulu', country: 'USA', flag: '🇺🇸', city: 'Honolulu', lat: 21.31, lon: -157.86, strategy: 'maze', chef: 'honolulu',
    sky: '#7fd0ff', fog: '#c8efff', ground: '#585b5e', walk: '#e6dcc8', roof: '#c8c2b6', buildings: ['#f7f1e3', '#ffd6a5', '#a8e6cf', '#f4c2c2', '#dfe7ea'], hmin: 6, hmax: 22,
    styles: ['plaster', 'modern', 'plaster'], trees: 'palm', streetTrees: true, vehicles: ['car', 'jeep'], props: ['surfboards', 'tiki'], terrain: 'beach', backdrop: 'diamondhead', landmarks: ['alohatower', 'tikiplaza'] }),
  C({ id: 'rio', country: 'Brazil', flag: '🇧🇷', city: 'Rio de Janeiro', lat: -22.91, lon: -43.17, strategy: 'hole', chef: 'rio',
    sky: '#86d0f5', fog: '#cdeefa', ground: '#55585b', walk: '#e9e4d8', roof: '#b0603f', buildings: ['#f6d55c', '#3caea3', '#ed553b', '#f2e9d8', '#9bc1bc', '#f4a259'], hmin: 6, hmax: 18,
    styles: ['plaster', 'plaster', 'modern'], roofs: 'tiles', trees: 'palm', streetTrees: true, vehicles: ['car', 'citybus'], props: ['coconut', 'surfboards'], terrain: 'beach', backdrop: 'sugarloaf', landmarks: ['selaron', 'arcos'] }),
  C({ id: 'saopaulo', country: 'Brazil', flag: '🇧🇷', city: 'São Paulo', lat: -23.55, lon: -46.63, strategy: 'roof', keyH: 6, chef: 'saopaulo',
    sky: '#b3cde0', fog: '#d9e4ec', ground: '#4f5256', walk: '#cfc9bd', roof: '#45484e', buildings: ['#d6d2c8', '#a9b3ba', '#8d9399', '#e4ddd0', '#bfa98f'], hmin: 12, hmax: 38,
    styles: ['modern', 'stone', 'graffiti', 'modern'], vehicles: ['car', 'citybus', 'car'], props: ['bike', 'coconut'], landmarks: ['masp', 'copan'] }),
  { id: 'moon', country: 'Space', flag: '🌙', city: 'The Cheese Moon', moon: true },
];
export const MOON = LEVELS.length - 1;
// the old 9-stop order, used once to move saved progress onto the new route
export const OLD_ORDER = ['sydney', 'melbourne', 'tokyo', 'kyoto', 'paris', 'lyon', 'rome', 'venice', 'moon'];
