// The other rats who live in each city, and the shopkeeper rat.
import { ACCESSORIES } from './items.js';

// The shopkeeper always looks the same (a brown rat with little round glasses); only his clothes change.
const KEEPER = { fur: '#8a6a4a', skin: '#e7a6a2', pattern: '#5a4330', design: 'plain', hair: 'none', hairColor: '#2b1d14', size: 1.6, glasses: true, acc: {} };
const OUTFITS = {
  sydney:    { shirt: '#2a9d8f', pattern: 'floral', b: '#ffd23f', hat: 'cork', hatColor: '#b5895a' },
  melbourne: { shirt: '#3a3a3a', hat: 'beanie', hatColor: '#c1121f', scarf: '#1d3557' },
  tokyo:     { shirt: '#1d3557', long: true, hat: 'headband' },
  kyoto:     { shirt: '#7b2cbf', pattern: 'floral', b: '#f2a7c3', long: true, hat: 'kasa', hatColor: '#d9b26f' },
  beijing:   { shirt: '#b3261e', long: true, hat: 'bowler', hatColor: '#111111' },
  shanghai:  { shirt: '#1f4e8c', pattern: 'floral', b: '#e1a92a', long: true, hat: 'conical', hatColor: '#d9b26f' },
  delhi:     { shirt: '#f77f00', long: true, hat: 'turban', hatColor: '#e63946', scarf: '#ffd23f' },
  agra:      { shirt: '#2a9d8f', long: true, hat: 'turban', hatColor: '#f4f1ea' },
  cairo:     { shirt: '#f4f1ea', long: true, hat: 'fez', hatColor: '#b3261e' },
  giza:      { shirt: '#c2a878', hat: 'pith', hatColor: '#d9c49a', scarf: '#f4f1ea' },
  rome:      { shirt: '#f4f1ea', pattern: 'stripes', b: '#1d3557', hat: 'flatcap', hatColor: '#5a4a3a' },
  venice:    { shirt: '#ffffff', pattern: 'stripes', b: '#c1121f', hat: 'boater', hatColor: '#e9c46a', scarf: '#c1121f' },
  paris:     { shirt: '#1d3557', pattern: 'stripes', b: '#ffffff', hat: 'beret', hatColor: '#111111', scarf: '#d62828' },
  lyon:      { shirt: '#a3472f', hat: 'beret', hatColor: '#2b2b2b', bowtie: '#1d3557' },
  london:    { shirt: '#2b2b2b', long: true, hat: 'bowler', hatColor: '#111111', bowtie: '#c1121f' },
  edinburgh: { shirt: '#9b1b1b', pattern: 'check', b: '#1d3557', hat: 'tam', hatColor: '#1d3557' },
  oslo:      { shirt: '#1d3557', pattern: 'knit', b: '#ffffff', hat: 'beanie', hatColor: '#ffffff', pom: '#c1121f' },
  bergen:    { shirt: '#f6c90e', long: true, hat: 'fisher', hatColor: '#f6c90e' },
  newyork:   { shirt: '#e63946', hat: 'cap', hatColor: '#1d3557' },
  honolulu:  { shirt: '#e63946', pattern: 'floral', b: '#ffffff', hat: 'strawsun', lei: true },
  rio:       { shirt: '#ffdf00', pattern: 'stripes', b: '#009c3b', hat: 'panama', hatColor: '#f2ead2' },
  saopaulo:  { shirt: '#6c757d', hat: 'cap', hatColor: '#e63946', scarf: '#ffffff' },
  moon:      { shirt: '#f4f4f2', long: true, hat: 'helmet' },
};
export const keeperLook = (cityId) => ({ ...KEEPER, outfit: OUTFITS[cityId] || OUTFITS.paris });

export const GREETINGS = {
  Australia: "G'day, mate! Fancy some gear?", Japan: 'Irasshaimase! Welcome!', China: 'Nǐ hǎo! Take a look!', India: 'Namaste! What can I get you?',
  Egypt: 'Ahlan! Best prices in the bazaar!', Italy: 'Ciao! Bellissimo stuff here!', France: 'Bonjour! Something for you?', 'United Kingdom': 'Hello, love! Have a browse.',
  Norway: 'Hei hei! Welcome in!', USA: 'Hey there! Whaddya need?', Brazil: 'Olá! Tudo bem? Take a look!', Space: 'Welcome to the only shop on the moon!',
};

// ---- other rats: random fur, sometimes hair and accessories, just like the player can design ----
const FURS = ['#857a6f', '#a7a7ad', '#f4f1ea', '#2a2624', '#7a5a3e', '#d9a95b', '#6d6d75', '#b08a6a', '#3a3a40'];
const FUN = ['#ff6fa8', '#3a86ff', '#a7c957', '#cdb4db', '#90e0ef', '#f77f00'];
const HAIRS = ['curly', 'mohawk', 'spiky', 'ponytail', 'bob', 'long', 'bun', 'pigtails', 'afro'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
export function randomRatLook() {
  const fur = Math.random() < 0.12 ? pick(FUN) : pick(FURS);
  const look = { fur, skin: '#e7a6a2', pattern: pick(FURS), design: Math.random() < 0.25 ? pick(['spots', 'patches', 'stripes']) : 'plain',
    hair: Math.random() < 0.3 ? pick(HAIRS) : 'none', hairColor: pick(['#2b1d14', '#7a4b26', '#d9b26f', '#111', '#b5472a', '#ff6fa8']),
    size: 0.8 + Math.random() * 0.35, acc: {}, accColors: {}, lite: true };
  const slots = [...new Set(ACCESSORIES.map((a) => a.slot))];
  for (const slot of slots) if (Math.random() < 0.3) { const a = pick(ACCESSORIES.filter((x) => x.slot === slot)); look.acc[slot] = a.id; if (Math.random() < 0.5) look.accColors[a.id] = pick([...FUN, '#e63946', '#ffd23f', '#2a9d8f']); }
  return look;
}
export const SQUEAKS = ['🐭 Squeak! Hi there!', '🐀 "Nice outfit!"', '🐭 "Watch out for the chef!"', '🐀 "Have you tried the cheese here?"', '🐭 "Heading to the moon too?"', '🐀 *friendly sniff*', '🐭 "Cheese o\'clock!"'];
