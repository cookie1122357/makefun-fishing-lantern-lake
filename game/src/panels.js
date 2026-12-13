// Interface panels for Lantern Lake: the ledger HUD (coins, catches, what
// the day is worth), power and tension meters, the catch card, the tackle
// shop, the catch log, help, and the day's reckoning.

import { clamp } from './random.js';
import { VIEW, spotOf, phaseOf, speciesSeen } from './world.js';
import { SPOTS, SHOP, SPECIES, gearOf } from './species.js';
import { drawFishShape } from './render.js';

const W = VIEW.w, H = VIEW.h;
const FONT = 'system-ui, "Segoe UI", sans-serif';

function panel(ctx, x, y, w, h, r, fill) {
  ctx.fillStyle = fill || 'rgba(13,22,38,0.82)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r ?? 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,140,0.35)'; ctx.lineWidth = 1.6; ctx.stroke();
}

function text(ctx, s, x, y, size, color, align, weight) {
  ctx.font = `${weight || 600} ${size}px ${FONT}`;
  ctx.textAlign = align || 'left';
  ctx.fillStyle = color || '#f4ecd8';
  ctx.fillText(s, x, y);
}

export function drawHud(ctx, state) {
  panel(ctx, 14, 12, 1252, 58, 14);
  text(ctx, '🏮 Lantern Lake', 32, 50, 27, '#ffd98a', 'left', 800);
  const phase = phaseOf(state), spot = spotOf(state);
  text(ctx, `${phase.name} · ${state.weather.name}`, 330, 50, 20, '#cfe3f5');
  // Day clock bar.
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.roundRect(560, 34, 150, 10, 5); ctx.fill();
  ctx.fillStyle = '#ffb35c'; ctx.beginPath(); ctx.roundRect(560, 34, 150 * clamp(state.dayT, 0, 1), 10, 5); ctx.fill();
  text(ctx, `🪙 ${state.coins}`, 736, 50, 23, '#ffd94d', 'left', 800);
  text(ctx, `🐟 Caught ${state.catches}`, 838, 50, 21, '#a8e6b8', 'left', 700);
  text(ctx, `Day worth ${state.dayValue}c`, 1002, 50, 21, '#ffd98a', 'left', 700);
  if (state.paused) text(ctx, '⏸ PAUSED', 1248, 50, 19, '#ffb35c', 'right', 800);

  // Spot tabs: spots and times matter, so they stay visible.
  SPOTS.forEach((s, i) => {
    const x = 356 + i * 196, y = 82;
    const active = i === state.spotIndex;
    panel(ctx, x, y, 186, 40, 10, active ? 'rgba(122,74,26,0.92)' : 'rgba(13,22,38,0.66)');
    text(ctx, `${s.key}  ${s.name}`, x + 93, y + 27, 17, active ? '#ffe9b8' : '#b9cfe2', 'center', 700);
  });
  // Gear strip.
  panel(ctx, 14, 82, 330, 40, 10, 'rgba(13,22,38,0.66)');
  text(ctx, `🎣 ${gearOf(state, 'rod').name} · ${gearOf(state, 'bait').name}`, 28, 108, 16, '#e8dcc0');

  // Daily quests + species collection: the day's goals stay on screen.
  if (state.screen === 'play' || state.screen === 'catch') {
    const seen = new Set(state.log.map((e) => e.sp.id));
    const quests = [
      ['🎯 Catch 8 fish', state.catches, 8],
      ['📖 Meet 4 species', seen.size, 4],
      ['🪙 Earn 200c', state.dayValue, 200],
    ];
    panel(ctx, 966, 132, 300, 118, 12, 'rgba(13,22,38,0.72)');
    text(ctx, 'DAILY QUESTS', 984, 158, 15, '#ffd98a', 'left', 900);
    quests.forEach(([label, val, goal], i) => {
      const y = 182 + i * 24;
      const done = val >= goal;
      text(ctx, `${done ? '✅' : label}`, 984, y, 15, done ? '#7dffb0' : '#e8dcc0', 'left', 700);
      if (done) text(ctx, label.slice(2), 1014, y, 15, '#7dffb0', 'left', 700);
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.beginPath(); ctx.roundRect(1136, y - 11, 82, 10, 5); ctx.fill();
      ctx.fillStyle = done ? '#7dffb0' : '#ffb35c';
      ctx.beginPath(); ctx.roundRect(1136, y - 11, 82 * clamp(val / goal, 0, 1), 10, 5); ctx.fill();
      text(ctx, `${Math.min(val, goal)}/${goal}`, 1226, y, 13, '#cfe3f5', 'left', 700);
    });
    panel(ctx, 14, 668, 300, 66, 12, 'rgba(13,22,38,0.72)');
    text(ctx, `SPECIES ${seen.size}/7`, 30, 692, 14, '#ffd98a', 'left', 900);
    SPECIES.forEach((sp, i) => {
      ctx.save(); ctx.translate(48 + i * 40, 714);
      drawFishShape(ctx, sp, 36, 0.3, seen.has(sp.id) ? 1 : 0.22);
      ctx.restore();
      if (seen.has(sp.id)) text(ctx, '★', 48 + i * 40, 700, 12, '#ffd94d', 'center', 900);
    });
  }

  // Message line.
  if (state.messageT > 0 && state.screen === 'play') {
    panel(ctx, 340, 742, 600, 42, 12, 'rgba(13,22,38,0.78)');
    text(ctx, state.message, 640, 770, 19, '#f4ecd8', 'center', 600);
  }
  text(ctx, 'SPACE hold/release cast · strike on ! · B shop · L log · H help · P pause', 640, 788, 15, 'rgba(230,240,250,0.75)', 'center', 500);

  drawMeters(ctx, state);
}

