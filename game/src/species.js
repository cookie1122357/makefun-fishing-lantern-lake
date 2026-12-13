// The lake's cast of characters: fish species with their own colours,
// shapes and tempers, the three spots you can fish, and the tackle shop.
// Every name here is invented for Lantern Lake.

export const SPECIES = [
  { id: 'minnow', name: 'Ember Minnow', body: '#f2a65a', belly: '#ffe3b3', fin: '#d97b36', pattern: 'stripe',
    size: [0.10, 0.22], weight: [0.05, 0.30], value: 3, fight: 0.25, depth: [0.15, 0.45], rarity: 1,
    spots: { dock: 10, reeds: 8, bell: 3 }, phases: { dawn: 8, morning: 10, noon: 6, dusk: 8, night: 2 },
    note: 'Quick as a struck match, gone as fast.' },
  { id: 'perch', name: 'Lantern Perch', body: '#e8b64c', belly: '#fff0c4', fin: '#b97e26', pattern: 'bars',
    size: [0.22, 0.42], weight: [0.3, 1.1], value: 8, fight: 0.45, depth: [0.25, 0.6], rarity: 1,
    spots: { dock: 9, reeds: 7, bell: 5 }, phases: { dawn: 10, morning: 8, noon: 5, dusk: 9, night: 3 },
    note: 'It glows faintly where the lantern light lands.' },
  { id: 'trout', name: 'Mist Trout', body: '#7fb2c9', belly: '#e8f4f8', fin: '#4a7d99', pattern: 'spots',
    size: [0.35, 0.65], weight: [0.8, 2.6], value: 18, fight: 0.7, depth: [0.35, 0.75], rarity: 2,
    spots: { dock: 4, reeds: 6, bell: 8 }, phases: { dawn: 9, morning: 6, noon: 3, dusk: 8, night: 4 },
    note: 'Cold-water silver, shy of a noisy cast.' },
  { id: 'catfish', name: 'Bell Catfish', body: '#5d6e8c', belly: '#c9d4e4', fin: '#3c4a63', pattern: 'whiskers',
    size: [0.5, 0.95], weight: [1.8, 6.5], value: 30, fight: 0.85, depth: [0.6, 0.95], rarity: 2,
    spots: { dock: 2, reeds: 4, bell: 10 }, phases: { dawn: 4, morning: 3, noon: 2, dusk: 8, night: 10 },
    note: 'It rings the deep bell buoy when it rolls.' },
  { id: 'koi', name: 'Paper Koi', body: '#f6f0e6', belly: '#ffffff', fin: '#e4572e', pattern: 'patches',
    size: [0.4, 0.7], weight: [1.2, 3.8], value: 55, fight: 0.6, depth: [0.2, 0.5], rarity: 3,
    spots: { dock: 5, reeds: 6, bell: 2 }, phases: { dawn: 6, morning: 7, noon: 8, dusk: 6, night: 2 },
    note: 'White as a folded letter, sealed in orange.' },
  { id: 'pike', name: 'Reed Pike', body: '#6f9e57', belly: '#e6f0d2', fin: '#476b34', pattern: 'longjaw',
    size: [0.6, 1.05], weight: [2.2, 7.5], value: 48, fight: 1.0, depth: [0.3, 0.65], rarity: 3,
    spots: { dock: 1, reeds: 11, bell: 4 }, phases: { dawn: 8, morning: 5, noon: 4, dusk: 9, night: 3 },
    note: 'An ambush with teeth. Ease off when it runs.' },
  { id: 'gold', name: 'Dawnmother', body: '#ffd94d', belly: '#fff6cf', fin: '#e8a317', pattern: 'crown',
    size: [0.7, 1.1], weight: [3.5, 9.0], value: 160, fight: 1.15, depth: [0.4, 0.8], rarity: 5,
    spots: { dock: 1, reeds: 1, bell: 2 }, phases: { dawn: 6, morning: 1, noon: 0, dusk: 3, night: 1 },
    note: 'The lake keeps one golden elder. Dawn is her hour.' },
];

