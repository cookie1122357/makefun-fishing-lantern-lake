// Seeded randomness for Lantern Lake: one stream drives fish, weather and
// bite timing so a seed replays the same morning, and screenshots and the
// automated play-test can ask for a known lake.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const next = () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    // Weighted pick over [weight, value] pairs.
    weighted(pairs) {
      let total = 0;
      for (const [w] of pairs) total += w;
      let roll = next() * total;
      for (const [w, v] of pairs) { roll -= w; if (roll <= 0) return v; }
      return pairs[pairs.length - 1][1];
    },
  };
}

export function seedFromQuery() {
  const q = new URLSearchParams(location.search);
  const raw = q.get('seed');
  if (raw !== null && raw !== '') {
    let h = 2166136261;
    for (const ch of raw) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  return (Math.random() * 4294967296) >>> 0;
}

export const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