function drawMeters(ctx, state) {
  const c = state.cast;
  if (!c) return;
  if (c.phase === 'charging') {
    panel(ctx, 440, 640, 400, 64, 12);
    text(ctx, 'CAST POWER', 640, 666, 16, '#ffd98a', 'center', 800);
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.roundRect(464, 676, 352, 16, 8); ctx.fill();
    const g = ctx.createLinearGradient(464, 0, 816, 0);
    g.addColorStop(0, '#7dd87d'); g.addColorStop(0.65, '#ffd94d'); g.addColorStop(1, '#ff7a59');
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(464, 676, 352 * c.power, 16, 8); ctx.fill();
  }
  if (c.phase === 'bite') {
    panel(ctx, 490, 150, 300, 62, 14, 'rgba(146,64,16,0.92)');
    text(ctx, '!! BITE — STRIKE !!', 640, 192, 30, '#fff3cf', 'center', 900);
  }
  if (c.phase === 'reeling') {
    const rod = gearOf(state, 'rod');
    panel(ctx, 390, 596, 500, 118, 14);
    text(ctx, `REELING: ${'★'.repeat(c.fish.sp.rarity)} ${c.fish.sp.name}`, 640, 626, 20, '#ffe9b8', 'center', 800);
    // Tension bar with the safe band painted in.
    const bx = 424, bw = 432, by = 640;
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.roundRect(bx, by, bw, 20, 9); ctx.fill();
    ctx.fillStyle = 'rgba(110,220,130,0.55)';
    ctx.fillRect(bx + bw * 0.30, by, bw * rod.band, 20);
    ctx.fillStyle = 'rgba(255,90,70,0.65)';
    ctx.fillRect(bx + bw * 0.92, by, bw * 0.08, 20);
    const t = clamp(c.tension, 0, 1);
    ctx.fillStyle = c.inBand ? '#7dffb0' : t > 0.85 ? '#ff6b57' : '#ffd94d';
    ctx.beginPath(); ctx.roundRect(bx, by, bw * t, 20, 9); ctx.fill();
    ctx.strokeStyle = '#a8ffb8'; ctx.lineWidth = 2.4;
    ctx.strokeRect(bx + bw * 0.30, by - 2, bw * rod.band, 24);
    text(ctx, 'SAFE', bx + bw * (0.30 + rod.band / 2), by + 15, 12, '#0d2a16', 'center', 900);
    text(ctx, 'TENSION — keep it in the green', 640, 682, 15, '#cfe3f5', 'center', 700);
    // Landing progress.
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.roundRect(bx, 690, bw, 12, 6); ctx.fill();
    ctx.fillStyle = '#6fc3ff'; ctx.beginPath(); ctx.roundRect(bx, 690, bw * c.progress, 12, 6); ctx.fill();
    if (c.surge.state === 'warn') text(ctx, '⚠ it gathers — get ready to ease off', 640, 592, 19, '#ffd94d', 'center', 800);
    if (c.surge.state === 'surge') text(ctx, '💥 SURGE! RELEASE!', 640, 592, 22, '#ff9d8a', 'center', 900);
  }
}

