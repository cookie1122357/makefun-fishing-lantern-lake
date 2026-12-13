// The heart of Lantern Lake: charge a cast, read the nibbles, strike on
// the bite, then fight the fish on a tension line — hold to reel, ease
// off when it surges, never let the line go slack or sing too tight.

import { clamp, lerp } from './random.js';
import { gearOf } from './species.js';
import { VIEW, splash, floater, say, makeFish, spotOf, phaseOf } from './world.js';
import { speciesFor } from './species.js';
import { sfx } from './audio.js';

export const ROD_TIP = { x: 318, y: 300 };
export const DOCK_X = 268;

export function maxCastX(state) {
  return 430 + 800 * gearOf(state, 'rod').cast;
}

export function pressAction(state) {
  if (state.screen !== 'play' || state.paused) return;
  const c = state.cast;
  if (!c) {
    state.cast = { phase: 'charging', power: 0, powerDir: 1, t: 0 };
    return;
  }
  if (c.phase === 'bite') hookFish(state);
  else if (c.phase === 'waiting' || c.phase === 'nibbling') {
    // Striking at shadows: the curious fish bolts, the cast is wasted.
    if (c.fish) { c.fish.mood = 'fleeing'; c.fish.fleeT = 1.4; c.fish.dir = c.fish.x < c.bobber.x ? -1 : 1; }
    splash(state, c.bobber.x, VIEW.waterY + 6, 10);
    say(state, 'Too soon — that was only a nibble. It bolts.', 3);
    sfx.slip();
    state.cast = null;
  }
}

export function releaseAction(state) {
  const c = state.cast;
  if (!c || c.phase !== 'charging' || state.screen !== 'play') return;
  const reach = 0.30 + 0.70 * c.power;
  const landX = clamp(DOCK_X + (state.aim.x - DOCK_X) * reach, 360, maxCastX(state));
  const landY = VIEW.waterY + 14 + (state.aim.y - VIEW.waterY) * 0.35;
  c.phase = 'flying';
  c.t = 0;
  c.from = { ...ROD_TIP };
  c.to = { x: landX, y: landY };
  c.bobber = { x: ROD_TIP.x, y: ROD_TIP.y };
  c.flightTime = 0.55 + c.power * 0.45;
  state.stats.casts++;
  sfx.cast();
}

function landBobber(state) {
  const c = state.cast;
  c.phase = 'waiting';
  c.t = 0;
  c.waitLimit = 9;
  splash(state, c.bobber.x, VIEW.waterY + 8, 16);
  sfx.splash();
  // The nearest fish inside the bait's pull turns curious.
  const bait = gearOf(state, 'bait');
  let best = null, bestD = Infinity;
  for (const f of state.school) {
    if (f.mood === 'fleeing') continue;
    const d = Math.hypot(f.x - c.bobber.x, (f.y - (VIEW.waterY + 60)) * 0.7);
    if (d < bestD) { bestD = d; best = f; }
  }
  if (best && bestD < bait.attract * 1.9) {
    c.fish = best;
    best.mood = 'curious';
    best.interest = 0;
    c.nibblesLeft = state.rng.int(1, 3);
  } else {
    c.fish = null;
    say(state, 'Quiet water here. Press to reel in, or wait for a wanderer.', 3.5);
  }
}

function startBite(state) {
  const c = state.cast, f = c.fish;
  c.phase = 'bite';
  const bait = gearOf(state, 'bait');
  c.biteWindow = bait.window * (1.15 - f.sp.fight * 0.3) * state.weather.bite;
  c.t = 0;
  f.mood = 'nibbling';
  splash(state, c.bobber.x, VIEW.waterY + 6, 22);
  floater(state, c.bobber.x, VIEW.waterY - 46, '!', '#ffd94d', 44);
  state.stats.bites++;
  sfx.bite();
}

function hookFish(state) {
  const c = state.cast, f = c.fish;
  c.phase = 'reeling';
  c.t = 0;
  c.progress = 0;
  c.tension = 0.42;
  c.strain = 0; c.slack = 0;
  c.surge = { state: 'calm', t: state.rng.range(1.2, 2.4) };
  c.startX = f.x;
  f.mood = 'hooked';
  state.stats.hooks++;
  floater(state, f.x, VIEW.waterY - 60, 'HOOKED!', '#7dffb0', 34);
  splash(state, c.bobber.x, VIEW.waterY + 6, 26);
  say(state, `A ${f.sp.name} is on! Hold to reel — ease off when it surges.`, 4);
  sfx.hook();
}

