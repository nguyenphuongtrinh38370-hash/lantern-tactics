// Lantern Tactics — state.js
// One job: the rules of the battle. Board, units, movement, combat, turns,
// victory and defeat. No drawing and no DOM here — pure game logic the
// renderer and the input handler both read.

import { COLS, ROWS, MAP_ROWS, CLASSES, PLAYER_SQUAD, ENEMY_SQUAD, HIT_BASE, HIT_LONG_RANGE, HIT_LONG_RANGE_FOR, LANTERN_BONUS_DMG, TERRAIN } from './config.js';

let uid = 0;

export function makeUnit(side, spec) {
  const cls = CLASSES[spec.cls];
  return {
    id: ++uid,
    side,
    name: spec.name,
    cls: spec.cls,
    label: cls.label,
    glyph: cls.glyph,
    color: cls.color,
    dark: cls.dark,
    shape: cls.shape,
    x: spec.x,
    y: spec.y,
    hp: cls.hp,
    maxHp: cls.hp,
    move: cls.move,
    range: cls.range,
    dmg: cls.dmg,
    speed: cls.speed,
    blurb: cls.blurb,
    moved: false,
    acted: false,
  };
}

export function newGame() {
  uid = 0;
  const units = [
    ...PLAYER_SQUAD.map((s) => makeUnit('player', s)),
    ...ENEMY_SQUAD.map((s) => makeUnit('enemy', s)),
  ];
  return {
    units,
    round: 1,
    phase: 'player', // 'player' | 'enemy' | 'won' | 'lost'
    selectedId: null,
    hover: null, // {x, y} tile under the mouse
    log: [],
    kills: 0,
    shotsFired: 0,
    shotsHit: 0,
    startedAt: Date.now(),
  };
}

export function terrainAt(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return TERRAIN.WALL;
  return MAP_ROWS[y][x];
}

export function isWalkable(x, y) {
  const t = terrainAt(x, y);
  return t === TERRAIN.GRASS || t === TERRAIN.LANTERN;
}

export function unitAt(game, x, y) {
  return game.units.find((u) => u.hp > 0 && u.x === x && u.y === y) ?? null;
}

export function aliveUnits(game, side) {
  return game.units.filter((u) => u.side === side && u.hp > 0);
}

export function manhattan(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

// Breadth-first reachable tiles for a unit: up to `unit.move` steps over
// walkable, unoccupied tiles. Returns a Set of "x,y" keys.
export function reachableTiles(game, unit) {
  const seen = new Set([`${unit.x},${unit.y}`]);
  const out = new Set();
  let frontier = [[unit.x, unit.y, 0]];
  while (frontier.length) {
    const next = [];
    for (const [x, y, d] of frontier) {
      if (d >= unit.move) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        const key = `${nx},${ny}`;
        if (seen.has(key) || !isWalkable(nx, ny)) continue;
        if (unitAt(game, nx, ny)) continue;
        seen.add(key);
        out.add(key);
        next.push([nx, ny, d + 1]);
      }
    }
    frontier = next;
  }
  return out;
}

// Enemies a unit could strike from where it stands right now.
export function attackableTargets(game, unit) {
  return aliveUnits(game, unit.side === 'player' ? 'enemy' : 'player').filter(
    (t) => manhattan(unit.x, unit.y, t.x, t.y) <= unit.range,
  );
}

// Hit chance for one attack, and why: long ranged shots can miss.
export function hitChanceFor(attacker, target) {
  const dist = manhattan(attacker.x, attacker.y, target.x, target.y);
  if (HIT_LONG_RANGE_FOR.includes(attacker.cls) && dist >= attacker.range) return HIT_LONG_RANGE;
  return HIT_BASE;
}

export function damageFor(game, attacker) {
  let dmg = attacker.dmg;
  if (terrainAt(attacker.x, attacker.y) === TERRAIN.LANTERN) dmg += LANTERN_BONUS_DMG;
  return dmg;
}

export function addLog(game, text) {
  game.log.unshift(text);
  if (game.log.length > 40) game.log.length = 40;
}

// Turn order: every living unit, fastest first, ties broken player-first.
// Acted units are shown dimmed; the order never changes mid-round.
export function turnOrder(game) {
  return [...game.units]
    .filter((u) => u.hp > 0)
    .sort((a, b) => b.speed - a.speed || (a.side === 'player' ? -1 : 1) - (b.side === 'player' ? -1 : 1));
}

export function moveUnit(game, unit, x, y) {
  unit.x = x;
  unit.y = y;
  unit.moved = true;
  addLog(game, `${unit.name} moves to (${x + 1}, ${y + 1}).`);
}

// Resolve one attack. Returns {hit, dmg, killed, roll, chance}.
export function attackUnit(game, attacker, target) {
  const chance = hitChanceFor(attacker, target);
  const roll = Math.floor(Math.random() * 100) + 1;
  const hit = roll <= chance;
  game.shotsFired += 1;
  attacker.acted = true;
  if (!hit) {
    addLog(game, `${attacker.name} attacks ${target.name} — MISS! (rolled ${roll}, needed ≤ ${chance})`);
    return { hit: false, dmg: 0, killed: false, roll, chance };
  }
  const dmg = damageFor(game, attacker);
  target.hp = Math.max(0, target.hp - dmg);
  game.shotsHit += 1;
  const lantern = terrainAt(attacker.x, attacker.y) === TERRAIN.LANTERN ? ' (lantern +1)' : '';
  addLog(game, `${attacker.name} hits ${target.name} for ${dmg}${lantern}. ${target.name} has ${target.hp}/${target.maxHp} HP left.`);
  // Frost Warden mends the weakest ally standing next to her.
  if (attacker.cls === 'warden') {
    const ally = aliveUnits(game, attacker.side)
      .filter((a) => a.id !== attacker.id && manhattan(a.x, a.y, attacker.x, attacker.y) === 1 && a.hp < a.maxHp)
      .sort((a, b) => a.hp - b.hp)[0];
    if (ally) {
      ally.hp = Math.min(ally.maxHp, ally.hp + 2);
      addLog(game, `Wren's frost mends ${ally.name} (+2 HP, now ${ally.hp}/${ally.maxHp}).`);
    }
  }
  const killed = target.hp <= 0;
  if (killed) {
    game.kills += 1;
    addLog(game, `${target.name} falls!`);
  }
  return { hit: true, dmg, killed, roll, chance };
}

export function checkEnd(game) {
  if (aliveUnits(game, 'enemy').length === 0) {
    game.phase = 'won';
    addLog(game, `Victory! Every shadow is gone after ${game.round} round${game.round > 1 ? 's' : ''}.`);
    return 'won';
  }
  if (aliveUnits(game, 'player').length === 0) {
    game.phase = 'lost';
    addLog(game, 'Defeat. The lanterns go dark…');
    return 'lost';
  }
  return null;
}

export function endPlayerTurn(game) {
  game.units.forEach((u) => {
    if (u.side === 'player') {
      u.moved = false;
      u.acted = false;
    }
  });
  game.selectedId = null;
  game.phase = 'enemy';
  addLog(game, `— Round ${game.round}: the shadows stir. —`);
}

export function endEnemyTurn(game) {
  game.units.forEach((u) => {
    u.moved = false;
    u.acted = false;
  });
  game.round += 1;
  game.phase = 'player';
  addLog(game, `— Round ${game.round}: your move. —`);
}
