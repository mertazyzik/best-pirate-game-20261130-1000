// Ships: the player's brig and the enemy raider. One Ship class, two looks:
// canvas sails + blue trim for the player, black sails, red trim and a skull
// flag for the enemy. Handles sailing physics and reef/island collisions.

import { ISLANDS, PAL, REEFS, SAIL, SEA } from './config.js';
import { angleDiff, clamp } from './random.js';

export class Ship {
  constructor(opts) {
    this.x = opts.x; this.y = opts.y;
    this.heading = opts.heading ?? 0;   // radians; 0 = east, -PI/2 = north
    this.speed = 0;
    this.sailStep = opts.sailStep ?? 2; // 0..3
    this.hull = opts.hull;
    this.maxHull = opts.hull;
    this.radius = opts.radius ?? 26;
    this.enemy = !!opts.enemy;
    this.name = opts.name || 'Ship';
    this.sinkT = 0;                     // >0 while sinking
    this.sunk = false;
    this.flash = 0;                     // hit flash timer
    this.wakeT = 0;
    this.reefCooldown = 0;
  }

  // Steering: turn input -1..1, sailDelta -1/0/1, wind angle + dt.
  update(dt, turn, sailDelta, windAngle) {
    if (this.sunk) return;
    if (sailDelta !== 0) {
      this.sailStep = clamp(this.sailStep + sailDelta, 0, SAIL.sailSteps);
    }
    // Wind: sailing downwind is fast, straight upwind is slow.
    const windFactor = SAIL.upwindFactor +
      (SAIL.downwindFactor - SAIL.upwindFactor) *
      (0.5 + 0.5 * Math.cos(this.heading - windAngle));
    const target = SAIL.maxSpeed * (this.sailStep / SAIL.sailSteps) * windFactor;
    if (this.speed < target) this.speed = Math.min(target, this.speed + SAIL.accel * dt);
    else this.speed = Math.max(target, this.speed - SAIL.accel * SAIL.drag * dt * 2);
    // The rudder only bites while the ship moves.
    const steer = turn * SAIL.turnRate * clamp(this.speed / 60, 0, 1);
    this.heading += steer * dt;
    this.x += Math.cos(this.heading) * this.speed * dt;
    this.y += Math.sin(this.heading) * this.speed * dt;
    // Stay on the chart (soft bounce off the edges).
    if (this.x < 30) { this.x = 30; this.heading = Math.PI - this.heading; }
    if (this.x > SEA.w - 30) { this.x = SEA.w - 30; this.heading = Math.PI - this.heading; }
    if (this.y < 30) { this.y = 30; this.heading = -this.heading; }
    if (this.y > SEA.h - 30) { this.y = SEA.h - 30; this.heading = -this.heading; }
    this.reefCooldown = Math.max(0, this.reefCooldown - dt);
    this.flash = Math.max(0, this.flash - dt);
    this._collide();
  }

  _collide() {
    for (const isl of ISLANDS) {
      const d = Math.hypot(this.x - isl.x, this.y - isl.y);
      if (d < isl.r + this.radius * 0.7) {
        const push = (isl.r + this.radius * 0.7 - d) || 1;
        const a = Math.atan2(this.y - isl.y, this.x - isl.x);
        this.x += Math.cos(a) * push; this.y += Math.sin(a) * push;
        this.speed *= 0.4;
        this._reefHit(4);
      }
    }
    for (const reef of REEFS) {
      const d = Math.hypot(this.x - reef.x, this.y - reef.y);
      if (d < reef.r + this.radius * 0.5) {
        this._reefHit(6);
        // Shove the ship out so it does not grind on the reef.
        const a = Math.atan2(this.y - reef.y, this.x - reef.x);
        this.x += Math.cos(a) * 2; this.y += Math.sin(a) * 2;
        this.speed *= 0.85;
      }
    }
  }

  _reefHit(dmg) {
    if (this.reefCooldown > 0) return;
    this.reefCooldown = 1.2;
    this.hull = Math.max(0, this.hull - dmg);
    this.flash = 0.25;
    if (typeof this.onReefHit === 'function') this.onReefHit(dmg);
  }

  takeDamage(dmg) {
    if (this.sunk) return;
    this.hull = Math.max(0, this.hull - dmg);
    this.flash = 0.3;
    if (this.hull <= 0) { this.sunk = true; this.sinkT = 0.0001; }
  }

  get speedKnots() { return Math.round(this.speed / 12); }