function loseFish(state, why) {
  const c = state.cast, f = c.fish;
  state.escapes++;
  if (f) { f.mood = 'fleeing'; f.fleeT = 1.8; f.dir = 1; }
  floater(state, c.bobber ? c.bobber.x : 700, VIEW.waterY - 70, why, '#ff9d8a', 30);
  state.cast = null;
}

export function landCatch(state) {
  const c = state.cast, f = c.fish;
  const entry = {
    sp: f.sp, len: f.len, weight: f.weight, value: f.value,
    spot: spotOf(state).name, phase: phaseOf(state).name,
    weather: state.weather.name, at: state.catches + 1,
  };
  state.log.unshift(entry);
  state.catches++;
  state.coins += f.value;
  state.dayValue += f.value;
  if (!state.best || f.value > state.best.value) state.best = entry;
  state.school = state.school.filter((x) => x !== f);
  const restock = makeFish(state, speciesFor(state.rng, spotOf(state).id, phaseOf(state).id, state.gear.bait));
  restock.homeY = restock.y;
  state.school.push(restock);
  state.lastCatch = entry;
  state.cast = null;
  state.screen = 'catch';
  splash(state, DOCK_X + 60, VIEW.waterY + 4, 34, '#ffe9a8');
  sfx.catchJingle(f.sp.rarity);
}

