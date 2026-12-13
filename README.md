# Lantern Lake — a dawn fishing ledger

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/cookie1122357/makefun-fishing-lantern-lake/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/cookie1122357/makefun-fishing-lantern-lake/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

An original, offline canvas fishing game built for the
[make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).
No libraries, no image or sound files — every fish, lantern and splash is
drawn and synthesized in code.

**7 species (1 legendary) · 3 spots · 5 times of day · 4 weathers
(clear / breeze / rain with lightning / mist) · rods, bait & line shop ·
daily quests · full-screen collection & catch log · tension-band fight
with telegraphed surges · fully procedural art & synthesized audio,
zero assets, offline.**

How to play, in five lines: aim with the mouse; hold SPACE to charge
the cast and release to throw; ignore the nibble teases and strike only
when the bobber plunges with a `!`; hold to reel, keep the tension
meter in the green band, and ease off when the fish telegraphs a surge;
sell the day in the collection log (L) and spend it in the tackle
shop (B) before the lanterns take over.

## Play

Serve the folder and open the game, or open `game/index.html` directly:

```sh
node serve.ts        # http://localhost:8080
```

- **Aim** with the mouse (or ← →). **Hold SPACE** to charge the cast,
  release to throw.
- **Read the bobber**: fish shadow it and nibble (`…`); strike only when
  it plunges with a `!` — early strikes scare them off.
- **Fight on tension**: hold to reel, keep the meter in the green band,
  ease off when the fish telegraphs a surge. Red snaps the line, slack
  slips the hook.
- **Three spots** (1 Lantern Dock, 2 Reed Hollow, 3 Deep Bell Buoy),
  five hours of light from dawn to lantern night, four weathers, and
  seven original species — including the golden Dawnmother, who keeps
  dawn hours.
- **Daily quests and a species collection** stay on screen: catch 8,
  meet 4 species, earn 200c, with progress bars and a 7-species
  collection strip that lights up as you meet them. Rare fish glow
  and sparkle under the surface; hooked fish wear their rarity stars.
- Every catch is **counted in the collection log** (L): a full-screen
  7-species grid (unmet species stay silhouettes marked `???`, the
  Dawnmother's slot ringed in gold) over the recent-catches ledger. Spend it in the **tackle shop**
  (B): bait draws rarer fish and lengthens the bite window, rods widen
  the safe tension band and the cast, line survives the red.

Keys: SPACE/mouse cast & reel · 1/2/3 spots · B shop · L log · H help ·
P pause · M mute · R new day.

## Layout

- `game/` — the static game (`index.html` + ES modules in `game/src/`:
  species, world, fishing mechanics, renderer, panels, audio).
- `screenshots/` — real renders of the game (scripted play, `?shot=`).
- `main.ts` — Node 22 hand-in: copies `game/` + `screenshots/` to the
  output dir and writes `dossier.json` via `vendor/makefun-game.ts`.
- `vendor/makefun-game.ts` — the kit library, unchanged.

MIT licensed. See `LICENSE`.
