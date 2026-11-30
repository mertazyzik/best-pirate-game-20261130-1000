// The HUD: top bar (score, wave, objective) and the parchment crew/cargo
// panel on the right — crew, morale, cargo, hull and wind. Plus the
// full-screen banners for title, victory and defeat.

import { CANNON, CONTROLS, PAL, PANEL, PLAYER, VIEW, WIN_SINKS } from './config.js';
import { clamp } from './random.js';

function bar(ctx, x, y, w, h, frac, fill, bg = 'rgba(16,24,32,0.35)') {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.strokeStyle = 'rgba(43,29,14,0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

export function drawTopBar(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(11,32,44,0.82)';
  ctx.fillRect(0, 0, PANEL.x - 10, 44);
  ctx.fillStyle = PAL.gold;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('☠  SALT & POWDER', 14, 23);
  ctx.fillStyle = PAL.white;
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`SCORE  ${game.score}`, 250, 23);
  ctx.fillText(`WAVE  ${game.wave} / ${WIN_SINKS}`, 400, 23);
  ctx.fillText(`SUNK  ${game.sunkCount} / ${WIN_SINKS}`, 540, 23);
  // Objective reminder.
  ctx.fillStyle = PAL.gold;
  ctx.font = 'italic 14px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(game.sunkCount >= WIN_SINKS ? 'Victory is yours!' : 'Sink 3 enemy ships to win', PANEL.x - 24, 23);
  ctx.restore();
}

export function drawCrewPanel(ctx, game) {
  const p = game.player;
  const x = PANEL.x, y = PANEL.y, w = PANEL.w;
  ctx.save();
  // Parchment panel.
  ctx.fillStyle = PAL.parchment;
  ctx.fillRect(x, y, w, PANEL.h);
  ctx.strokeStyle = PAL.parchmentDark; ctx.lineWidth = 3;
  ctx.strokeRect(x + 1.5, y + 1.5, w - 3, PANEL.h - 3);
  ctx.strokeStyle = 'rgba(90,70,48,0.5)'; ctx.lineWidth = 1;
  ctx.strokeRect(x + 8, y + 8, w - 16, PANEL.h - 16);
  ctx.fillStyle = PAL.ink;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

  let cy = y + 38;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('⚓  CREW & CARGO', x + 16, cy);
  cy += 10;
  ctx.strokeStyle = PAL.inkSoft; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + 16, cy); ctx.lineTo(x + w - 16, cy); ctx.stroke();
  cy += 30;

  // Ship name + hull.
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('The Salty Wench', x + 16, cy); cy += 8;
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = PAL.inkSoft;
  ctx.fillText('Brig — your ship', x + 16, cy); cy += 22;
  ctx.fillStyle = PAL.ink;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(`HULL  ${Math.ceil(p.hull)} / ${p.maxHull}`, x + 16, cy); cy += 10;
  bar(ctx, x + 16, cy, w - 32, 14, p.hull / p.maxHull, p.hull > 50 ? PAL.ok : p.hull > 25 ? PAL.gold : PAL.danger);
  cy += 34;

  // Crew + morale.
  ctx.fillText(`CREW  ${game.crew} sailors`, x + 16, cy); cy += 10;
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = PAL.inkSoft;
  ctx.fillText('Morale', x + 16, cy); cy += 4;
  bar(ctx, x + 16, cy, w - 32, 12, game.morale / 100, game.morale > 50 ? '#7a9e3f' : PAL.danger);
  cy += 30;
  ctx.fillStyle = PAL.ink;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('CARGO HOLD', x + 16, cy); cy += 24;
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`🪙  Gold ............ ${game.gold}`, x + 16, cy); cy += 26;
  ctx.fillText(`🍾  Rum ............. ${game.rum}`, x + 16, cy); cy += 26;
  ctx.fillText(`💣  Cannonballs ... ${game.balls}`, x + 16, cy); cy += 26;
  ctx.fillStyle = PAL.inkSoft;
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText('Rum lifts morale. Balls win fights.', x + 16, cy); cy += 34;

  // Wind compass (small).
  ctx.fillStyle = PAL.ink;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('WIND', x + 16, cy); cy += 34;
  const wx = x + 44, wy = cy;
  ctx.fillStyle = '#f3e6c0';
  ctx.beginPath(); ctx.arc(wx, wy, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(wx, wy, 30, 0, Math.PI * 2); ctx.stroke();
  // Arrow points where the wind blows TO.
  const wa = game.windAngle;
  ctx.strokeStyle = PAL.danger; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(wx - Math.cos(wa) * 18, wy - Math.sin(wa) * 18);
  ctx.lineTo(wx + Math.cos(wa) * 22, wy + Math.sin(wa) * 22);
  ctx.stroke();
  ctx.fillStyle = PAL.danger;
  ctx.beginPath();
  ctx.arc(wx + Math.cos(wa) * 22, wy + Math.sin(wa) * 22, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PAL.ink;
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`${game.windName}`, x + 88, wy - 4);
  ctx.fillText(`${game.player.speedKnots} knots`, x + 88, wy + 14);
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillStyle = PAL.inkSoft;
  ctx.fillText('Sail with the wind', x + 88, wy + 32);
  cy += 78;

  // Cannon status.
  ctx.fillStyle = PAL.ink;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('CANNONS', x + 16, cy); cy += 10;
  const reloadFrac = 1 - clamp(game.reloadLeft / (CANNON.reloadMs / 1000), 0, 1);
  bar(ctx, x + 16, cy, w - 32, 12, reloadFrac, reloadFrac >= 1 ? PAL.gold : '#8a7a5a');
  cy += 26;
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = PAL.inkSoft;
  ctx.fillText(reloadFrac >= 1 ? 'Ready — fire!' : 'Reloading…', x + 16, cy);
  cy += 34;

  // Controls.
  ctx.fillStyle = PAL.ink;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('HELM', x + 16, cy); cy += 22;
  ctx.font = '12.5px Georgia, serif';
  ctx.fillStyle = PAL.inkSoft;
  for (const [key, desc] of CONTROLS) {
    ctx.fillStyle = PAL.ink;
    ctx.font = 'bold 12.5px Georgia, serif';
    ctx.fillText(key, x + 16, cy);
    ctx.fillStyle = PAL.inkSoft;
    ctx.font = '12.5px Georgia, serif';
    ctx.fillText(desc, x + 108, cy);
    cy += 19;
  }
  ctx.restore();
}

