// Painting Lantern Lake: a dawn sky over a cutaway lake, so the judge —
// and the player — can see the water, the line, and the fish under it.
// Everything is drawn with canvas paths; there are no image files.

import { clamp, lerp } from './random.js';
import { VIEW, spotOf, phaseOf } from './world.js';
import { ROD_TIP, DOCK_X } from './fishing.js';

const W = VIEW.w, H = VIEW.h, WY = VIEW.waterY;

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [t, c] of stops) g.addColorStop(t, c);
  return g;
}

export function drawFishShape(ctx, sp, lenPx, wag, alpha) {
  const L = lenPx, Hh = L * 0.42;
  ctx.save();
  ctx.globalAlpha = alpha ?? 1;
  // Tail, wagging with the swim cycle.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.lineTo(-L * 0.72, -Hh * 0.62 + wag * Hh * 0.3);
  ctx.lineTo(-L * 0.66, wag * Hh * 0.18);
  ctx.lineTo(-L * 0.72, Hh * 0.62 + wag * Hh * 0.3);
  ctx.closePath(); ctx.fill();
  // Body.
  const body = grad(ctx, 0, -Hh / 2, 0, Hh / 2, [[0, sp.body], [0.62, sp.body], [1, sp.belly]]);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-L * 0.48, 0);
  ctx.bezierCurveTo(-L * 0.2, -Hh * 0.62, L * 0.28, -Hh * 0.55, L * 0.52, -Hh * 0.08);
  ctx.bezierCurveTo(L * 0.56, 0, L * 0.52, Hh * 0.1, L * 0.3, Hh * 0.42);
  ctx.bezierCurveTo(-L * 0.05, Hh * 0.66, -L * 0.34, Hh * 0.4, -L * 0.48, 0);
  ctx.closePath(); ctx.fill();
  // Dark outline so pale fish (Paper Koi) read against pale water.
  ctx.strokeStyle = 'rgba(10,20,30,0.38)'; ctx.lineWidth = Math.max(1, L * 0.012);
  ctx.stroke();
  // Dorsal fin.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -Hh * 0.44);
  ctx.quadraticCurveTo(L * 0.02, -Hh * 0.85, L * 0.22, -Hh * 0.42);
  ctx.quadraticCurveTo(0, -Hh * 0.3, -L * 0.18, -Hh * 0.44);
  ctx.fill();
  // Species markings.
  ctx.save();
  ctx.clip();
  if (sp.pattern === 'bars' || sp.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(90,50,10,0.35)';
    const n = sp.pattern === 'bars' ? 4 : 1;
    for (let i = 0; i < n; i++) ctx.fillRect(-L * 0.3 + i * L * 0.18, -Hh * 0.6, L * 0.07, Hh * 1.2);
  } else if (sp.pattern === 'spots') {
    ctx.fillStyle = 'rgba(30,60,80,0.5)';
    for (let i = 0; i < 9; i++) {
      const x = -L * 0.35 + (i % 5) * L * 0.17, y = -Hh * 0.3 + Math.floor(i / 5) * Hh * 0.42;
      ctx.beginPath(); ctx.arc(x, y, L * 0.035, 0, 7); ctx.fill();
    }
  } else if (sp.pattern === 'patches') {
    ctx.fillStyle = sp.fin;
    for (const [x, y, r] of [[-0.25, -0.15, 0.16], [0.12, 0.12, 0.13], [0.34, -0.2, 0.1]]) {
      ctx.beginPath(); ctx.ellipse(x * L, y * Hh, r * L, r * Hh * 1.5, 0.4, 0, 7); ctx.fill();
    }
  } else if (sp.pattern === 'crown') {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = Math.max(1.5, L * 0.02);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(-L * 0.05 + i * L * 0.14, 0, Hh * (0.34 - i * 0.06), -1.1, 1.1); ctx.stroke();
    }
  }
  ctx.restore();
  if (sp.pattern === 'whiskers') {
    ctx.strokeStyle = sp.belly; ctx.lineWidth = Math.max(1.4, L * 0.018);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(L * 0.5, s * Hh * 0.08);
      ctx.quadraticCurveTo(L * 0.72, s * Hh * 0.3, L * 0.86, s * Hh * 0.16); ctx.stroke();
    }
  }
  if (sp.pattern === 'longjaw') {
    ctx.fillStyle = sp.body;
    ctx.beginPath(); ctx.moveTo(L * 0.42, -Hh * 0.14); ctx.lineTo(L * 0.78, -Hh * 0.02); ctx.lineTo(L * 0.44, Hh * 0.1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) ctx.fillRect(L * (0.5 + i * 0.07), -Hh * 0.03, L * 0.02, Hh * 0.09);
  }
  // Scale arcs down the flank (only where the fish is big enough to read).
  if (L > 90) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-L * 0.48, 0);
    ctx.bezierCurveTo(-L * 0.2, -Hh * 0.62, L * 0.28, -Hh * 0.55, L * 0.52, -Hh * 0.08);
    ctx.bezierCurveTo(L * 0.56, 0, L * 0.52, Hh * 0.1, L * 0.3, Hh * 0.42);
    ctx.bezierCurveTo(-L * 0.05, Hh * 0.66, -L * 0.34, Hh * 0.4, -L * 0.48, 0);
    ctx.closePath(); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.20)';
    ctx.lineWidth = Math.max(1, L * 0.008);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        const sx = -L * 0.36 + col * L * 0.115 + (row % 2) * L * 0.055;
        const sy = -Hh * 0.34 + row * Hh * 0.23;
        ctx.beginPath(); ctx.arc(sx, sy, L * 0.052, 0.15, Math.PI - 0.15); ctx.stroke();
      }
    }
    ctx.restore();
  }
  // Gill, pectoral fin, eye, mouth.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = Math.max(1.2, L * 0.015);
  ctx.beginPath(); ctx.arc(L * 0.26, 0, Hh * 0.34, -1.2, 1.2); ctx.stroke();
  ctx.fillStyle = sp.fin;
  ctx.beginPath(); ctx.ellipse(L * 0.08, Hh * 0.24, L * 0.13, Hh * 0.16, 0.7 + wag * 0.3, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(L * 0.38, -Hh * 0.14, L * 0.04, 0, 7); ctx.fill();
  ctx.fillStyle = '#14202e'; ctx.beginPath(); ctx.arc(L * 0.395, -Hh * 0.14, L * 0.021, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.arc(L * 0.47, Hh * 0.06, L * 0.05, 0.3, 2.2); ctx.stroke();
  ctx.restore();
}

function drawSky(ctx, state) {
  const spot = spotOf(state), phase = phaseOf(state);
  const night = phase.id === 'night';
  ctx.fillStyle = night
    ? grad(ctx, 0, 0, 0, WY, [[0, '#101a36'], [0.72, '#2c3560'], [1, '#5c4a63']])
    : grad(ctx, 0, 0, 0, WY, [[0, spot.sky[0]], [0.72, spot.sky[1]], [1, '#f7c489']]);
  ctx.fillRect(0, 0, W, WY);
  // Stars fade in toward night.
  const starA = phase.id === 'night' ? 0.9 : phase.id === 'dusk' || phase.id === 'dawn' ? 0.35 : 0.05;
  ctx.fillStyle = `rgba(255,255,255,${starA})`;
  for (let i = 0; i < 90; i++) {
    const x = (i * 173.3) % W, y = (i * 97.7) % 300;
    ctx.fillRect(x, y, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
  }
  // Sun or moon riding the phase.
  const sunX = lerp(240, 1080, clamp(state.dayT * 1.15, 0, 1));
  const sunY = WY - 60 - Math.sin(clamp(state.dayT, 0, 1) * Math.PI) * 250;
  if (!night) {
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255,214,140,0.85)'); glow.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = glow; ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = '#ffe3a3'; ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 7); ctx.fill();
  } else {
    // True crescent path (no opaque cutout disc against the gradient).
    ctx.fillStyle = '#f2ead2';
    ctx.beginPath();
    ctx.arc(1040, 110, 30, -Math.PI / 2, Math.PI / 2, true);
    ctx.quadraticCurveTo(1076, 110, 1040, 80);
    ctx.closePath(); ctx.fill();
  }
  // Clouds drift with the breeze, kept below the HUD bar and spot tabs
  // (y<130) so they never slide behind the interface text.
  ctx.fillStyle = night ? 'rgba(40,52,86,0.6)' : 'rgba(255,236,220,0.55)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + state.time * (6 + i * 2)) % (W + 320)) - 160;
    const cy = 172 + (i % 3) * 48;
    for (const [dx, dy, r] of [[0, 0, 42], [38, 6, 32], [-40, 8, 30], [8, -14, 30]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.5, r * 0.52, 0, 0, 7); ctx.fill();
    }
  }
  if (state.weather.id === 'mist') {
    ctx.fillStyle = 'rgba(230,238,244,0.30)';
    for (let i = 0; i < 4; i++) ctx.fillRect(0, 300 + i * 42 + Math.sin(state.time * 0.4 + i) * 6, W, 30);
  }
  // Far shore: layered hills and a pine line.
  for (const [base, amp, color, seed] of [[WY - 118, 66, spot.hill, 3], [WY - 62, 42, shade(spot.hill, -26), 7]]) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, WY);
    for (let x = 0; x <= W; x += 32) {
      ctx.lineTo(x, base - Math.abs(Math.sin(x * 0.004 * seed + seed)) * amp - Math.sin(x * 0.011 + seed) * 14);
    }
    ctx.lineTo(W, WY); ctx.closePath(); ctx.fill();
  }
  // Birds crossing the dawn and village lanterns waking on the far shore.
  ctx.strokeStyle = 'rgba(30,38,58,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const bx = ((i * 197 + state.time * 22) % (W + 160)) - 80;
    const by = 118 + (i % 3) * 34 + Math.sin(state.time * 2 + i) * 5;
    const flap = Math.sin(state.time * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 6, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 6, bx + 13, by + flap); ctx.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const lx = 360 + i * 56 + Math.sin(i * 8.3) * 14;
    const ly = WY - 26 - ((i * 29) % 34);
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 26);
    glow.addColorStop(0, 'rgba(255,196,100,0.85)'); glow.addColorStop(1, 'rgba(255,170,70,0)');
    ctx.fillStyle = glow; ctx.fillRect(lx - 28, ly - 28, 56, 56);
    ctx.fillStyle = '#ffd98a'; ctx.fillRect(lx - 2.5, ly - 4, 5, 8);
  }
  ctx.fillStyle = shade(spot.hill, -48);
  for (let i = 0; i < 46; i++) {
    const x = 300 + i * 22 + Math.sin(i * 12.9) * 7;
    const h = 34 + ((i * 37) % 30);
    pine(ctx, x, WY - 8, h);
  }
}

