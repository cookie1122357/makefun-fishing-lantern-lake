// The living lake: game state, the fish school under the surface, the
// day clock that walks dawn to lantern night, weather, and particles.

import { makeRng, clamp } from './random.js';
import { SPECIES, SPOTS, PHASES, WEATHERS, speciesFor } from './species.js';

export const VIEW = { w: 1280, h: 800, waterY: 452, floorY: 776 };
export const DAY_SECONDS = 300; // one full dawn-to-night ledger day

export function newGame(seed) {
  const rng = makeRng(seed);
  const state = {
    seed, rng, time: 0,
    screen: 'title', // title | play | catch | shop | log | help | dayend
    paused: false,
    spotIndex: 0,
    dayT: 0.02, // 0..1 across the phases
    weather: WEATHERS[0], weatherT: 40,
    coins: 30, dayValue: 0, catches: 0, escapes: 0,
    gear: { bait: 1, rod: 1, line: 1 },
    owned: new Set(['bait1', 'rod1', 'line1']),
    log: [], best: null,
    aim: { x: 820, y: VIEW.waterY + 30 },
    cast: null, // the fishing state machine lives here (see fishing.js)
    school: [], particles: [], ripples: [], floaters: [],
    lightning: 0, lightningX: 900, // rain flash, decays in updateWorld
    banner: null, message: 'Hold SPACE or mouse to charge, release to cast.',
    messageT: 6,
    stats: { casts: 0, bites: 0, hooks: 0 },
  };
  stockSchool(state);
  return state;
}

export function spotOf(state) { return SPOTS[state.spotIndex]; }
export function phaseOf(state) {
  const idx = Math.min(PHASES.length - 1, Math.floor(state.dayT * PHASES.length));
  return PHASES[idx];
}

export function makeFish(state, sp) {
  const rng = state.rng;
  const depthFrac = rng.range(sp.depth[0], sp.depth[1]);
  const sizeFrac = Math.pow(rng.next(), 0.7); // small ones are common
  const len = sp.size[0] + (sp.size[1] - sp.size[0]) * sizeFrac;
  const weight = sp.weight[0] + (sp.weight[1] - sp.weight[0]) * Math.pow(sizeFrac, 1.6);
  return {
    sp, len, weight,
    value: Math.max(1, Math.round(sp.value * (0.5 + sizeFrac * 1.1))),
    x: rng.range(340, 1220),
    y: VIEW.waterY + 40 + depthFrac * (VIEW.floorY - VIEW.waterY - 70),
    homeY: 0, dir: rng.chance(0.5) ? 1 : -1,
    speed: rng.range(14, 34) * (1.2 - sp.fight * 0.4),
    phase: rng.range(0, Math.PI * 2),
    mood: 'cruise', // cruise | curious | nibbling | hooked | fleeing
    interest: 0, nibbleT: 0, fleeT: 0,
  };
}

export function stockSchool(state) {
  state.school = [];
  const spot = spotOf(state), phase = phaseOf(state);
  for (let i = 0; i < 16; i++) {
    const sp = speciesFor(state.rng, spot.id, phase.id, state.gear.bait);
    const fish = makeFish(state, sp);
    fish.homeY = fish.y;
    state.school.push(fish);
  }
}

export function splash(state, x, y, n, color) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x, y, vx: state.rng.range(-70, 70), vy: state.rng.range(-190, -40),
      g: 520, life: state.rng.range(0.35, 0.8), t: 0,
      r: state.rng.range(1.5, 3.6), color: color || '#dff3ff',
    });
  }
  state.ripples.push({ x, y, r: 6, max: state.rng.range(46, 78), t: 0 });
}

export function floater(state, x, y, text, color, size) {
  state.floaters.push({ x, y, text, color: color || '#fff', size: size || 26, t: 0, life: 1.6 });
}

export function say(state, text, seconds) {
  state.message = text;
  state.messageT = seconds ?? 4;
}

export function updateWorld(state, dt) {
  state.time += dt;
  if (state.screen === 'play' && !state.paused) {
    state.dayT += dt / DAY_SECONDS;
    if (state.dayT >= 1) { state.dayT = 1; state.screen = 'dayend'; }
    state.weatherT -= dt;
    if (state.weatherT <= 0) {
      state.weather = state.rng.pick(WEATHERS);
      state.weatherT = state.rng.range(45, 80);
      say(state, `Weather turns: ${state.weather.name}.`, 3.5);
    }
  }
  if (state.messageT > 0) state.messageT -= dt;
  if (state.banner) { state.banner.t += dt; if (state.banner.t > state.banner.life) state.banner = null; }

  // Fish cruise, wander, and drift back to their home depth.
  for (const f of state.school) {
    f.phase += dt * (2.2 + f.sp.fight);
    if (f.mood === 'hooked') continue; // fishing.js steers the hooked fish
    let vx = f.dir * f.speed;
    if (f.mood === 'fleeing') { vx = f.dir * 260; f.fleeT -= dt; if (f.fleeT <= 0) f.mood = 'cruise'; }
    if (f.mood === 'curious' || f.mood === 'nibbling') vx *= 0.25;
    f.x += vx * dt;
    f.y += Math.sin(f.phase * 0.7) * 6 * dt + (f.homeY - f.y) * dt * 0.4;
    if (f.x < 330) { f.x = 330; f.dir = 1; }
    if (f.x > 1245) { f.x = 1245; f.dir = -1; }
    f.y = clamp(f.y, VIEW.waterY + 26, VIEW.floorY - 24);
  }
  // Ambient rain and breeze ripples.
  if (state.weather.id === 'rain' && state.rng.chance(dt * 14)) {
    state.ripples.push({ x: state.rng.range(300, 1260), y: VIEW.waterY + state.rng.range(4, 60), r: 3, max: 26, t: 0 });
  }
  // Occasional lightning while it rains; purely visual, no bite effect.
  if (state.lightning > 0) state.lightning = Math.max(0, state.lightning - dt * 2.6);
  else if (state.weather.id === 'rain' && state.rng.chance(dt * 0.07)) {
    state.lightning = 1;
    state.lightningX = state.rng.range(520, 1140);
  }
  for (const p of state.particles) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  state.particles = state.particles.filter((p) => p.t < p.life);
  for (const r of state.ripples) { r.t += dt; r.r += (r.max - r.r) * dt * 2.4; }
  state.ripples = state.ripples.filter((r) => r.t < 1.15);
  for (const f of state.floaters) { f.t += dt; f.y -= 34 * dt; }
  state.floaters = state.floaters.filter((f) => f.t < f.life);
}

export function speciesSeen(state) {
  return new Set(state.log.map((e) => e.sp.id)).size;
}

export { SPECIES };
