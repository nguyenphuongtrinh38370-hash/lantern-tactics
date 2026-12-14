// Lantern Tactics — ai.js
// One job: the enemy turn. Each shadow picks the nearest living lantern-bearer,
// shuffles toward it, and strikes when it can reach. Greedy and readable on
// purpose: the player can bait, block and out-range it.

import { COLS, ROWS } from './config.js';
import { manhattan, attackableTargets, moveUnit, attackUnit, aliveUnits, checkEnd, isWalkable, unitAt } from './state.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The shortest walk from (sx, sy) to any tile next to the target, avoiding
// walls, ponds and other units. Returns the first step of that walk, or null.
function stepToward(game, unit, target) {
  const start = `${unit.x},${unit.y}`;
  const prev = new Map([[start, null]]);
  const queue = [[unit.x, unit.y]];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (manhattan(x, y, target.x, target.y) === 1) {
      // Walk the chain back to the first step after the start.
      let key = `${x},${y}`;
      let first = key;
      while (prev.get(key) !== start && prev.get(key) !== null) {
        first = key;
        key = prev.get(key);
      }
      const [fx, fy] = first.split(',').map(Number);
      return [fx, fy];
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      const key = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      if (prev.has(key) || !isWalkable(nx, ny)) continue;
      if (unitAt(game, nx, ny) && !(nx === unit.x && ny === unit.y)) continue;
      prev.set(key, `${x},${y}`);
      queue.push([nx, ny]);
    }
  }
  return null;
}

// One shadow's whole turn: strike if it can, else walk its full move toward
// the nearest player unit, then strike if the walk brought it in range.
export async function takeEnemyTurn(game, enemy, instant, onStep) {
  const foes = aliveUnits(game, 'player');
  if (!foes.length) return;
  const target = foes.slice().sort((a, b) => manhattan(enemy.x, enemy.y, a.x, a.y) - manhattan(enemy.x, enemy.y, b.x, b.y))[0];
  let targets = attackableTargets(game, enemy);
  if (!targets.length) {
    for (let step = 0; step < enemy.move; step++) {
      const next = stepToward(game, enemy, target);
      if (!next) break;
      moveUnit(game, enemy, next[0], next[1]);
      onStep?.();
      if (!instant) await sleep(260);
      if (attackableTargets(game, enemy).length) break;
    }
    targets = attackableTargets(game, enemy);
  }
  if (targets.length) {
    const victim = targets.slice().sort((a, b) => a.hp - b.hp)[0];
    attackUnit(game, enemy, victim);
    onStep?.();
    if (!instant) await sleep(320);
  }
  enemy.moved = true;
  enemy.acted = true;
}

export async function runEnemyPhase(game, instant, onStep) {
  const enemies = aliveUnits(game, 'enemy');
  for (const enemy of enemies) {
    if (game.phase !== 'enemy') return;
    await takeEnemyTurn(game, enemy, instant, onStep);
    if (checkEnd(game)) return;
  }
}