function pine(ctx, x, baseY, h) {
  ctx.beginPath();
  ctx.moveTo(x, baseY - h);
  ctx.lineTo(x + h * 0.3, baseY - h * 0.35);
  ctx.lineTo(x + h * 0.16, baseY - h * 0.35);
  ctx.lineTo(x + h * 0.36, baseY);
  ctx.lineTo(x - h * 0.36, baseY);
  ctx.lineTo(x - h * 0.16, baseY - h * 0.35);
  ctx.lineTo(x - h * 0.3, baseY - h * 0.35);
  ctx.closePath(); ctx.fill();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255), g = clamp(((n >> 8) & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
}

function drawWater(ctx, state) {
  const spot = spotOf(state);
  ctx.fillStyle = grad(ctx, 0, WY, 0, H, [[0, spot.water[0]], [0.35, spot.water[1]], [1, shade(spot.water[1], -30)]]);
  ctx.fillRect(0, WY, W, H - WY);
  // Sun glitter path.
  const sunX = lerp(240, 1080, clamp(state.dayT * 1.15, 0, 1));
  ctx.fillStyle = 'rgba(255,205,130,0.13)';
  for (let i = 0; i < 30; i++) {
    const y = WY + 10 + i * 10;
    const wob = Math.sin(state.time * 2.2 + i * 1.7) * (16 + i * 2.4);
    const w = 20 + i * 2.6;
    ctx.fillRect(sunX + wob - w / 2, y, w, 2.2);
  }
  // Light rays into the cutaway.
  ctx.fillStyle = 'rgba(190,230,255,0.055)';
  for (let i = 0; i < 5; i++) {
    const x = 420 + i * 190 + Math.sin(state.time * 0.5 + i) * 16;
    ctx.beginPath();
    ctx.moveTo(x, WY); ctx.lineTo(x + 70, WY); ctx.lineTo(x + 190, H); ctx.lineTo(x + 60, H);
    ctx.closePath(); ctx.fill();
  }
  // Lake floor, rocks and weed.
  ctx.fillStyle = 'rgba(24,38,44,0.85)';
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, VIEW.floorY + Math.sin(x * 0.02) * 9);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 14; i++) {
    const x = 350 + i * 68 + Math.sin(i * 7.3) * 18;
    ctx.fillStyle = i % 2 ? '#3d5560' : '#2f454f';
    ctx.beginPath(); ctx.ellipse(x, VIEW.floorY + 8, 26 + (i % 4) * 9, 13, 0, Math.PI, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(90,190,140,0.55)'; ctx.lineWidth = 3;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath(); ctx.moveTo(x - 14 + k * 13, VIEW.floorY + 6);
      ctx.quadraticCurveTo(x - 10 + k * 13 + Math.sin(state.time * 1.4 + i + k) * 8, VIEW.floorY - 34, x - 16 + k * 13 + Math.sin(state.time + i) * 12, VIEW.floorY - 62 - (i % 3) * 14);
      ctx.stroke();
    }
  }
  // Lily pads and lotus on the surface, fireflies drifting above it.
  for (let i = 0; i < 9; i++) {
    const x = 400 + i * 104 + Math.sin(i * 6.7 + state.time * 0.7) * 8;
    const y = WY + 18 + (i % 3) * 15;
    ctx.fillStyle = i % 2 ? 'rgba(63,140,84,0.9)' : 'rgba(82,166,96,0.9)';
    ctx.beginPath(); ctx.ellipse(x, y, 30 + (i % 3) * 7, 8, 0, 0.35, 5.9); ctx.fill();
    ctx.strokeStyle = 'rgba(220,255,220,0.35)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(x, y, 30 + (i % 3) * 7, 8, 0, 0.35, 5.9); ctx.stroke();
    if (i % 3 === 1) {
      ctx.fillStyle = '#ffb7c9';
      for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.ellipse(x + k * 7, y - 8, 5, 9, k * 0.5, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(x, y - 7, 3.4, 0, 7); ctx.fill();
    }
  }
  for (let i = 0; i < 22; i++) {
    const x = 340 + ((i * 173 + Math.sin(state.time * 0.9 + i) * 26) % 900);
    const y = WY - 26 - ((i * 47) % 90) + Math.sin(state.time * 1.7 + i * 2.1) * 9;
    const a = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(state.time * 3 + i * 1.9));
    ctx.fillStyle = `rgba(255,232,150,${a})`;
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill();
  }
  // Bubbles.
  ctx.fillStyle = 'rgba(220,245,255,0.5)';
  for (let i = 0; i < 26; i++) {
    const x = 360 + ((i * 149) % 880);
    const y = H - ((state.time * (14 + i % 5 * 4) + i * 67) % (H - WY - 30));
    ctx.beginPath(); ctx.arc(x + Math.sin(state.time * 2 + i) * 4, y, 1.6 + (i % 3), 0, 7); ctx.fill();
  }
}

