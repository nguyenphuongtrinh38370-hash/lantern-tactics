// Lantern Tactics — config.js
// One job: every constant that defines the board, the terrain and the unit classes.
// Nothing here reads the DOM or draws anything; it only describes the game.

export const TILE = 64;
export const COLS = 10;
export const ROWS = 8;

// Terrain legend for the map rows below:
//   '.' grass (open)   '#' stone wall (blocks movement and sight)
//   '~' pond (blocks movement)   'L' lantern post (open, +1 damage while standing on it)
export const MAP_ROWS = [
  '..........',
  '..#....#..',
  '..#..~~...',
  '....~~....',
  '.L....L...',
  '....##....',
  '..#....#..',
  '..........',
];

export const TERRAIN = {
  GRASS: '.',
  WALL: '#',
  POND: '~',
  LANTERN: 'L',
};

// A unit class: name, look, and combat numbers. All numbers are tuned so the
// player side wins a careful game and loses a careless one.
export const CLASSES = {
  keeper: {
    label: 'Lantern Keeper',
    glyph: 'K',
    color: '#f5b942',
    dark: '#8a6410',
    shape: 'shield',
    hp: 12,
    move: 3,
    range: 1,
    dmg: 4,
    speed: 5,
    blurb: 'Melee brawler. Holds the line with a heavy lantern.',
  },
  archer: {
    label: 'Ember Archer',
    glyph: 'A',
    color: '#ff7a59',
    dark: '#8a2f16',
    shape: 'arrow',
    hp: 8,
    move: 2,
    range: 3,
    dmg: 3,
    speed: 6,
    blurb: 'Long bow. Deadly at range, shaky at full stretch (80% hit at range 3).',
  },
  warden: {
    label: 'Frost Warden',
    glyph: 'W',
    color: '#7fd4ff',
    dark: '#1d5a7a',
    shape: 'diamond',
    hp: 9,
    move: 2,
    range: 2,
    dmg: 3,
    speed: 5,
    blurb: 'Ice magic. Every attack also mends the weakest nearby ally (+2 HP).',
  },
  crawler: {
    label: 'Shadow Crawler',
    glyph: 'C',
    color: '#9b7ede',
    dark: '#3d2a6b',
    shape: 'claw',
    hp: 7,
    move: 2,
    range: 1,
    dmg: 3,
    speed: 4,
    blurb: 'A hungry shadow. Shuffles forward and bites.',
  },
  spitter: {
    label: 'Shadow Spitter',
    glyph: 'S',
    color: '#c86dd7',
    dark: '#5c2a66',
    shape: 'orb',
    hp: 6,
    move: 2,
    range: 2,
    dmg: 2,
    speed: 5,
    blurb: 'Spits gloom from two tiles away. Fragile up close.',
  },
};

// Starting squads. Player units guard the south edge; the shadows hold the north.
export const PLAYER_SQUAD = [
  { name: 'Bram', cls: 'keeper', x: 2, y: 7 },
  { name: 'Sella', cls: 'keeper', x: 7, y: 7 },
  { name: 'Pip', cls: 'archer', x: 4, y: 6 },
  { name: 'Wren', cls: 'warden', x: 5, y: 7 },
];

export const ENEMY_SQUAD = [
  { name: 'Gloom', cls: 'crawler', x: 2, y: 0 },
  { name: 'Murk', cls: 'crawler', x: 5, y: 1 },
  { name: 'Shade', cls: 'crawler', x: 8, y: 0 },
  { name: 'Hiss', cls: 'spitter', x: 3, y: 1 },
  { name: 'Vex', cls: 'spitter', x: 7, y: 1 },
];

// Hit chance rules, shown to the player before every attack.
export const HIT_BASE = 100; // melee and short ranged shots always land
export const HIT_LONG_RANGE = 80; // ranged attack at its maximum range
export const HIT_LONG_RANGE_FOR = ['archer', 'spitter'];
export const LANTERN_BONUS_DMG = 1; // +1 damage while the attacker stands on a lantern tile