export function updateFishing(state, dt, holding) {
  const c = state.cast;
  if (!c || state.screen !== 'play' || state.paused) return;
  c.t += dt;

  if (c.phase === 'charging') {
    c.power += c.powerDir * dt / 0.85;
    if (c.power >= 1) { c.power = 1; c.powerDir = -1; }
    if (c.power <= 0) { c.power = 0; c.powerDir = 1; }
    return;
  }

  if (c.phase === 'flying') {
    const k = clamp(c.t / c.flightTime, 0, 1);
    c.bobber.x = lerp(c.from.x, c.to.x, k);
    c.bobber.y = lerp(c.from.y, c.to.y, k) - Math.sin(k * Math.PI) * (90 + c.power * 110);
    if (k >= 1) landBobber(state);
    return;
  }

  if (c.phase === 'waiting' || c.phase === 'nibbling') {
    const f = c.fish;
    if (!f) {
      // A wanderer may still find the bait.
      if (c.t > 3 && state.rng.chance(dt * 0.25)) {
        const bait = gearOf(state, 'bait');
        const near = state.school.filter((x) => x.mood === 'cruise' &&
          Math.abs(x.x - c.bobber.x) < bait.attract * 1.6);
        if (near.length) { c.fish = near[0]; near[0].mood = 'curious'; c.nibblesLeft = state.rng.int(1, 2); }
      }
      if (c.t > c.waitLimit) { say(state, 'Nothing bites. Reel in and try another patch.', 3); state.cast = null; }
      return;
    }
    // The curious fish closes in, circles the bait, nibbles, then bites.
    const tx = c.bobber.x + Math.sin(state.time * 1.7) * 26;
    const ty = VIEW.waterY + 64 + f.sp.depth[0] * 90;
    const dx = tx - f.x, dy = ty - f.y;
    const dist = Math.hypot(dx, dy);
    const speed = 135 + gearOf(state, 'bait').tier * 26;
    if (dist > 8) { f.x += (dx / dist) * speed * dt; f.y += (dy / dist) * speed * dt; f.dir = dx >= 0 ? 1 : -1; }
    f.interest += dt * state.weather.bite * (dist < 80 ? 1.5 : 0.7);
    c.phase = f.interest > 0.9 ? 'nibbling' : 'waiting';
    if (c.phase === 'nibbling') f.mood = 'nibbling';
    if (c.phase === 'nibbling') {
      c.nibbleT = (c.nibbleT ?? 0) + dt;
      if (c.nibbleT > 0.75) {
        c.nibbleT = 0;
        c.dip = 1;
        splash(state, c.bobber.x, VIEW.waterY + 5, 5);
        floater(state, c.bobber.x + 14, VIEW.waterY - 30, '…', '#cfe8ff', 30);
        sfx.nibble();
        if (--c.nibblesLeft <= 0) startBite(state);
      }
    }
    if (c.dip) c.dip = Math.max(0, c.dip - dt * 3);
    return;
  }

  if (c.phase === 'bite') {
    c.dip = 1;
    if (c.t > c.biteWindow) {
      say(state, 'It stole the bait and vanished. Strike on the plunge!', 3.5);
      sfx.slip();
      loseFish(state, 'STOLEN!');
    }
    return;
  }

  if (c.phase === 'reeling') {
    const f = c.fish;
    const rod = gearOf(state, 'rod'), line = gearOf(state, 'line');
    const fight = f.sp.fight * (1 - c.progress * 0.45); // it tires as it nears
    // Surge cycle: calm -> telegraph (shiver) -> surge -> calm.
    const s = c.surge;
    s.t -= dt;
    if (s.state === 'calm' && s.t <= 0) { s.state = 'warn'; s.t = 0.55; floater(state, f.x, f.y - 56, 'it gathers…', '#ffd94d', 22); }
    else if (s.state === 'warn' && s.t <= 0) { s.state = 'surge'; s.t = state.rng.range(0.8, 1.3) * (0.7 + fight); sfx.surge(); splash(state, f.x, VIEW.waterY + 8, 18); }
    else if (s.state === 'surge' && s.t <= 0) { s.state = 'calm'; s.t = state.rng.range(1.4, 2.6) / (0.6 + fight); }
    const surging = s.state === 'surge';

    if (holding) {
      c.tension += (0.34 + fight * 0.42) * (surging ? 2.3 : 1) * dt;
      const gain = (0.16 - fight * 0.055) * (surging ? 0.25 : 1);
      c.progress += gain * dt;
      if (state.rng.chance(dt * 9)) sfx.reelTick();
    } else {
      c.tension -= 0.85 * dt;
      if (surging) c.progress -= 0.035 * dt; // it takes line back
    }
    c.tension = clamp(c.tension, 0, 1.15);
    c.progress = clamp(c.progress, 0, 1);

    const bandLo = 0.30, bandHi = 0.30 + rod.band;
    c.inBand = c.tension >= bandLo && c.tension <= bandHi;
    if (c.tension > 0.92) c.strain += dt; else c.strain = Math.max(0, c.strain - dt * 1.6);
    if (c.tension < 0.10) c.slack += dt; else c.slack = Math.max(0, c.slack - dt * 2);
    if (c.strain > 0.55 * line.snap) {
      say(state, 'The line sang, then snapped. Ease off in the red!', 4);
      sfx.snap();
      loseFish(state, 'LINE SNAPPED!');
      return;
    }
    if (c.slack > 1.25) {
      say(state, 'Slack line — the hook slipped free.', 4);
      sfx.slip();
      loseFish(state, 'IT SLIPPED!');
      return;
    }
    // The fish is drawn toward the dock, rising and thrashing.
    const targetX = lerp(c.startX, DOCK_X + 95, c.progress);
    f.x += (targetX - f.x) * Math.min(1, dt * 2.6);
    f.dir = -1;
    const targetY = lerp(VIEW.waterY + 120, VIEW.waterY + 34, c.progress);
    f.y += (targetY - f.y) * Math.min(1, dt * 2.2) + Math.sin(state.time * 13) * (surging ? 26 : 9) * dt;
    c.bobber = { x: f.x - 34, y: VIEW.waterY + 10 + Math.sin(state.time * 9) * 4 };
    if (surging && state.rng.chance(dt * 10)) splash(state, f.x, VIEW.waterY + 8, 4);
    if (c.progress >= 1) landCatch(state);
  }
}

export function castSnapshot(state) {
  const c = state.cast;
  if (!c) return { phase: 'idle' };
  return {
    phase: c.phase, power: c.power ?? null,
    tension: c.tension ?? null, progress: c.progress ?? null,
    surge: c.surge ? c.surge.state : null,
    fish: c.fish ? c.fish.sp.name : null,
  };
}
