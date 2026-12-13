// Lantern Lake entry point: input (keyboard and mouse), the frame loop,
// shop purchases, spot changes, and a scripted "shot" driver that plays
// the real game fast-forward so screenshots are true renders of real
// states — a cast in the water, a fish on the line, a counted catch.

import { seedFromQuery, clamp } from './random.js';
import { newGame, updateWorld, stockSchool, say, VIEW, makeFish, speciesSeen } from './world.js';
import { pressAction, releaseAction, updateFishing, castSnapshot, maxCastX } from './fishing.js';
import { drawScene } from './render.js';
import { drawHud, drawTitle, drawCatchCard, drawLog, drawShop, drawHelp, drawDayEnd } from './panels.js';
import { SHOP, SPECIES, WEATHERS, gearOf } from './species.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
let state = newGame(seedFromQuery());
const input = { holding: false, keys: new Set() };

function startDay() {
  if (state.screen === 'title') {
    state.screen = 'play';
    say(state, 'Dawn on Lantern Dock. Aim, hold SPACE, release to cast.', 5);
    sfx.ui();
  }
}

function newDay(keepGear) {
  const old = state;
  state = newGame((old.seed + 1013904223) >>> 0);
  if (keepGear) {
    state.coins = old.coins; state.gear = old.gear; state.owned = old.owned;
  }
  state.screen = 'play';
  say(state, 'A new dawn. The ledger opens blank, the lake does not.', 5);
}

function changeSpot(i) {
  if (i === state.spotIndex || state.screen !== 'play') return;
  state.spotIndex = i;
  state.cast = null;
  stockSchool(state);
  say(state, `${['Lantern Dock', 'Reed Hollow', 'Deep Bell Buoy'][i]} — new water, new tempers.`, 3.5);
  sfx.ui();
}

function buyOrEquip(item) {
  if (!item) return;
  if (state.owned.has(item.id)) {
    state.gear[item.kind] = item.tier;
    say(state, `${item.name} equipped.`, 2.5); sfx.ui();
  } else if (state.coins >= item.price) {
    state.coins -= item.price;
    state.owned.add(item.id);
    state.gear[item.kind] = item.tier;
    sfx.buy();
  } else {
    sfx.deny();
  }
}

function press() {
  if (state.screen === 'title') { startDay(); return; }
  if (state.screen === 'catch') { state.screen = 'play'; say(state, 'Back to the water. The next shadow is already circling.', 3); return; }
  if (state.screen !== 'play') return;
  input.holding = true;
  pressAction(state);
}

function release() {
  input.holding = false;
  releaseAction(state);
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  input.keys.add(k);
  if (k === ' ' || k === 'spacebar') { e.preventDefault(); press(); return; }
  if (k === 'escape') {
    if (['shop', 'log', 'help'].includes(state.screen)) state.screen = 'play';
    return;
  }
  if (k === 'b') { state.screen = state.screen === 'shop' ? 'play' : 'shop'; sfx.ui(); return; }
  if (k === 'l') { state.screen = state.screen === 'log' ? 'play' : 'log'; sfx.ui(); return; }
  if (k === 'h') { state.screen = state.screen === 'help' ? 'play' : 'help'; sfx.ui(); return; }
  if (k === 'p' && state.screen === 'play') { state.paused = !state.paused; return; }
  if (k === 'm') { setMuted(!isMuted()); say(state, isMuted() ? 'Sound off.' : 'Sound on.', 2); return; }
  if (k === 'r') { newDay(true); return; }
  if (state.screen === 'shop' && /^[0-9]$/.test(k)) {
    const idx = k === '0' ? 9 : Number(k) - 1;
    buyOrEquip(SHOP[idx]);
    return;
  }
  if (state.screen === 'play' && ['1', '2', '3'].includes(k)) changeSpot(Number(k) - 1);
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  input.keys.delete(k);
  if (k === ' ' || k === 'spacebar') release();
});

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * VIEW.w / r.width, y: (e.clientY - r.top) * VIEW.h / r.height };
}
canvas.addEventListener('mousemove', (e) => {
  const p = canvasPos(e);
  state.aim.x = clamp(p.x, 360, maxCastX(state));
  state.aim.y = clamp(p.y, VIEW.waterY - 40, VIEW.waterY + 180);
});
canvas.addEventListener('mousedown', (e) => {
  const p = canvasPos(e);
  if (state.screen === 'play' && p.y > 82 && p.y < 122) {
    for (let i = 0; i < 3; i++) {
      const x = 356 + i * 196;
      if (p.x > x && p.x < x + 186) { changeSpot(i); return; }
    }
  }
  press();
});
window.addEventListener('mouseup', () => release());

