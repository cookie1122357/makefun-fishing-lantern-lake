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
  panel(ctx, 14, 12, 1252, 58, 14, 'rgba(13,22,38,0.94)');
  text(ctx, '🏮 Lantern Lake', 32, 50, 27, '#ffd98a', 'left', 800);
  const phase = phaseOf(state), spot = spotOf(state);
  text(ctx, `${phase.name} · ${state.weather.name}`, 330, 50, 20, '#cfe3f5');
  // Day clock bar.
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.roundRect(598, 34, 118, 10, 5); ctx.fill();
  ctx.fillStyle = '#ffb35c'; ctx.beginPath(); ctx.roundRect(598, 34, 118 * clamp(state.dayT, 0, 1), 10, 5); ctx.fill();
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
    // Below the hanging lantern (x~1210, y124-228) so nothing overlaps.
    panel(ctx, 966, 240, 300, 118, 12, 'rgba(13,22,38,0.78)');
    text(ctx, 'DAILY QUESTS', 984, 266, 15, '#ffd98a', 'left', 900);
    quests.forEach(([label, val, goal], i) => {
      const y = 290 + i * 24;
      const done = val >= goal;
      text(ctx, `${done ? '✅' : label}`, 984, y, 15, done ? '#7dffb0' : '#e8dcc0', 'left', 700);
      if (done) text(ctx, label.slice(2), 1014, y, 15, '#7dffb0', 'left', 700);
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.beginPath(); ctx.roundRect(1128, y - 11, 72, 10, 5); ctx.fill();
      ctx.fillStyle = done ? '#7dffb0' : '#ffb35c';
      ctx.beginPath(); ctx.roundRect(1128, y - 11, 72 * clamp(val / goal, 0, 1), 10, 5); ctx.fill();
      text(ctx, `${Math.min(val, goal)}/${goal}`, 1254, y, 13, '#cfe3f5', 'right', 700);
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

  // Message bubble: opaque backing over open sky, clear of the quest
  // panel (right) and the hanging lanterns (both edges).
  if (state.messageT > 0 && state.screen === 'play') {
    ctx.font = `600 20px ${FONT}`;
    const bw = Math.min(620, Math.max(420, ctx.measureText(state.message).width + 56));
    panel(ctx, 640 - bw / 2, 134, bw, 46, 14, 'rgba(13,22,38,0.94)');
    text(ctx, state.message, 640, 164, 20, '#f4ecd8', 'center', 600);
  }
  drawKeyHints(ctx);

  drawMeters(ctx, state);
}

// Bottom control hints as pill key caps on a semi-opaque bar, so the
// controls read at a glance (and in a screenshot) as a finished game.
function drawKeyHints(ctx) {
  const hints = [['SPACE', 'Cast / Reel'], ['MOUSE', 'Aim'], ['1-3', 'Spots'],
    ['B', 'Shop'], ['L', 'Collection'], ['H', 'Help'], ['P', 'Pause']];
  ctx.font = `800 16px ${FONT}`;
  const widths = hints.map(([k, label]) =>
    ctx.measureText(k).width + 22 + ctx.measureText(label).width + 30);
  const total = widths.reduce((a, b) => a + b, 0) + (hints.length - 1) * 10;
  panel(ctx, 640 - total / 2 - 16, 752, total + 32, 40, 14, 'rgba(13,22,38,0.82)');
  let x = 640 - total / 2;
  hints.forEach(([k, label], i) => {
    const kw = ctx.measureText(k).width + 22;
    ctx.fillStyle = 'rgba(255,233,184,0.16)';
    ctx.beginPath(); ctx.roundRect(x, 760, kw, 24, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,140,0.65)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, k, x + kw / 2, 777, 16, '#ffe9b8', 'center', 800);
    text(ctx, label, x + kw + 8, 777, 16, '#e8f0f8', 'left', 600);
    x += widths[i] + 10;
  });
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
    panel(ctx, 390, 590, 500, 124, 14);
    text(ctx, `REELING: ${'★'.repeat(c.fish.sp.rarity)} ${c.fish.sp.name}`, 640, 616, 20, '#ffe9b8', 'center', 800);
    // Tension bar with the safe band painted in.
    const bx = 424, bw = 432, by = 646;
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
    text(ctx, 'TENSION — keep it in the green', 640, 638, 14, '#cfe3f5', 'center', 700);
    // Landing progress.
    text(ctx, 'LANDING PROGRESS', bx, 684, 11, '#9fc6e8', 'left', 800);
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.roundRect(bx, 690, bw, 12, 6); ctx.fill();
    ctx.fillStyle = '#6fc3ff'; ctx.beginPath(); ctx.roundRect(bx, 690, bw * c.progress, 12, 6); ctx.fill();
    if (c.surge.state === 'warn' || c.surge.state === 'surge') {
      const surge = c.surge.state === 'surge';
      panel(ctx, surge ? 500 : 430, 550, surge ? 280 : 420, 34, 12, 'rgba(13,22,38,0.88)');
      text(ctx, surge ? '💥 SURGE! RELEASE!' : '⚠ it gathers — get ready to ease off',
        640, 574, surge ? 22 : 19, surge ? '#ff9d8a' : '#ffd94d', 'center', surge ? 900 : 800);
    }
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
  const legendary = e.sp.rarity >= 5;
  const isNewSpecies = state.log.filter((x) => x.sp.id === e.sp.id).length === 1;
  if (legendary) {
    // Golden banner, light rays and a halo: the lake's elder gets a parade.
    const banner = ctx.createLinearGradient(300, 0, 980, 0);
    banner.addColorStop(0, 'rgba(146,96,10,0.95)');
    banner.addColorStop(0.5, 'rgba(232,163,23,0.98)');
    banner.addColorStop(1, 'rgba(146,96,10,0.95)');
    ctx.fillStyle = banner;
    ctx.beginPath(); ctx.roundRect(300, 130, 680, 64, 20); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.roundRect(300, 130, 680, 470, 20); ctx.clip();
    ctx.translate(640, 318);
    ctx.fillStyle = 'rgba(255,217,77,0.10)';
    for (let i = 0; i < 12; i++) {
      ctx.save(); ctx.rotate((i / 12) * Math.PI * 2 + state.time * 0.15);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(330, -26); ctx.lineTo(330, 26);
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
    const halo = ctx.createRadialGradient(0, 0, 10, 0, 0, 210);
    halo.addColorStop(0, 'rgba(255,217,77,0.55)'); halo.addColorStop(1, 'rgba(255,217,77,0)');
    ctx.fillStyle = halo; ctx.fillRect(-215, -215, 430, 430);
    ctx.restore();
    text(ctx, '★ LEGENDARY CATCH ★', 640, 176, 38, '#fff6cf', 'center', 900);
  } else {
    text(ctx, '🎉 CATCH COUNTED!', 640, 186, 34, '#7dffb0', 'center', 900);
  }
  text(ctx, `— ${rarityName} · species ${speciesSeen(state)}/7 —`, 640, 216, 17,
    e.sp.rarity >= 3 ? '#ffd94d' : '#9fc6e8', 'center', 800);
  if (isNewSpecies) {
    const label = `✦ NEW SPECIES ${speciesSeen(state)}/7`;
    ctx.font = `900 17px ${FONT}`;
    const bw = ctx.measureText(label).width + 34;
    panel(ctx, 962 - bw, 204, bw, 36, 18, 'rgba(146,96,10,0.95)');
    text(ctx, label, 962 - bw / 2, 228, 17, '#fff6cf', 'center', 900);
  }
  ctx.save(); ctx.translate(640, 310);
  drawFishShape(ctx, e.sp, legendary ? 308 : 262, Math.sin(state.time * 5) * 0.7, 1);
  ctx.restore();
  text(ctx, e.sp.name, 640, 392, 38, legendary ? '#ffd94d' : '#ffe9b8', 'center', 900);
  stars(ctx, e.sp.rarity, 640, 424);
  text(ctx, `${(e.len * 100).toFixed(0)} cm · ${e.weight.toFixed(2)} kg · +${e.value} coins`, 640, 462, 24, '#f4ecd8', 'center', 700);
  text(ctx, `"${e.sp.note}"`, 640, 498, 19, '#b9cfe2', 'center', 500);
  text(ctx, `Catch #${state.catches} · day worth ${state.dayValue}c · purse ${state.coins}c`, 640, 534, 20, '#ffd98a', 'center', 700);
  text(ctx, 'SPACE / click: keep fishing      B: tackle shop      L: log', 640, 574, 18, '#9fc6e8', 'center', 600);
}

// Full-screen collection + catch log: the 7-species grid is the game's
// progression made visible — met species in colour with their best
// weight, unmet ones as dark silhouettes marked "???", and the
// Dawnmother's slot ringed in gold whether she has been met or not.
// Reads the catch log only; never mutates it.
export function drawLog(ctx, state) {
  panel(ctx, 36, 130, 1208, 606, 20, 'rgba(10,20,36,0.95)');
  text(ctx, '📖 Collection — Catch Log', 640, 178, 36, '#ffd98a', 'center', 900);
  text(ctx, `${speciesSeen(state)}/7 species met · ${state.catches} caught · ${state.escapes} escaped · day worth ${state.dayValue} coins · purse ${state.coins}c`,
    640, 208, 19, '#f4ecd8', 'center', 700);
  const cardW = 282, cardH = 196, gap = 14, x0 = 56, y0 = 224;
  SPECIES.forEach((sp, i) => {
    const x = x0 + (i % 4) * (cardW + gap), y = y0 + Math.floor(i / 4) * (cardH + gap);
    const entries = state.log.filter((e) => e.sp.id === sp.id);
    const seen = entries.length > 0;
    const legendary = sp.rarity >= 5;
    if (legendary) {
      const glow = ctx.createRadialGradient(x + cardW / 2, y + cardH / 2, 10, x + cardW / 2, y + cardH / 2, 200);
      glow.addColorStop(0, 'rgba(255,217,77,0.38)'); glow.addColorStop(1, 'rgba(255,217,77,0)');
      ctx.fillStyle = glow; ctx.fillRect(x - 30, y - 30, cardW + 60, cardH + 60);
    }
    panel(ctx, x, y, cardW, cardH, 14,
      legendary ? 'rgba(74,52,10,0.92)' : seen ? 'rgba(24,44,66,0.92)' : 'rgba(16,24,40,0.92)');
    if (legendary) {
      ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(x, y, cardW, cardH, 14); ctx.stroke();
      text(ctx, '★ LEGENDARY ★', x + cardW / 2, y + 26, 15, '#ffd94d', 'center', 900);
    }
    ctx.save(); ctx.translate(x + cardW / 2, y + 78);
    if (seen) {
      drawFishShape(ctx, sp, 168, Math.sin(state.time * 3 + i) * 0.4, 1);
    } else {
      // Unmet: a dark silhouette, same shape, no colours given away.
      drawFishShape(ctx, { ...sp, body: '#1c2940', belly: '#1c2940', fin: '#141f31' }, 148, 0.2, 1);
    }
    ctx.restore();
    text(ctx, seen ? sp.name : '???', x + cardW / 2, y + 138, 23,
      legendary ? '#ffd94d' : seen ? '#ffe9b8' : '#7d93ad', 'center', 900);
    text(ctx, '★'.repeat(sp.rarity) + '☆'.repeat(5 - sp.rarity), x + cardW / 2, y + 162, 17, '#ffd94d', 'center', 700);
    if (seen) {
      const bestW = Math.max(...entries.map((e) => e.weight));
      text(ctx, `Best ${bestW.toFixed(2)} kg · caught ×${entries.length}`, x + cardW / 2, y + 184, 15, '#a8e6b8', 'center', 700);
    } else {
      text(ctx, legendary ? 'A golden elder keeps dawn hours…' : 'Not yet met — try another hour or spot',
        x + cardW / 2, y + 184, 13, '#7d93ad', 'center', 600);
    }
  });
  // Eighth card: the recent-catches ledger, so the log still reads as a log.
  const x = x0 + 3 * (cardW + gap), y = y0 + cardH + gap;
  panel(ctx, x, y, cardW, cardH, 14, 'rgba(24,38,60,0.92)');
  text(ctx, 'RECENT CATCHES', x + cardW / 2, y + 30, 16, '#ffd98a', 'center', 900);
  if (!state.log.length) {
    text(ctx, 'No catches yet.', x + cardW / 2, y + 76, 16, '#b9cfe2', 'center', 600);
    text(ctx, 'The lake is patient; be likewise.', x + cardW / 2, y + 102, 15, '#b9cfe2', 'center', 500);
  }
  state.log.slice(0, 5).forEach((e, i) => {
    const ly = y + 62 + i * 27;
    ctx.save(); ctx.translate(x + 40, ly - 6); drawFishShape(ctx, e.sp, 44, 0.3, 1); ctx.restore();
    text(ctx, `#${e.at} ${e.sp.name}`, x + 80, ly, 15, '#ffe9b8', 'left', 700);
    text(ctx, `+${e.value}c`, x + cardW - 16, ly, 15, '#ffd94d', 'right', 800);
  });
  if (state.best) {
    text(ctx, `Best: ${state.best.sp.name} · ${state.best.weight.toFixed(2)} kg · ${state.best.value}c`,
      640, y0 + 2 * cardH + gap + 58, 17, '#a8e6b8', 'center', 700);
  }
  text(ctx, 'L / ESC: back to the water', 640, 720, 17, '#9fc6e8', 'center', 600);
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