export function drawTitle(ctx, state) {
  panel(ctx, 330, 120, 620, 330, 20, 'rgba(10,18,34,0.78)');
  text(ctx, '🏮 LANTERN LAKE', 640, 196, 52, '#ffd98a', 'center', 900);
  text(ctx, 'a dawn fishing ledger', 640, 232, 23, '#cfe3f5', 'center', 600);
  const lines = [
    'Aim with the mouse. Hold SPACE to charge, release to cast.',
    'Watch the bobber: nibbles tease, the plunge means STRIKE.',
    'Hold to reel, ease off in the surge, keep tension green.',
    'Three spots, five hours of light, one golden Dawnmother.',
    'Sell the day in the log, spend it in the tackle shop.',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 282 + i * 32, 20, '#f4ecd8', 'center', 500));
  const pulse = 0.75 + Math.sin(state.time * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'Press SPACE or click to start the day', 640, 486, 24, '#7dffb0', 'center', 800);
  ctx.globalAlpha = 1;
}

function stars(ctx, rarity, x, y) {
  text(ctx, '★'.repeat(rarity) + '☆'.repeat(5 - rarity), x, y, 22, '#ffd94d', 'center', 700);
}

export function drawCatchCard(ctx, state) {
  const e = state.lastCatch;
  if (!e) return;
  panel(ctx, 300, 130, 680, 470, 20, 'rgba(10,20,36,0.90)');
  const confetti = ['#ffd94d', '#7dffb0', '#6fc3ff', '#ffb7c9', '#ffb35c'];
  for (let i = 0; i < 70; i++) {
    const x = 330 + ((i * 137) % 620);
    const y = 150 + ((i * 89 + Math.sin(state.time * 2 + i) * 8) % 420);
    ctx.save(); ctx.translate(x, y); ctx.rotate(i * 1.3 + state.time);
    ctx.fillStyle = confetti[i % confetti.length]; ctx.globalAlpha = 0.4;
    ctx.fillRect(-5, -2, 10, 4); ctx.restore();
  }
  ctx.globalAlpha = 1;
  const rarityName = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'LEGENDARY'][e.sp.rarity];
  text(ctx, '🎉 CATCH COUNTED!', 640, 186, 34, '#7dffb0', 'center', 900);
  text(ctx, `— ${rarityName} · species ${speciesSeen(state)}/7 —`, 640, 216, 17,
    e.sp.rarity >= 3 ? '#ffd94d' : '#9fc6e8', 'center', 800);
  ctx.save(); ctx.translate(640, 310);
  drawFishShape(ctx, e.sp, 262, Math.sin(state.time * 5) * 0.7, 1);
  ctx.restore();
  text(ctx, e.sp.name, 640, 392, 38, '#ffe9b8', 'center', 900);
  stars(ctx, e.sp.rarity, 640, 424);
  text(ctx, `${(e.len * 100).toFixed(0)} cm · ${e.weight.toFixed(2)} kg · worth ${e.value} coins`, 640, 462, 24, '#f4ecd8', 'center', 700);
  text(ctx, `"${e.sp.note}"`, 640, 498, 19, '#b9cfe2', 'center', 500);
  text(ctx, `Catch #${state.catches} · day worth ${state.dayValue}c · purse ${state.coins}c`, 640, 534, 20, '#ffd98a', 'center', 700);
  text(ctx, 'SPACE / click: keep fishing      B: tackle shop      L: log', 640, 574, 18, '#9fc6e8', 'center', 600);
}