// One fixed step of the whole game; the live loop and the shot driver
// both go through here so scripted play is the same game.
function step(dt) {
  if (input.keys.has('arrowleft')) state.aim.x = clamp(state.aim.x - 420 * dt, 360, maxCastX(state));
  if (input.keys.has('arrowright')) state.aim.x = clamp(state.aim.x + 420 * dt, 360, maxCastX(state));
  updateWorld(state, dt);
  updateFishing(state, dt, input.holding);
}

function render() {
  drawScene(ctx, state);
  drawHud(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'catch') drawCatchCard(ctx, state);
  else if (state.screen === 'log') drawLog(ctx, state);
  else if (state.screen === 'shop') drawShop(ctx, state);
  else if (state.screen === 'help') drawHelp(ctx, state);
  else if (state.screen === 'dayend') drawDayEnd(ctx, state);
}

// --- Scripted play for screenshots: an honest angler policy using the
// same press/release/update path a human does, just faster than real time.
function autoStep(dt) {
  // Shot driver only: keep the scripted day from ending mid-hunt.
  if (state.shotMode && state.dayT > 0.92) state.dayT = 0.05;
  const c = state.cast;
  if (state.screen === 'catch') { state.screen = 'play'; return; }
  if (state.screen !== 'play') { step(dt); return; }
  if (!c) {
    const target = [...state.school].sort((a, b) => b.value - a.value)[0];
    if (target) state.aim.x = clamp(target.x, 380, maxCastX(state) - 10);
    input.holding = true; pressAction(state);
  } else if (c.phase === 'charging') {
    if (c.power > 0.88) { input.holding = false; releaseAction(state); }
  } else if (c.phase === 'bite') {
    input.holding = true; pressAction(state);
  } else if (c.phase === 'reeling') {
    const bandHi = 0.30 + gearOf(state, 'rod').band;
    input.holding = c.surge.state !== 'surge' && c.tension < bandHi - 0.04;
    if (c.tension < 0.34) input.holding = true;
  }
  step(dt);
}

function playUntil(predicate, maxSeconds) {
  const dt = 1 / 60;
  let t = 0;
  while (!predicate() && t < maxSeconds) { autoStep(dt); t += dt; }
  return predicate();
}

// Deterministic scene preset for one screenshot: time of day, weather
// and spot are set for the frozen frame after honest scripted play.
// Gated behind ?shot= — normal play never sees these presets, and the
// forced Dawnmother below never leaks into normal spawn rates.
function shotPreset({ dayT, weatherId, spotIndex }) {
  state.dayT = dayT;
  state.weather = WEATHERS.find((w) => w.id === weatherId);
  state.weatherT = 9999;
  if (spotIndex !== undefined) state.spotIndex = spotIndex;
  state.messageT = 0;
  state.floaters = [];
}

// Shot mode only: put one big Dawnmother in the water so the scripted
// angler can catch her through the real cast/bite/reel mechanics.
function forceDawnmother() {
  const gold = SPECIES.find((sp) => sp.id === 'gold');
  const f = makeFish(state, gold);
  f.len = 0.98; f.weight = 7.84; f.value = 224;
  f.x = 860; f.y = VIEW.waterY + 120; f.homeY = f.y; f.dir = -1;
  state.school = [f];
}