function banner(ctx, title, sub, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,20,28,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = color;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(16,24,32,0.9)'; ctx.lineWidth = 8;
  ctx.strokeText(title, VIEW.w / 2, VIEW.h / 2 - 40);
  ctx.fillText(title, VIEW.w / 2, VIEW.h / 2 - 40);
  ctx.fillStyle = PAL.white;
  ctx.font = '20px Georgia, serif';
  ctx.fillText(sub, VIEW.w / 2, VIEW.h / 2 + 24);
  ctx.restore();
}

export function drawTitle(ctx, game) {
  banner(ctx, 'SALT & POWDER', "Captain's Gambit — a pirate game of wind, rum and cannon fire", PAL.gold);
  ctx.save();
  ctx.fillStyle = PAL.white;
  ctx.font = '18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('— PRESS ENTER TO SET SAIL —', VIEW.w / 2, VIEW.h / 2 + 84);
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = PAL.gold;
  ctx.fillText('Sink 3 enemy ships. Mind the reefs. Mind the wind.', VIEW.w / 2, VIEW.h / 2 + 118);
  ctx.fillStyle = 'rgba(247,243,227,0.75)';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('W/S sails · A/D rudder · mouse aims · click fires · D for a demo sail', VIEW.w / 2, VIEW.h / 2 + 146);
  ctx.restore();
}

export function drawWin(ctx, game) {
  banner(ctx, 'VICTORY!', `Three enemy ships rest on the seabed — ${game.gold} gold in the hold.  Press ENTER to sail again.`, PAL.gold);
}

export function drawLose(ctx, game) {
  banner(ctx, 'SUNK!', `The Salty Wench went down with ${game.gold} gold aboard.  Press ENTER to try again.`, PAL.danger);
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,20,28,0.6)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = PAL.white;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('BECALMED — PAUSED', VIEW.w / 2, VIEW.h / 2);
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Press P to resume', VIEW.w / 2, VIEW.h / 2 + 44);
  ctx.restore();
}