export function drawLog(ctx, state) {
  panel(ctx, 250, 96, 780, 590, 20, 'rgba(10,20,36,0.93)');
  text(ctx, '📖 The Day\'s Ledger', 640, 150, 36, '#ffd98a', 'center', 900);
  text(ctx, `${state.catches} caught · ${state.escapes} escaped · ${speciesSeen(state)}/7 species · day worth ${state.dayValue} coins · purse ${state.coins}c`,
    640, 188, 20, '#f4ecd8', 'center', 700);
  if (state.best) text(ctx, `Best so far: ${state.best.sp.name}, ${state.best.weight.toFixed(2)} kg, ${state.best.value}c`, 640, 220, 19, '#a8e6b8', 'center', 600);
  if (!state.log.length) {
    text(ctx, 'No catches yet. The lake is patient; be likewise.', 640, 320, 22, '#b9cfe2', 'center', 500);
  }
  state.log.slice(0, 9).forEach((e, i) => {
    const y = 262 + i * 42;
    ctx.save(); ctx.translate(330, y - 8); drawFishShape(ctx, e.sp, 74, 0.3, 1); ctx.restore();
    text(ctx, `#${e.at} ${e.sp.name}`, 392, y, 20, '#ffe9b8', 'left', 700);
    text(ctx, `${(e.len * 100).toFixed(0)}cm · ${e.weight.toFixed(2)}kg`, 640, y, 19, '#cfe3f5', 'left', 500);
    text(ctx, `${e.spot} · ${e.phase}`, 830, y, 17, '#9fc6e8', 'left', 500);
    text(ctx, `+${e.value}c`, 990, y, 20, '#ffd94d', 'right', 800);
  });
  text(ctx, 'L / ESC: back to the water', 640, 662, 18, '#9fc6e8', 'center', 600);
}

export function drawShop(ctx, state) {
  panel(ctx, 190, 84, 900, 620, 20, 'rgba(10,20,36,0.94)');
  text(ctx, '🛒 Tackle Shop', 640, 138, 36, '#ffd98a', 'center', 900);
  text(ctx, `Purse ${state.coins} coins · day worth ${state.dayValue}c · ${state.catches} caught — gear changes the cast, the bite, and the fight`,
    640, 172, 18, '#f4ecd8', 'center', 600);
  const kinds = [['bait', 'BAIT — who comes, how long they bite'], ['rod', 'ROD — cast reach & safe tension band'], ['line', 'LINE — how long the red can sing']];
  kinds.forEach(([kind, label], row) => {
    const y = 204 + row * 142;
    text(ctx, label, 232, y, 17, '#9fc6e8', 'left', 800);
    SHOP.filter((g) => g.kind === kind).forEach((g, i) => {
      const items = SHOP.filter((x) => x.kind === kind).length;
      const w = items === 4 ? 206 : 274;
      const x = 232 + i * (w + 14);
      const equipped = state.gear[kind] === g.tier;
      const owned = state.owned.has(g.id);
      panel(ctx, x, y + 12, w, 104, 12, equipped ? 'rgba(46,96,52,0.95)' : 'rgba(24,38,60,0.92)');
      const num = SHOP.indexOf(g) + 1;
      text(ctx, `[${num}] ${g.name}`, x + 14, y + 40, 18, equipped ? '#b8ffc9' : '#ffe9b8', 'left', 800);
      wrapText(ctx, g.desc, x + 14, y + 64, w - 26, 15, '#cfe3f5');
      text(ctx, equipped ? 'EQUIPPED' : owned ? 'owned — press to equip' : `${g.price} coins`,
        x + 14, y + 104, 16, equipped ? '#7dffb0' : state.coins >= g.price ? '#ffd94d' : '#ff9d8a', 'left', 800);
    });
  });
  text(ctx, 'Number keys buy / equip · B / ESC: back to the water', 640, 682, 18, '#9fc6e8', 'center', 600);
}

