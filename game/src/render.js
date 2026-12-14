// Lantern Tactics — render.js
// One job: everything the player sees. The canvas board (grid, terrain,
// move/attack overlays, units, hit preview) and the DOM side panels
// (turn order, selected-unit card, combat log).

import { TILE, COLS, ROWS, MAP_ROWS, TERRAIN } from './config.js';
import { terrainAt, reachableTiles, attackableTargets, hitChanceFor, damageFor, turnOrder, aliveUnits, manhattan } from './state.js';

const GRASS_A = '#22344d';
const GRASS_B = '#1d2c42';
const GRID_LINE = 'rgba(255, 235, 180, 0.10)';

export function drawBoard(ctx, game) {
  ctx.clearRect(0, 0, COLS * TILE, ROWS * TILE);
  // Tiles.
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const t = MAP_ROWS[y][x];
      ctx.fillStyle = (x + y) % 2 === 0 ? GRASS_A : GRASS_B;
      ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      if (t === TERRAIN.WALL) {
        ctx.fillStyle = '#4a4f5e';
        ctx.fillRect(x * TILE + 4, y * TILE + 4, TILE - 8, TILE - 8);
        ctx.fillStyle = '#5d6373';
        ctx.fillRect(x * TILE + 4, y * TILE + 4, TILE - 8, 10);
        ctx.strokeStyle = '#2c2f38';
        ctx.strokeRect(x * TILE + 4, y * TILE + 4, TILE - 8, TILE - 8);
      } else if (t === TERRAIN.POND) {
        ctx.fillStyle = '#1b4d6b';
        ctx.beginPath();
        ctx.ellipse(x * TILE + TILE / 2, y * TILE + TILE / 2, 26, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(140, 210, 255, 0.35)';
        ctx.beginPath();
        ctx.ellipse(x * TILE + TILE / 2 - 6, y * TILE + TILE / 2 - 5, 12, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (t === TERRAIN.LANTERN) {
        ctx.strokeStyle = '#f5b942';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x * TILE + TILE / 2, y * TILE + TILE / 2, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#f5b942';
        ctx.beginPath();
        ctx.arc(x * TILE + TILE / 2, y * TILE + TILE / 2, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe9a8';
        ctx.beginPath();
        ctx.arc(x * TILE + TILE / 2, y * TILE + TILE / 2, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = GRID_LINE;
      ctx.lineWidth = 1;
      ctx.strokeRect(x * TILE + 0.5, y * TILE + 0.5, TILE - 1, TILE - 1);
    }
  }

  const selected = game.units.find((u) => u.id === game.selectedId && u.hp > 0);
  // Move + attack overlays for the selected unit.
  if (selected && game.phase === 'player' && !selected.acted) {
    const moves = selected.moved ? new Set() : reachableTiles(game, selected);
    ctx.fillStyle = 'rgba(90, 160, 255, 0.30)';
    for (const key of moves) {
      const [x, y] = key.split(',').map(Number);
      ctx.fillRect(x * TILE + 3, y * TILE + 3, TILE - 6, TILE - 6);
    }
    for (const t of attackableTargets(game, selected)) {
      ctx.fillStyle = 'rgba(255, 70, 70, 0.45)';
      ctx.fillRect(t.x * TILE + 3, t.y * TILE + 3, TILE - 6, TILE - 6);
      ctx.strokeStyle = '#ff5a5a';
      ctx.lineWidth = 2;
      ctx.strokeRect(t.x * TILE + 3, t.y * TILE + 3, TILE - 6, TILE - 6);
      // Damage preview on every reachable foe.
      const chance = hitChanceFor(selected, t);
      const dmg = damageFor(game, selected);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`-${dmg}  ${chance}%`, t.x * TILE + TILE / 2, t.y * TILE + 16);
    }
    // Attack range ring (from where the unit stands).
    ctx.strokeStyle = 'rgba(255, 90, 90, 0.35)';
    ctx.lineWidth = 1.5;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (manhattan(selected.x, selected.y, x, y) === selected.range && terrainAt(x, y) !== TERRAIN.WALL) {
          ctx.strokeRect(x * TILE + 6, y * TILE + 6, TILE - 12, TILE - 12);
        }
      }
    }
  }

  // Hovered tile outline.
  if (game.hover) {
    ctx.strokeStyle = 'rgba(255, 233, 168, 0.9)';
    ctx.lineWidth = 2;
    ctx.strokeRect(game.hover.x * TILE + 2, game.hover.y * TILE + 2, TILE - 4, TILE - 4);
  }

  // Units, enemies first so the selected player unit draws on top.
  const ordered = [...game.units].filter((u) => u.hp > 0).sort((a, b) => (a.side === 'enemy' ? -1 : 1));
  for (const u of ordered) drawUnit(ctx, game, u);
}

function drawUnit(ctx, game, u) {
  const cx = u.x * TILE + TILE / 2;
  const cy = u.y * TILE + TILE / 2;
  const isSelected = u.id === game.selectedId;
  const isEnemy = u.side === 'enemy';

  if (isSelected) {
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 29, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Shadow under the token.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 20, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body silhouette: each class has its own shape.
  ctx.fillStyle = u.color;
  ctx.strokeStyle = u.dark;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (u.shape === 'shield') {
    ctx.moveTo(cx, cy - 20);
    ctx.lineTo(cx + 17, cy - 12);
    ctx.lineTo(cx + 15, cy + 10);
    ctx.quadraticCurveTo(cx, cy + 22, cx - 15, cy + 10);
    ctx.lineTo(cx - 17, cy - 12);
    ctx.closePath();
  } else if (u.shape === 'arrow') {
    ctx.moveTo(cx, cy - 21);
    ctx.lineTo(cx + 18, cy + 4);
    ctx.lineTo(cx + 7, cy + 4);
    ctx.lineTo(cx + 7, cy + 18);
    ctx.lineTo(cx - 7, cy + 18);
    ctx.lineTo(cx - 7, cy + 4);
    ctx.lineTo(cx - 18, cy + 4);
    ctx.closePath();
  } else if (u.shape === 'diamond') {
    ctx.moveTo(cx, cy - 21);
    ctx.lineTo(cx + 16, cy);
    ctx.lineTo(cx, cy + 21);
    ctx.lineTo(cx - 16, cy);
    ctx.closePath();
  } else if (u.shape === 'claw') {
    ctx.moveTo(cx - 16, cy + 14);
    ctx.quadraticCurveTo(cx - 20, cy - 14, cx, cy - 20);
    ctx.quadraticCurveTo(cx + 20, cy - 14, cx + 16, cy + 14);
    ctx.quadraticCurveTo(cx, cy + 6, cx - 16, cy + 14);
    ctx.closePath();
  } else {
    ctx.arc(cx, cy, 19, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();

  // Enemy eyes.
  if (isEnemy) {
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(cx - 6, cy - 4, 2.6, 0, Math.PI * 2);
    ctx.arc(cx + 6, cy - 4, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glyph letter.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(u.glyph, cx, cy + (isEnemy ? 6 : 1));

  // HP bar.
  const w = 40;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(cx - w / 2, cy + 24, w, 6);
  ctx.fillStyle = u.hp / u.maxHp > 0.5 ? '#58d68d' : u.hp / u.maxHp > 0.25 ? '#f5b942' : '#ff5a5a';
  ctx.fillRect(cx - w / 2, cy + 24, (w * u.hp) / u.maxHp, 6);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.fillText(`${u.hp}/${u.maxHp}`, cx, cy + 37);

  // Acted units go dim.
  if (u.acted || u.moved) {
    ctx.fillStyle = 'rgba(10, 14, 26, 0.35)';
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textBaseline = 'alphabetic';
}

// ---- DOM panels -----------------------------------------------------------

export function renderPanels(game, els) {
  // Top bar.
  const players = aliveUnits(game, 'player').length;
  const enemies = aliveUnits(game, 'enemy').length;
  els.phase.textContent =
    game.phase === 'won' ? '🏮 Victory!'
    : game.phase === 'lost' ? '🌑 Defeat'
    : game.phase === 'enemy' ? `Round ${game.round} — Shadows move…`
    : `Round ${game.round} — Your turn`;
  els.counts.textContent = `Lanterns ${players} · Shadows ${enemies}`;
  els.endTurn.disabled = game.phase !== 'player';

  // Turn order strip: fastest first, acted units dimmed.
  els.order.innerHTML = '';
  for (const u of turnOrder(game)) {
    const chip = document.createElement('span');
    chip.className = 'chip' + (u.side === 'enemy' ? ' foe' : '') + (u.acted ? ' done' : '') + (u.id === game.selectedId ? ' sel' : '');
    chip.textContent = `${u.glyph} ${u.name} ${u.hp}/${u.maxHp}`;
    chip.title = `${u.label} — ${u.blurb}`;
    els.order.appendChild(chip);
  }

  // Selected unit card.
  const sel = game.units.find((u) => u.id === game.selectedId && u.hp > 0);
  if (sel) {
    const targets = attackableTargets(game, sel);
    els.card.innerHTML =
      `<b style="color:${sel.color}">${sel.name} — ${sel.label}</b><br>` +
      `HP ${sel.hp}/${sel.maxHp} · Move ${sel.move} · Range ${sel.range} · Dmg ${sel.dmg}<br>` +
      `<span class="muted">${sel.blurb}</span><br>` +
      (sel.acted ? '<span class="muted">Already acted this round.</span>'
        : targets.length ? `Can strike: ${targets.map((t) => `${t.name} (−${damageFor(game, sel)}, ${hitChanceFor(sel, t)}% hit)`).join(', ')}`
        : sel.moved ? 'Moved. No foe in range — end the turn or wait.'
        : 'Click a blue tile to move, a red foe to attack.');
  } else {
    els.card.innerHTML = '<span class="muted">Click one of your lantern-bearers to select it.<br>Blue tiles: where it can move. Red foes: in attack range.</span>';
  }

  // Combat log.
  els.log.innerHTML = '';
  for (const line of game.log.slice(0, 8)) {
    const li = document.createElement('li');
    li.textContent = line;
    els.log.appendChild(li);
  }
}