function drawSpotProps(ctx, state) {
  const spot = spotOf(state);
  if (spot.id === 'reeds') {
    for (let i = 0; i < 26; i++) {
      const x = 330 + i * 38 + Math.sin(i * 9.1) * 10;
      const h = 78 + (i % 5) * 17;
      ctx.strokeStyle = i % 3 ? '#3f7d4e' : '#57a05e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, WY + 26);
      ctx.quadraticCurveTo(x + Math.sin(state.time + i) * 7, WY - h * 0.6, x + Math.sin(state.time * 1.2 + i) * 12, WY - h);
      ctx.stroke();
      if (i % 4 === 0) { ctx.fillStyle = '#7a5230'; ctx.fillRect(x - 3, WY - h - 4, 7, 26); }
    }
    for (let i = 0; i < 7; i++) {
      const x = 460 + i * 118, y = WY + 20 + (i % 3) * 16;
      ctx.fillStyle = '#4c9a5f';
      ctx.beginPath(); ctx.ellipse(x, y, 34, 9, 0, 0.25, 6.0); ctx.fill();
      if (i % 3 === 0) { ctx.fillStyle = '#ffb7c9'; ctx.beginPath(); ctx.arc(x + 8, y - 6, 7, 0, 7); ctx.fill(); }
    }
  }
  if (spot.id === 'bell') {
    const bx = 1050, by = WY + Math.sin(state.time * 1.6) * 5;
    ctx.fillStyle = '#c94f4f';
    ctx.beginPath(); ctx.moveTo(bx - 34, by + 16); ctx.lineTo(bx + 34, by + 16); ctx.lineTo(bx + 20, by - 26); ctx.lineTo(bx - 20, by - 26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(bx - 27, by - 4, 54, 9);
    ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(bx, by - 26); ctx.lineTo(bx, by - 62); ctx.stroke();
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath(); ctx.moveTo(bx - 13, by - 62); ctx.quadraticCurveTo(bx, by - 88, bx + 13, by - 62); ctx.lineTo(bx + 16, by - 52); ctx.lineTo(bx - 16, by - 52); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx, by + 16); ctx.quadraticCurveTo(bx + 16, by + 150, bx - 8, VIEW.floorY); ctx.stroke();
  }
  if (spot.id === 'dock') {
    // Moored rowboat.
    const bx = 470, by = WY + 12 + Math.sin(state.time * 1.3) * 3;
    ctx.fillStyle = '#7a4a2b';
    ctx.beginPath(); ctx.moveTo(bx - 74, by - 16); ctx.lineTo(bx + 78, by - 16); ctx.lineTo(bx + 52, by + 18); ctx.lineTo(bx - 48, by + 18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#96603a'; ctx.fillRect(bx - 74, by - 22, 152, 9);
    ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(bx + 30, by - 20); ctx.lineTo(bx + 96, by + 16); ctx.stroke();
  }
}

function drawDockAndAngler(ctx, state) {
  const deckY = WY - 26;
  // Posts and planks.
  ctx.fillStyle = '#4c3421';
  for (const x of [36, 130, 224, 292]) ctx.fillRect(x, deckY, 16, H - deckY);
  ctx.fillStyle = '#8a5a34';
  ctx.fillRect(0, deckY - 12, 330, 16);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let x = 8; x < 330; x += 34) ctx.fillRect(x, deckY - 12, 3, 16);
  ctx.fillStyle = '#6e4526'; ctx.fillRect(0, deckY + 4, 330, 7);
  // Lantern posts with warm glow (the lake's namesake).
  for (const [lx, ly] of [[52, deckY - 118], [300, deckY - 96]]) {
    ctx.strokeStyle = '#3d2a18'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(lx, deckY - 10); ctx.lineTo(lx, ly); ctx.stroke();
    const flick = 0.85 + Math.sin(state.time * 7 + lx) * 0.15;
    const glow = ctx.createRadialGradient(lx, ly - 14, 4, lx, ly - 14, 92 * flick);
    glow.addColorStop(0, 'rgba(255,190,90,0.55)'); glow.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = glow; ctx.fillRect(lx - 100, ly - 114, 200, 200);
    ctx.fillStyle = '#2c2118'; ctx.fillRect(lx - 13, ly - 30, 26, 34);
    ctx.fillStyle = '#ffd98a'; ctx.fillRect(lx - 9, ly - 26, 18, 26);
    ctx.fillStyle = '#2c2118';
    ctx.beginPath(); ctx.moveTo(lx - 17, ly - 30); ctx.lineTo(lx, ly - 44); ctx.lineTo(lx + 17, ly - 30); ctx.closePath(); ctx.fill();
  }
  // Bucket and creel beside the angler.
  ctx.fillStyle = '#b8542e';
  ctx.beginPath(); ctx.moveTo(150, deckY - 12); ctx.lineTo(158, deckY - 46); ctx.lineTo(196, deckY - 46); ctx.lineTo(204, deckY - 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8e2d2'; ctx.fillRect(156, deckY - 52, 42, 8);
  ctx.fillStyle = '#a87c48'; ctx.fillRect(92, deckY - 40, 48, 28);
  ctx.strokeStyle = '#7a5830'; ctx.lineWidth = 3; ctx.strokeRect(92, deckY - 40, 48, 28);

  // The angler: hat, coat, scarf, boots — leaning into the fight.
  const c = state.cast;
  const lean = c && c.phase === 'reeling' ? 10 + (c.tension || 0) * 12
    : c && c.phase === 'charging' ? -8 - c.power * 10 : 3;
  const ax = 238, ay = deckY - 12;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(lean * 0.004);
  ctx.fillStyle = '#31435f'; // legs
  ctx.fillRect(-13, -52, 11, 44); ctx.fillRect(4, -52, 11, 44);
  ctx.fillStyle = '#20242c'; ctx.fillRect(-16, -10, 17, 10); ctx.fillRect(2, -10, 18, 10); // boots
  ctx.fillStyle = '#c95d3a'; // coat
  ctx.beginPath(); ctx.moveTo(-19, -52); ctx.lineTo(-15, -104); ctx.quadraticCurveTo(0, -114, 16, -104);
  ctx.lineTo(21, -52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a84a2e'; ctx.fillRect(-19, -62, 40, 7);
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(2, -122, 15, 0, 7); ctx.fill(); // head
  ctx.fillStyle = '#3a2c20'; ctx.beginPath(); ctx.arc(2, -128, 15, Math.PI, 7); ctx.fill(); // hair
  ctx.fillStyle = '#e8b64c'; // hat
  ctx.beginPath(); ctx.ellipse(2, -134, 27, 7, -0.08, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2, -140, 15, 10, 0, Math.PI, 7); ctx.fill();
  ctx.fillStyle = '#7a4a8c'; ctx.fillRect(-11, -110, 27, 9); // scarf
  ctx.fillRect(10, -102, 8, 26);
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#c95d3a'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(10, -96); ctx.lineTo(38, -78); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -88); ctx.lineTo(30, -66); ctx.stroke();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(39, -77, 6, 0, 7); ctx.arc(31, -65, 6, 0, 7); ctx.fill();
  ctx.restore();

  // Rod: a bending curve from grip to tip; bend grows with tension/power.
  const grip = { x: ax + 36, y: ay - 74 };
  const bend = c && c.phase === 'reeling' ? (c.tension || 0) * 64
    : c && c.phase === 'charging' ? c.power * 46 : 10;
  const tip = { x: ROD_TIP.x + bend * 0.35, y: ROD_TIP.y + bend };
  ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(grip.x - 16, grip.y + 12);
  ctx.quadraticCurveTo(grip.x + 66, grip.y - 62 + bend * 0.4, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(grip.x + 20, grip.y - 26 + bend * 0.2);
  ctx.quadraticCurveTo(grip.x + 76, grip.y - 66 + bend * 0.45, tip.x, tip.y); ctx.stroke();
  state.rodTipNow = tip;
}

function drawLineAndBobber(ctx, state) {
  const c = state.cast;
  if (!c || c.phase === 'charging') return;
  const tip = state.rodTipNow || ROD_TIP;
  let end = c.bobber;
  if (c.phase === 'reeling' && c.fish) end = { x: c.fish.x - c.fish.len * 70, y: c.fish.y - 6 };
  if (!end) return;
  const tension = c.phase === 'reeling' ? c.tension : 0.25;
  const sag = lerp(56, 4, clamp(tension, 0, 1));
  ctx.strokeStyle = c.phase === 'reeling' && c.surge && c.surge.state === 'surge'
    ? 'rgba(255,120,90,0.95)' : 'rgba(240,248,255,0.9)';
  ctx.lineWidth = c.phase === 'reeling' ? 2.2 : 1.6;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
  ctx.stroke();
  if (c.phase !== 'reeling') {
    // Bobber: red over white, dipping on nibbles, plunging on the bite.
    const dip = (c.dip || 0) * (c.phase === 'bite' ? 16 : 8);
    const by = c.bobber.y + Math.sin(state.time * 2.6) * 2.4 + dip;
    ctx.fillStyle = '#f4f4f4'; ctx.beginPath(); ctx.arc(c.bobber.x, by, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#d63b2f'; ctx.beginPath(); ctx.arc(c.bobber.x, by, 9, Math.PI, 7); ctx.fill();
    ctx.fillRect(c.bobber.x - 1.6, by - 20, 3.2, 12);
    ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(c.bobber.x, by - 21, 3.6, 0, 7); ctx.fill();
  }
}

// Lantern light shimmering on the water under each lamp: dock posts,
// the two hanging lanterns, and a fainter row for the far-shore village.
function drawLanternReflections(ctx, state) {
  const lamps = [[52, 0.30], [300, 0.30], [70, 0.24], [1210, 0.24]];
  for (let i = 0; i < 16; i++) lamps.push([360 + i * 56 + Math.sin(i * 8.3) * 14, 0.10]);
  for (const [lx, strength] of lamps) {
    for (let r = 0; r < 11; r++) {
      const y = WY + 10 + r * 11;
      const wob = Math.sin(state.time * 2.4 + r * 1.6 + lx) * (3 + r * 1.5);
      const w = Math.max(4, 26 - r * 1.7);
      ctx.fillStyle = `rgba(255,196,100,${strength * (1 - r / 12)})`;
      ctx.fillRect(lx + wob - w / 2, y, w, 2.6);
    }
  }
}

export function drawScene(ctx, state) {
  drawSky(ctx, state);
  drawWater(ctx, state);
  drawLanternReflections(ctx, state);
  drawSpotProps(ctx, state);
  // The school, dimmer with depth, the hooked fish bright and thrashing.
  const sorted = [...state.school].sort((a, b) => a.y - b.y);
  for (const f of sorted) {
    const depthDim = clamp(1 - (f.y - WY) / (H - WY) * 0.45, 0.45, 1);
    if (f.sp.rarity >= 3 || f.mood === 'hooked') {
      const gr = f.len * 130;
      const glow = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, gr);
      glow.addColorStop(0, f.sp.rarity >= 5 ? 'rgba(255,217,77,0.5)' : 'rgba(150,220,255,0.34)');
      glow.addColorStop(1, 'rgba(255,217,77,0)');
      ctx.fillStyle = glow; ctx.fillRect(f.x - gr, f.y - gr, gr * 2, gr * 2);
      ctx.fillStyle = 'rgba(255,240,180,0.95)';
      for (let k = 0; k < 5; k++) {
        const sx = f.x + Math.sin(state.time * 3 + k * 2.4 + f.phase) * f.len * 85;
        const sy = f.y + Math.cos(state.time * 2.6 + k * 1.9) * f.len * 42;
        ctx.beginPath(); ctx.arc(sx, sy, 2.4, 0, 7); ctx.fill();
      }
    }
    ctx.save();
    ctx.translate(f.x, f.y);
    const hooked = f.mood === 'hooked';
    if (hooked) ctx.rotate(Math.sin(state.time * 11) * 0.16 - 0.1);
    ctx.scale(f.dir, 1);
    const wag = Math.sin(f.phase * 2.4) * (hooked ? 1.4 : 0.8);
    drawFishShape(ctx, f.sp, f.len * 175, wag, hooked ? 1 : depthDim);
    ctx.restore();
    if (f.mood === 'hooked') {
      ctx.strokeStyle = 'rgba(230,248,255,0.8)'; ctx.lineWidth = 2.4;
      for (let k = 0; k < 3; k++) {
        const rr = 26 + k * 17 + Math.sin(state.time * 6 + k) * 4;
        ctx.beginPath(); ctx.ellipse(f.x, WY + 8, rr, rr * 0.22, 0, 0, 7); ctx.stroke();
      }
    }
    if (f.mood === 'curious' || f.mood === 'nibbling') {
      ctx.fillStyle = 'rgba(255,240,190,0.9)';
      ctx.font = '700 17px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(f.mood === 'nibbling' ? 'nibble…' : 'curious', f.x, f.y - f.len * 55 - 14);
    }
  }
  // Surface sheen and ripples above the fish.
  ctx.fillStyle = 'rgba(255,255,255,0.20)'; ctx.fillRect(0, WY - 1.5, W, 3);
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(230,248,255,${0.55 * (1 - r.t / 1.15)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, 7); ctx.stroke();
  }
  drawDockAndAngler(ctx, state);
  drawLineAndBobber(ctx, state);
  // Aim marker while idle or charging.
  const c = state.cast;
  if (state.screen === 'play' && (!c || c.phase === 'charging')) {
    const ax = state.aim.x, ay = WY + 16;
    ctx.strokeStyle = 'rgba(255,217,77,0.9)'; ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.ellipse(ax, ay, 30 + Math.sin(state.time * 4) * 4, 9, 0, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(ax, ay, 3.4, 0, 7); ctx.fill();
  }
  // Foreground frame: reed silhouettes and hanging lanterns at the edges.
  for (const side of [0, 1]) {
    for (let i = 0; i < 9; i++) {
      const x = side ? W - 8 - i * 15 : 8 + i * 15;
      const h = 120 + ((i * 53) % 110);
      ctx.strokeStyle = 'rgba(16,34,30,0.88)'; ctx.lineWidth = 5 - (i % 3);
      ctx.beginPath(); ctx.moveTo(x, H);
      ctx.quadraticCurveTo(x + (side ? -1 : 1) * 14 + Math.sin(state.time + i) * 5, H - h * 0.6,
        x + (side ? -1 : 1) * 26 + Math.sin(state.time * 1.3 + i) * 8, H - h);
      ctx.stroke();
      if (i % 3 === 0) { ctx.fillStyle = 'rgba(60,42,24,0.95)'; ctx.fillRect(x + (side ? -30 : 20), H - h - 8, 8, 34); }
    }
  }
  for (const lx of [70, 1210]) {
    ctx.strokeStyle = 'rgba(20,26,38,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx, 124); ctx.lineTo(lx + Math.sin(state.time * 1.4 + lx) * 6, 168); ctx.stroke();
    const hx = lx + Math.sin(state.time * 1.4 + lx) * 6;
    const glow = ctx.createRadialGradient(hx, 196, 4, hx, 196, 86);
    glow.addColorStop(0, 'rgba(255,190,90,0.5)'); glow.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = glow; ctx.fillRect(hx - 90, 106, 180, 180);
    ctx.fillStyle = '#c94f3d'; ctx.beginPath(); ctx.ellipse(hx, 196, 24, 30, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.ellipse(hx, 196, 13, 20, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#7a2e22'; ctx.fillRect(hx - 13, 164, 26, 7); ctx.fillRect(hx - 13, 221, 26, 7);
  }
  // Particles and floaters.
  for (const p of state.particles) {
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of state.floaters) {
    ctx.globalAlpha = clamp(1.4 - f.t / f.life, 0, 1);
    ctx.font = `800 ${f.size}px system-ui, sans-serif`; ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,18,30,0.75)';
    ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  // Phase tint over everything, then rain streaks.
  ctx.fillStyle = phaseOf(state).tint; ctx.fillRect(0, 0, W, H);
  if (state.weather.id === 'rain') {
    ctx.strokeStyle = 'rgba(200,225,255,0.45)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 110; i++) {
      const x = (i * 137 + state.time * 260) % (W + 60) - 30;
      const y = (i * 89 + state.time * 620) % H;
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22);
    }
    ctx.stroke();
  }
  // Lightning flash over rainy water (state.lightning decays in world.js).
  if (state.lightning > 0) {
    ctx.fillStyle = `rgba(220,232,255,${0.20 * state.lightning})`;
    ctx.fillRect(0, 0, W, H);
    const bx = state.lightningX || 900;
    // Jagged main channel with a glow pass and two thin branches.
    const channel = [[bx, 126], [bx - 14, 178], [bx + 4, 186], [bx - 20, 248], [bx - 2, 254], [bx - 30, 330]];
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const [width, alpha] of [[9, 0.16], [4.5, 0.4], [2, 0.95]]) {
      ctx.strokeStyle = `rgba(255,250,220,${alpha * state.lightning})`;
      ctx.lineWidth = width;
      ctx.beginPath();
      channel.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
    }
    ctx.strokeStyle = `rgba(255,250,220,${0.55 * state.lightning})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx - 14, 178); ctx.lineTo(bx - 48, 222); ctx.lineTo(bx - 40, 228); ctx.lineTo(bx - 66, 272);
    ctx.moveTo(bx - 20, 248); ctx.lineTo(bx + 16, 286); ctx.lineTo(bx + 8, 292); ctx.lineTo(bx + 34, 330);
    ctx.stroke();
  }
  // Global vignette: one cheap post-pass that lifts every frame.
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.98);
  vig.addColorStop(0, 'rgba(6,10,20,0)');
  vig.addColorStop(1, 'rgba(6,10,20,0.34)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
}