function wrapText(ctx, s, x, y, maxW, size, color) {
  ctx.font = `500 ${size}px ${FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = color;
  const words = s.split(' ');
  let line = '', ly = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, ly); line = ''; ly += size + 4; }
    line += word + ' ';
  }
  ctx.fillText(line, x, ly);
}

export function drawHelp(ctx, state) {
  panel(ctx, 290, 110, 700, 540, 20, 'rgba(10,20,36,0.94)');
  text(ctx, 'How to fish Lantern Lake', 640, 166, 34, '#ffd98a', 'center', 900);
  const rows = [
    ['Aim', 'Mouse, or ← →. Further water, deeper fish.'],
    ['Cast', 'Hold SPACE / mouse to charge power, release to throw.'],
    ['Read', 'Fish shadow the bobber. "…" nibbles are teases —'],
    ['', 'strike only when it plunges with a !, or they bolt.'],
    ['Fight', 'Hold to reel. Keep tension in the green band.'],
    ['', 'Surges are telegraphed: ease off or the line snaps;'],
    ['', 'too slack for long and the hook slips free.'],
    ['Spots', '1 Lantern Dock · 2 Reed Hollow · 3 Deep Bell Buoy.'],
    ['Day', 'Dawn → night in five minutes. Species keep hours;'],
    ['', 'rain wakes them, mist hides you, breeze helps.'],
    ['Gear', 'B shop, L ledger. Bait draws rarer fish, rods widen'],
    ['', 'the safe band, line survives the red.'],
    ['Keys', 'P pause · M mute · R new day · H this help.'],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 350, 216 + i * 34, 19, '#ffd98a', 'left', 800);
    text(ctx, v, 440, 216 + i * 34, 19, '#f4ecd8', 'left', 500);
  });
  text(ctx, 'H / ESC: back', 640, 628, 18, '#9fc6e8', 'center', 600);
}

export function drawDayEnd(ctx, state) {
  panel(ctx, 300, 120, 680, 520, 20, 'rgba(10,20,36,0.94)');
  text(ctx, '🌙 The lanterns take over', 640, 186, 38, '#ffd98a', 'center', 900);
  text(ctx, 'The day is reckoned in the ledger:', 640, 230, 21, '#cfe3f5', 'center', 600);
  const rows = [
    [`Fish caught`, `${state.catches}`],
    [`Escaped / snapped / slipped`, `${state.escapes}`],
    [`Species met`, `${speciesSeen(state)} of 7`],
    [`What the day was worth`, `${state.dayValue} coins`],
    [`Purse`, `${state.coins} coins`],
    [`Best catch`, state.best ? `${state.best.sp.name} · ${state.best.weight.toFixed(2)} kg · ${state.best.value}c` : '—'],
    [`Casts / bites / hooks`, `${state.stats.casts} / ${state.stats.bites} / ${state.stats.hooks}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 400, 292 + i * 42, 21, '#b9cfe2', 'left', 600);
    text(ctx, v, 880, 292 + i * 42, 21, '#ffe9b8', 'right', 800);
  });
  text(ctx, 'R: fish another dawn (gear and purse carry over)', 640, 606, 20, '#7dffb0', 'center', 700);
}
