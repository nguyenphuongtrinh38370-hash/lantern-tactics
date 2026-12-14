// Lantern Tactics — input.js
// One job: mouse and keyboard. Clicking selects, moves and attacks;
// keys do the same for players who prefer the keyboard.

import { TILE, COLS, ROWS } from './config.js';
import { unitAt, reachableTiles, attackableTargets, moveUnit, attackUnit, checkEnd, endPlayerTurn, aliveUnits } from './state.js';

export function tileFromEvent(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor(((event.clientX - rect.left) / rect.width) * COLS);
  const y = Math.floor(((event.clientY - rect.top) / rect.height) * ROWS);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y };
}

export function attachInput(game, canvas, refresh) {
  canvas.addEventListener('mousemove', (event) => {
    const tile = tileFromEvent(canvas, event);
    if (!tile) return;
    if (!game.hover || game.hover.x !== tile.x || game.hover.y !== tile.y) {
      game.hover = tile;
      refresh();
    }
  });
  canvas.addEventListener('mouseleave', () => {
    game.hover = null;
    refresh();
  });

  canvas.addEventListener('click', (event) => {
    if (game.phase !== 'player') return;
    const tile = tileFromEvent(canvas, event);
    if (!tile) return;
    handleTileClick(game, tile);
    refresh();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      game.selectedId = null;
      refresh();
      return;
    }
    if (event.key === ' ' || event.key === 'Enter') {
      if (game.phase === 'player') {
        endPlayerTurn(game);
        refresh();
      }
      event.preventDefault();
      return;
    }
    const n = Number.parseInt(event.key, 10);
    if (n >= 1 && n <= 4 && game.phase === 'player') {
      const mine = aliveUnits(game, 'player');
      const pick = mine[n - 1];
      if (pick) {
        game.selectedId = pick.id;
        refresh();
      }
    }
  });
}

function handleTileClick(game, tile) {
  const clicked = unitAt(game, tile.x, tile.y);
  const selected = game.units.find((u) => u.id === game.selectedId && u.hp > 0);

  // Clicking a foe while one of ours is selected: attack if in range.
  if (selected && clicked && clicked.side === 'enemy') {
    if (selected.acted) return;
    if (attackableTargets(game, selected).some((t) => t.id === clicked.id)) {
      attackUnit(game, selected, clicked);
      checkEnd(game);
      return;
    }
  }
  // Clicking one of ours: select it (even after it acted, to inspect it).
  if (clicked && clicked.side === 'player') {
    game.selectedId = clicked.id;
    return;
  }
  // Clicking a reachable tile: move the selected unit there.
  if (selected && !selected.acted && !selected.moved) {
    const moves = reachableTiles(game, selected);
    if (moves.has(`${tile.x},${tile.y}`)) {
      moveUnit(game, selected, tile.x, tile.y);
      checkEnd(game);
    }
  }
}