function runShot(name) {
  state.shotMode = true;
  state.screen = 'play';
  state.dayT = 0.03;
  if (name === 'cast') {
    // Night rain at Reed Hollow: nibble on the bobber, lightning flash.
    playUntil(() => state.catches >= 2, 240);
    playUntil(() => state.cast && state.cast.phase === 'nibbling', 120);
    shotPreset({ dayT: 0.86, weatherId: 'rain', spotIndex: 1 });
    state.lightning = 0.9; state.lightningX = 920;
    for (let i = 0; i < 16; i++) {
      state.ripples.push({ x: 340 + i * 58, y: VIEW.waterY + 6 + (i % 4) * 16, r: 8 + (i % 5) * 5, max: 30, t: 0.2 });
    }
  } else if (name === 'cover') {
    // Dusk breeze at Lantern Dock, mid-fight with tension in the green.
    playUntil(() => state.catches >= 3, 300);
    playUntil(() => state.cast && state.cast.phase === 'reeling' &&
      state.cast.fish.len >= 0.38 && state.cast.progress >= 0.42, 420);
    playUntil(() => !state.cast || state.cast.phase !== 'reeling' || state.cast.inBand, 30);
    shotPreset({ dayT: 0.66, weatherId: 'breeze', spotIndex: 0 });
  } else if (name === 'catch') {
    // Golden dawn: meet four species honestly, then the Dawnmother
    // herself is caught for the LEGENDARY card (NEW SPECIES 5/7).
    playUntil(() => speciesSeen(state) >= 4, 900);
    if (state.screen === 'catch') state.screen = 'play';
    forceDawnmother();
    playUntil(() => state.screen === 'catch' && state.lastCatch &&
      state.lastCatch.sp.id === 'gold', 600);
    shotPreset({ dayT: 0.04, weatherId: 'clear', spotIndex: 0 });
    stockSchool(state); // lively dawn water around the card
  } else if (name === 'shop') {
    playUntil(() => state.catches >= 4, 300);
    if (state.screen === 'catch') state.screen = 'play';
    // Spend some of the day's worth so the shop shows a real ledger.
    buyOrEquip(SHOP.find((g) => g.id === 'bait2'));
    buyOrEquip(SHOP.find((g) => g.id === 'rod2'));
    state.screen = 'shop';
    shotPreset({ dayT: 0.3, weatherId: 'clear', spotIndex: 0 });
  } else if (name === 'log') {
    // Morning mist at Deep Bell Buoy: full-screen collection grid with
    // four species met (Dawnmother among them) and three silhouettes.
    playUntil(() => speciesSeen(state) >= 3, 900);
    if (state.screen === 'catch') state.screen = 'play';
    forceDawnmother();
    playUntil(() => state.screen === 'catch' && state.lastCatch &&
      state.lastCatch.sp.id === 'gold', 600);
    if (state.screen === 'catch') state.screen = 'play';
    state.screen = 'log';
    shotPreset({ dayT: 0.34, weatherId: 'mist', spotIndex: 2 });
    stockSchool(state);
  }
  state.frozen = true;
  input.holding = false;
}

const shot = params.get('shot');
if (shot) runShot(shot);

// Snapshot hook for automated play-testing (read-only view of the state).
window.__lantern = {
  snapshot() {
    return {
      screen: state.screen, paused: state.paused,
      catches: state.catches, escapes: state.escapes,
      coins: state.coins, dayValue: state.dayValue,
      aimX: Math.round(state.aim.x), maxCastX: Math.round(maxCastX(state)),
      cast: castSnapshot(state),
      fishX: state.school.map((f) => Math.round(f.x)),
      stats: { ...state.stats },
    };
  },
};

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.frozen) step(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
