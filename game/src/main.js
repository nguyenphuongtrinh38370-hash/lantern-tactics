// Lantern Tactics — main.js
// One job: start the game and keep it running. Builds the board, wires the
// buttons and overlays, runs the enemy phase, and repaints after every step.

import { TILE, COLS, ROWS } from './config.js';
import { newGame, endPlayerTurn, endEnemyTurn, checkEnd, aliveUnits } from './state.js';
import { runEnemyPhase } from './ai.js';
import { drawBoard, renderPanels } from './render.js';
import { attachInput } from './input.js';

const params = new URLSearchParams(location.search);
const INSTANT = params.get('instant') === '1'; // test driver: enemy acts with no delays

let game = newGame();
let enemyRunning = false;

const canvas = document.getElementById('board');
canvas.width = COLS * TILE;
canvas.height = ROWS * TILE;
const ctx = canvas.getContext('2d');

const els = {
  phase: document.getElementById('phase'),
  counts: document.getElementById('counts'),
  order: document.getElementById('order'),
  card: document.getElementById('card'),
  log: document.getElementById('log'),
  endTurn: document.getElementById('end-turn'),
  overlay: document.getElementById('overlay'),
  overlayTitle: document.getElementById('overlay-title'),
  overlayText: document.getElementById('overlay-text'),
  overlayBtn: document.getElementById('overlay-btn'),
};

function refresh() {
  drawBoard(ctx, game);
  renderPanels(game, els);
  if (game.phase === 'won' || game.phase === 'lost') showEndOverlay();
}

function showTitle() {
  els.overlayTitle.textContent = '🏮 Lantern Tactics';
  els.overlayText.innerHTML =
    'A night garden, five hungry shadows, four lantern-bearers.<br><br>' +
    '<b>How to play:</b> click a lantern-bearer to select it — blue tiles are where it can move, ' +
    'red foes are in attack range. Click a tile to move, a foe to strike. ' +
    'Standing on a <b style="color:#f5b942">lantern post</b> adds +1 damage. ' +
    'Long shots at full range only hit 80% of the time — the log tells you why a shot missed.<br><br>' +
    'Defeat all five shadows to win. Keys: <b>1–4</b> select a unit, <b>Space</b> ends the turn, <b>Esc</b> deselects.';
  els.overlayBtn.textContent = 'Begin the Night';
  els.overlay.classList.remove('hidden');
  els.overlayBtn.onclick = () => {
    els.overlay.classList.add('hidden');
    refresh();
  };
}

function showEndOverlay() {
  const won = game.phase === 'won';
  const accuracy = game.shotsFired ? Math.round((game.shotsHit / game.shotsFired) * 100) : 0;
  els.overlayTitle.textContent = won ? '🏮 Victory!' : '🌑 Defeat';
  els.overlayText.innerHTML = won
    ? `Every shadow is gone. The garden glows again.<br><br>Rounds: <b>${game.round}</b> · Lantern-bearers standing: <b>${aliveUnits(game, 'player').length}/4</b> · Shots: <b>${game.shotsHit}/${game.shotsFired} (${accuracy}%)</b>`
    : `The lanterns go dark…<br><br>You reached round <b>${game.round}</b>. Try again — bait the crawlers onto the lantern posts and keep Pip at range.`;
  els.overlayBtn.textContent = 'Play Again';
  els.overlay.classList.remove('hidden');
  els.overlayBtn.onclick = () => {
    // Reset in place: the input handlers hold this same object.
    Object.assign(game, newGame());
    els.overlay.classList.add('hidden');
    refresh();
  };
}

els.endTurn.addEventListener('click', () => {
  if (game.phase !== 'player' || enemyRunning) return;
  endPlayerTurn(game);
  refresh();
  void runEnemyTurn();
});

async function runEnemyTurn() {
  enemyRunning = true;
  await runEnemyPhase(game, INSTANT, refresh);
  enemyRunning = false;
  if (game.phase === 'enemy') {
    endEnemyTurn(game);
    refresh();
  }
  refresh();
}

// Test hook for the maker's own playtest driver: read-only state plus the
// same clicks a human would make. Not used by the game itself.
window.__lantern = {
  game: () => game,
  tileCenter: (x, y) => {
    const r = canvas.getBoundingClientRect();
    return { x: r.left + ((x + 0.5) / COLS) * r.width, y: r.top + ((y + 0.5) / ROWS) * r.height };
  },
};

attachInput(game, canvas, refresh);
refresh();
showTitle();