export const SPOTS = [
  { id: 'dock', name: 'Lantern Dock', key: '1', blurb: 'Warm shallows by the lamps. Perch and minnows gather.',
    sky: ['#2b3a67', '#e8906f'], water: ['#2e6f8e', '#123a52'], hill: '#33415e' },
  { id: 'reeds', name: 'Reed Hollow', key: '2', blurb: 'Green cover, pike country. Cast soft or spook them.',
    sky: ['#274b5c', '#d9b26a'], water: ['#2f7d6b', '#113f38'], hill: '#2c4a3e' },
  { id: 'bell', name: 'Deep Bell Buoy', key: '3', blurb: 'Cold and deep. Catfish and trout, long fights.',
    sky: ['#1e2c52', '#c97b8a'], water: ['#27567e', '#0b2742'], hill: '#26334f' },
];

export const PHASES = [
  { id: 'dawn', name: 'Dawn', sun: 0.12, tint: 'rgba(255,150,90,0.10)' },
  { id: 'morning', name: 'Morning', sun: 0.45, tint: 'rgba(255,230,160,0.05)' },
  { id: 'noon', name: 'Noon', sun: 0.85, tint: 'rgba(180,220,255,0.04)' },
  { id: 'dusk', name: 'Dusk', sun: 0.18, tint: 'rgba(255,110,80,0.13)' },
  { id: 'night', name: 'Lantern Night', sun: -0.2, tint: 'rgba(20,30,80,0.28)' },
];

export const WEATHERS = [
  { id: 'clear', name: 'Clear', bite: 1.0, ripple: 0.6 },
  { id: 'breeze', name: 'Breeze', bite: 1.15, ripple: 1.3 },
  { id: 'rain', name: 'Soft Rain', bite: 1.35, ripple: 2.0 },
  { id: 'mist', name: 'Mist', bite: 0.9, ripple: 0.35 },
];

// Tackle: bait widens the fish's interest and the bite window, rods widen
// the safe tension band and the cast, line raises the snap limit.
export const SHOP = [
  { id: 'bait1', kind: 'bait', tier: 1, name: 'Bread Crumb', price: 0, desc: 'Humble. Minnows approve.', attract: 90, window: 0.85 },
  { id: 'bait2', kind: 'bait', tier: 2, name: 'Garden Worm', price: 25, desc: 'Perch and trout come looking.', attract: 130, window: 1.0 },
  { id: 'bait3', kind: 'bait', tier: 3, name: 'Glow Grub', price: 70, desc: 'Shines at depth. Catfish notice.', attract: 175, window: 1.15 },
  { id: 'bait4', kind: 'bait', tier: 4, name: 'Moon Shrimp', price: 150, desc: 'Koi and the Dawnmother stir.', attract: 230, window: 1.3 },
  { id: 'rod1', kind: 'rod', tier: 1, name: 'Bamboo Rod', price: 0, desc: 'Grandfather\'s. Honest bend.', band: 0.30, cast: 0.72 },
  { id: 'rod2', kind: 'rod', tier: 2, name: 'Cedar Rod', price: 60, desc: 'Wider safe band, longer cast.', band: 0.38, cast: 0.85 },
  { id: 'rod3', kind: 'rod', tier: 3, name: 'Lantern Rod', price: 160, desc: 'Forgiving tip, reaches the bell.', band: 0.47, cast: 1.0 },
  { id: 'line1', kind: 'line', tier: 1, name: 'Twine Line', price: 0, desc: 'Snaps if you bully it.', snap: 1.0 },
  { id: 'line2', kind: 'line', tier: 2, name: 'Silk Line', price: 45, desc: 'Holds through a surge.', snap: 1.45 },
  { id: 'line3', kind: 'line', tier: 3, name: 'Bell Wire', price: 120, desc: 'Nearly unbreakable. Nearly.', snap: 2.0 },
];

export function gearOf(state, kind) {
  const tier = state.gear[kind];
  return SHOP.find((g) => g.kind === kind && g.tier === tier);
}

export function speciesFor(rng, spotId, phaseId, baitTier) {
  const pairs = [];
  for (const sp of SPECIES) {
    let w = (sp.spots[spotId] ?? 0) * (sp.phases[phaseId] ?? 0);
    if (sp.rarity >= 3) w *= 0.35 + baitTier * 0.28; // fine bait wakes rare fish
    if (w > 0) pairs.push([w, sp]);
  }
  return rng.weighted(pairs);
}
