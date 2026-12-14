[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/nguyenphuongtrinh38370-hash/lantern-tactics/rank.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/nguyenphuongtrinh38370-hash/lantern-tactics/reward.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)

# Lantern Tactics 🏮

A complete, original turn-based tactics game that runs offline in a desktop browser: four lantern-bearers defend a night garden against five hungry shadows on a 10×8 grid.

## How to play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and visit http://localhost:8080). No network, no build step — every file the game loads lives under `game/`.

- **Click** a lantern-bearer to select it. Blue tiles show where it can move, red foes are in attack range, and every reachable foe shows its damage preview (`-4 · 100%`).
- **Click a blue tile** to move, **click a red foe** to attack. Standing on a lantern post (🟡) adds +1 damage.
- **Long shots can miss**: ranged attacks at maximum range hit 80% of the time, and the battle log tells you exactly why a shot missed.
- **Frost Warden** mends the weakest adjacent ally (+2 HP) whenever she attacks.
- **End Turn** (or `Space`) hands the board to the shadows; their AI hunts your nearest unit. Defeat all five shadows to win. Keys: `1–4` select a unit, `Esc` deselects.

## The squads

| Lantern-bearers | | Shadows | |
|---|---|---|---|
| Bram & Sella — Lantern Keepers | melee, 12 HP, 4 dmg | Gloom, Murk, Shade — Crawlers | melee, 7 HP, 3 dmg |
| Pip — Ember Archer | range 3, 8 HP, 3 dmg | Hiss & Vex — Spitters | range 2, 6 HP, 2 dmg |
| Wren — Frost Warden | range 2, 9 HP, 3 dmg + heal | | |

Terrain matters: stone walls and ponds block movement, lantern posts reward bold positioning, and the turn-order strip always shows who acts next.

## Layout

- `game/index.html` + `game/style.css` — the page
- `game/src/config.js` — board, terrain, unit classes
- `game/src/state.js` — rules: movement, combat, turns, victory
- `game/src/ai.js` — the shadow AI
- `game/src/render.js` — canvas board + DOM panels
- `game/src/input.js` — mouse and keyboard
- `game/src/main.js` — bootstrap and game loop
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `screenshots/` — real renders of the game in a browser

Built for the [make.fun best turn-based tactics game](https://make.fun/c/best-turn-based-tactics-game-20261213-1600) bounty. Original art, names and code; MIT licensed.