  draw(ctx, time) {
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.sunk) {
      // Sinking: heel over and slide under the swell.
      const k = Math.min(1, this.sinkT / 2.2);
      ctx.globalAlpha = Math.max(0, 1 - k);
      ctx.rotate(0.5 * k);
      ctx.scale(1, 1 - 0.45 * k);
      ctx.translate(0, 26 * k);
    } else {
      // Gentle heel with the swell.
      ctx.rotate(Math.sin(time * 0.9 + this.x * 0.01) * 0.02);
    }
    ctx.rotate(this.heading);
    this._drawWake(ctx);
    this._drawHull(ctx);
    this._drawSails(ctx, time);
    this._drawFlag(ctx, time);
    ctx.restore();
    if (this.enemy) this._drawEnemyLabel(ctx);
  }

  _drawWake(ctx) {
    // Foam trail behind the stern, stronger at speed.
    const strength = clamp(this.speed / SAIL.maxSpeed, 0, 1);
    if (strength < 0.05) return;
    ctx.strokeStyle = `rgba(207,238,242,${0.35 * strength})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-this.radius - 4, -8);
    ctx.lineTo(-this.radius - 16 - strength * 22, -16);
    ctx.moveTo(-this.radius - 4, 8);
    ctx.lineTo(-this.radius - 16 - strength * 22, 16);
    ctx.stroke();
  }

  _drawHull(ctx) {
    const trim = this.enemy ? PAL.enemyTrim : PAL.playerTrim;
    // Hull: long tapered shape, bow to the right.
    ctx.fillStyle = this.flash > 0 ? '#e8e0c8' : PAL.hull;
    ctx.beginPath();
    ctx.moveTo(34, 0);
    ctx.quadraticCurveTo(20, -15, -18, -13);
    ctx.quadraticCurveTo(-32, -10, -32, 0);
    ctx.quadraticCurveTo(-32, 10, -18, 13);
    ctx.quadraticCurveTo(20, 15, 34, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 2; ctx.stroke();
    // Deck planks + trim stripe.
    ctx.strokeStyle = trim; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(28, -7); ctx.lineTo(-26, -7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(28, 7); ctx.lineTo(-26, 7); ctx.stroke();
    // Stern castle + bow sprite.
    ctx.fillStyle = '#5d3416';
    ctx.fillRect(-34, -10, 10, 20);
    ctx.fillStyle = PAL.gold;
    ctx.beginPath(); ctx.arc(36, 0, 3, 0, Math.PI * 2); ctx.fill();
  }

  _drawSails(ctx, time) {
    const billow = Math.sin(time * 1.6 + this.x * 0.02) * 2;
    const sail = this.enemy ? PAL.enemySail : PAL.sail;
    const shade = this.enemy ? '#17141f' : PAL.sailShade;
    // Two masts: fore sail (big) and aft sail (small).
    for (const [mx, w, h] of [[8, 26, 44], [-16, 20, 34]]) {
      ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(mx, -h / 2 - 6); ctx.lineTo(mx, h / 2 + 6); ctx.stroke();
      ctx.fillStyle = sail;
      ctx.beginPath();
      ctx.moveTo(mx - w / 2, -h / 2);
      ctx.quadraticCurveTo(mx + billow, -h / 2 - 8, mx + w / 2, -h / 2);
      ctx.lineTo(mx + w / 2, h / 2);
      ctx.quadraticCurveTo(mx + billow, h / 2 + 8, mx - w / 2, h / 2);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = shade; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(mx, -h / 2); ctx.lineTo(mx, h / 2); ctx.stroke();
    }
    if (this.enemy) {
      // Skull on the black main sail.
      ctx.fillStyle = '#e8e0c8';
      ctx.beginPath(); ctx.arc(8, 0, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(5, 3, 6, 4);
      ctx.fillStyle = PAL.enemySail;
      ctx.fillRect(6, -1, 2, 2); ctx.fillRect(10, -1, 2, 2);
    }
  }

  _drawFlag(ctx, time) {
    const wave = Math.sin(time * 5 + this.y * 0.05) * 2;
    const aftX = -30;
    ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(aftX, -16); ctx.lineTo(aftX, -30); ctx.stroke();
    ctx.fillStyle = this.enemy ? '#0d0d12' : PAL.danger;
    ctx.beginPath();
    ctx.moveTo(aftX, -30);
    ctx.lineTo(aftX + 16, -27 + wave);
    ctx.lineTo(aftX, -23);
    ctx.closePath(); ctx.fill();
    if (this.enemy) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(aftX + 4, -29, 2, 2); ctx.fillRect(aftX + 8, -29, 2, 2);
    }
  }

  _drawEnemyLabel(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y - 62);
    ctx.fillStyle = 'rgba(16,24,32,0.75)';
    ctx.fillRect(-52, -13, 104, 22);
    ctx.strokeStyle = PAL.enemyTrim; ctx.lineWidth = 1.5;
    ctx.strokeRect(-52, -13, 104, 22);
    ctx.fillStyle = '#f7f3e3';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`☠ ${this.name} ☠`, 0, -1);
    // Enemy hull bar.
    ctx.fillStyle = '#3a2020';
    ctx.fillRect(-46, 12, 92, 5);
    ctx.fillStyle = PAL.danger;
    ctx.fillRect(-46, 12, 92 * Math.max(0, this.hull / this.maxHull), 5);
    ctx.restore();
  }
}
