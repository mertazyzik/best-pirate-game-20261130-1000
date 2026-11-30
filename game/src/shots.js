// Deterministic screenshot staging: ?shot=title|sail|battle|victory poses
// the game with fixed positions so every screenshot is a real render of
// the game's own code, reproducible shot after shot.

import { CANNON } from './config.js';

// Staging poses are applied once, right after the game is created.
export function applyShot(game, shot) {
  const g = game;
  if (shot === 'title') {
    g.phase = 'title';
    g.time = 2;
    g.player.x = 480; g.player.y = 430; g.player.heading = -0.5;
    g.player.speed = 70; g.player.sailStep = 3;
    g.enemy = null;
    return;
  }
  if (shot === 'sail') {
    g.phase = 'play';
    g.player.x = 380; g.player.y = 380; g.player.heading = -0.15;
    g.player.speed = 120; g.player.sailStep = 3;
    g.aimAngle = 0.25;
    g.gold = 85; g.score = 210; g.balls = 30;
    g.enemy = null;
    g.enemySpawnIn = 99;
    g.messages = [{ text: 'Fair wind! Full sail, Captain.', life: 3 }];
    return;
  }
  if (shot === 'battle') {
    g.phase = 'play';
    g.player.x = 420; g.player.y = 400; g.player.heading = 0.1;
    g.player.speed = 110; g.player.sailStep = 3;
    g.gold = 120; g.score = 340; g.balls = 26; g.sunkCount = 1;
    g.wave = 2;
    // Enemy on the horizon, closing in, black sails and skull flag.
    g._spawnEnemy();
    g.enemy.x = 780; g.enemy.y = 330; g.enemy.heading = Math.PI - 0.35;
    g.enemy.hull = 24;
    g.enemyReloadLeft = 99;
    // Aim the cannon arc straight at the enemy; one ball already in flight.
    g.aimAngle = Math.atan2(g.enemy.y - g.player.y, g.enemy.x - g.player.x);
    g.ballsInFlight = [{
      x: 560, y: 385, angle: g.aimAngle, fromEnemy: false,
      speed: CANNON.ballSpeed, travelled: 140, dead: false, splash: false,
      update(dt) {
        const step = this.speed * dt;
        this.x += Math.cos(this.angle) * step;
        this.y += Math.sin(this.angle) * step;
        this.travelled += step;
      },
      draw(ctx) {
        ctx.fillStyle = '#101820';
        ctx.beginPath(); ctx.arc(this.x, this.y, 5, 0, Math.PI * 2); ctx.fill();
      },
    }];
    g.particles.damageNumber(780, 290, '-12');
    g.particles.smoke(560, 385, 4);
    g.messages = [{ text: 'Fire! The Black Gull is in range!', life: 3 }];
    // Freeze the staged moment: hold the game still for the screenshot.
    g.freeze = true;
    return;
  }
  if (shot === 'victory') {
    g.phase = 'win';
    g.player.x = 420; g.player.y = 420; g.player.heading = -0.4;
    g.player.speed = 60; g.player.sailStep = 2;
    g.gold = 245; g.score = 640; g.sunkCount = 3;
    g.enemy = null;
    g.messages = [];
    return;
  }
}

export const SHOTS = [
  { name: '1-cover.jpg', query: '?shot=battle', note: 'cover: broadside battle, cannon arc on the enemy, crew panel' },
  { name: '2-title.jpg', query: '?shot=title', note: 'title screen over the charted sea' },
  { name: '3-sail.jpg', query: '?shot=sail', note: 'full sail on the charted sea with the trade route' },
  { name: '4-victory.jpg', query: '?shot=victory', note: 'victory banner, three ships sunk' },
];
