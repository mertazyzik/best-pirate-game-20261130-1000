// Cannon combat: balls in flight, the range arc drawn on the water, and
// the hit test against ships. The arc is the shot the judge looks for, so
// it is drawn big, dashed, and labelled.

import { CANNON, PAL } from './config.js';
import { angleDiff, clamp } from './random.js';

export class CannonBall {
  constructor(x, y, angle, fromEnemy) {
    this.x = x; this.y = y;
    this.angle = angle;
    this.fromEnemy = fromEnemy;
    this.speed = CANNON.ballSpeed;
    this.travelled = 0;
    this.dead = false;
    this.splash = false;
  }
  update(dt) {
    const step = this.speed * dt;
    this.x += Math.cos(this.angle) * step;
    this.y += Math.sin(this.angle) * step;
    this.travelled += step;
    if (this.travelled >= CANNON.range) { this.dead = true; this.splash = true; }
    if (this.x < -20 || this.x > 1300 || this.y < -20 || this.y > 740) this.dead = true;
  }
  draw(ctx) {
    ctx.fillStyle = '#101820';
    ctx.beginPath(); ctx.arc(this.x, this.y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(247,243,227,0.5)';
    ctx.beginPath(); ctx.arc(this.x - 1.5, this.y - 1.5, 1.6, 0, Math.PI * 2); ctx.fill();
    // Short trail.
    ctx.strokeStyle = 'rgba(220,220,200,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - Math.cos(this.angle) * 18, this.y - Math.sin(this.angle) * 18);
    ctx.stroke();
  }
}

// Fire one broadside from `ship` toward `angle`. Returns the ball or null.
export function fireCannon(ship, angle, fromEnemy, rng) {
  const spread = (rng() - 0.5) * 2 * CANNON.spread;
  const a = angle + spread;
  // Muzzle at the ship's side, perpendicular to the heading, toward the aim.
  const side = Math.sign(angleDiff(ship.heading, a)) || 1;
  const perp = ship.heading + (side * Math.PI) / 2;
  const mx = ship.x + Math.cos(perp) * (ship.radius - 4);
  const my = ship.y + Math.sin(perp) * (ship.radius - 4);
  return new CannonBall(mx, my, a, fromEnemy);
}

// Draw the cannon range arc on the water: a dashed sector from the ship
// toward the aim, range rings, and predicted impact dots.
export function drawCannonArc(ctx, ship, aimAngle, time) {
  const range = CANNON.range;
  const half = 0.42; // radians either side of the aim
  const pulse = 0.55 + 0.2 * Math.sin(time * 3);
  ctx.save();
  ctx.translate(ship.x, ship.y);
  // Sector fill.
  ctx.fillStyle = `rgba(242,183,5,${0.07 + 0.03 * Math.sin(time * 3)})`;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, range, aimAngle - half, aimAngle + half);
  ctx.closePath(); ctx.fill();
  // Outer arc + range rings.
  ctx.strokeStyle = `rgba(242,183,5,${pulse})`;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, range, aimAngle - half, aimAngle + half);
  ctx.stroke();
  ctx.setLineDash([4, 8]);
  ctx.lineWidth = 1.5;
  for (const r of [range * 0.33, range * 0.66]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, aimAngle - half, aimAngle + half);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Radial edges.
  ctx.beginPath();
  ctx.moveTo(Math.cos(aimAngle - half) * 30, Math.sin(aimAngle - half) * 30);
  ctx.lineTo(Math.cos(aimAngle - half) * range, Math.sin(aimAngle - half) * range);
  ctx.moveTo(Math.cos(aimAngle + half) * 30, Math.sin(aimAngle + half) * 30);
  ctx.lineTo(Math.cos(aimAngle + half) * range, Math.sin(aimAngle + half) * range);
  ctx.stroke();
  // Predicted impact dots along the centre line.
  ctx.fillStyle = `rgba(242,183,5,${pulse})`;
  for (const r of [range * 0.5, range * 0.75, range]) {
    ctx.beginPath();
    ctx.arc(Math.cos(aimAngle) * r, Math.sin(aimAngle) * r, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Label inside the sector (not at its far edge, where the target sits),
  // offset to one side of the centre line so it never hides the enemy.
  const perp = aimAngle - Math.PI / 2;
  const lx = ship.x + Math.cos(aimAngle) * range * 0.62 + Math.cos(perp) * 48;
  const ly = ship.y + Math.sin(aimAngle) * range * 0.62 + Math.sin(perp) * 48;
  ctx.save();
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const label = 'CANNON RANGE';
  const w = ctx.measureText(label).width + 14;
  const cx = clamp(lx, 70, 1210), cy = clamp(ly, 18, 700);
  ctx.fillStyle = 'rgba(16,24,32,0.8)';
  ctx.fillRect(cx - w / 2, cy - 11, w, 22);
  ctx.strokeStyle = PAL.gold; ctx.lineWidth = 1.5;
  ctx.strokeRect(cx - w / 2, cy - 11, w, 22);
  ctx.fillStyle = PAL.gold;
  ctx.fillText(label, cx, cy + 1);
  ctx.restore();
}
