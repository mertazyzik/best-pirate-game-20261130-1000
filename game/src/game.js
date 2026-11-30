// SALT & POWDER — Captain's Gambit: the game itself. Phases, wind, the
// enemy raider's AI, treasure, scoring and the win/lose rules. Rendering is
// split across sea.js, ship.js, combat.js, particles.js and hud.js.

import { CANNON, ENEMY, ISLANDS, PAL, PLAYER, REEFS, VIEW, WIN_SINKS } from './config.js';
import { angleDiff, clamp, dist, mulberry32, pick } from './random.js';
import { Sea } from './sea.js';
import { Ship } from './ship.js';
import { CannonBall, drawCannonArc, fireCannon } from './combat.js';
import { Particles } from './particles.js';
import { drawCrewPanel, drawLose, drawPaused, drawTitle, drawTopBar, drawWin } from './hud.js';

const WIND_NAMES = ['E', 'NE', 'N', 'NW', 'W', 'SW', 'S', 'SE'];
const ENEMY_NAMES = ['The Black Gull', 'The Widow\'s Revenge', 'The Red Tide', 'The Howling Jack'];

export class Game {
  constructor(input, sound) {
    this.input = input;
    this.sound = sound;
    this.rng = mulberry32(20261130);
    this.sea = new Sea();
    this.particles = new Particles();
    this.time = 0;
    this.phase = 'title';      // title | play | win | lose
    this.paused = false;
    this.demo = false;
    this.titleIdle = 0;
    this.score = 0;
    this.gold = 0;
    this.rum = PLAYER.rum;
    this.crew = PLAYER.crew;
    this.morale = PLAYER.morale;
    this.balls = CANNON.ballsStart;
    this.sunkCount = 0;
    this.wave = 1;
    this.windAngle = Math.PI * 0.15;   // wind blows TO the east-south-east
    this.windDrift = 0.02;
    this.reloadLeft = 0;
    this.enemyReloadLeft = 0;
    this.enemy = null;
    this.enemySpawnIn = 2.5;
    this.ballsInFlight = [];
    this.treasures = [];
    this.messages = [];
    this.player = new Ship({
      x: 320, y: 400, heading: -0.3, hull: PLAYER.hull,
      radius: PLAYER.radius, name: 'The Salty Wench',
    });
    this.player.onReefHit = (dmg) => {
      this.morale = Math.max(20, this.morale - 4);
      this.say(`Reef! Hull -${dmg}`);
      this.sound.hit();
    };
    this._spawnTreasures();
    this.aimAngle = 0;
  }

  get windName() {
    const idx = Math.round(((this.windAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI / 4)) % 8;
    return `${WIND_NAMES[idx]} wind`;
  }

  say(text) {
    this.messages.push({ text, life: 3 });
    if (this.messages.length > 3) this.messages.shift();
  }

  start() {
    this.phase = 'play';
    this.demo = false;
    this.titleIdle = 0;
    this.sound.unlock();
    this.sound.bell();
    this.say('Enemy sail on the horizon — to your guns!');
  }

  reset() {
    const fresh = new Game(this.input, this.sound);
    Object.assign(this, fresh);
    this.start();
  }

  _spawnTreasures() {
    const spots = [
      { x: 470, y: 120, kind: 'gold' }, { x: 940, y: 330, kind: 'gold' },
      { x: 180, y: 420, kind: 'rum' }, { x: 700, y: 220, kind: 'balls' },
    ];
    this.treasures = spots.map((s) => ({ ...s, bob: this.rng() * 6 }));
  }

  _spawnEnemy() {
    const name = ENEMY_NAMES[(this.wave - 1) % ENEMY_NAMES.length];
    // Enter from the horizon on the right, black sails up.
    const y = 140 + this.rng() * 360;
    this.enemy = new Ship({
      x: 1180, y, heading: Math.PI, hull: ENEMY.hull,
      radius: ENEMY.radius, enemy: true, name,
    });
    this.enemyReloadLeft = 2;
    this.say(`${name} bears down on you!`);
  }

  // --- update -------------------------------------------------------------
  update(dt) {
    this.time += dt;
    this.sea.update(dt);
    this.particles.update(dt);
    for (const m of this.messages) m.life -= dt;
    this.messages = this.messages.filter((m) => m.life > 0);

    if (this.phase === 'title') {
      this.titleIdle += dt;
      if (this.titleIdle > 12 && !this.demo) { this.demo = true; this.phase = 'play'; this.say('Demo sail — press ENTER to take the helm'); }
      if (this.demo) this._updatePlay(dt, true);
      else this._idleTitleSail(dt);
      return;
    }
    if (this.phase !== 'play') {
      // Win/lose: keep the sea alive behind the banner.
      if (this.enemy && this.enemy.sunk) this.enemy.sinkT += dt;
      if (this.player.sunk) this.player.sinkT += dt;
      return;
    }
    if (this.paused) return;
    this._updatePlay(dt, this.demo);
  }

  _idleTitleSail(dt) {
    // A slow, pretty drift across the chart behind the title.
    this.player.update(dt, 0.12, 0, this.windAngle);
    this.player.speed = Math.max(this.player.speed, 40);
  }

  _updatePlay(dt, demo) {
    // Wind slowly veers, so no two minutes sail alike.
    this.windAngle += this.windDrift * dt * (this.rng() - 0.5) * 2;
    this.reloadLeft = Math.max(0, this.reloadLeft - dt);
    this.enemyReloadLeft = Math.max(0, this.enemyReloadLeft - dt);

    // --- player helm ---
    let turn = 0;
    let sailDelta = 0;
    if (demo) {
      const steer = this._demoHelm();
      turn = steer.turn; sailDelta = steer.sail;
    } else {
      if (this.input.isDown('KeyA') || this.input.isDown('ArrowLeft')) turn -= 1;
      if (this.input.isDown('KeyD') || this.input.isDown('ArrowRight')) turn += 1;
      if (this.input.wasPressed('KeyW') || this.input.wasPressed('ArrowUp')) sailDelta = 1;
      if (this.input.wasPressed('KeyS') || this.input.wasPressed('ArrowDown')) sailDelta = -1;
    }
    this.player.update(dt, turn, sailDelta, this.windAngle);
    if (this.player.speed > 20) {
      this.player.wakeT -= dt;
      if (this.player.wakeT <= 0) {
        this.player.wakeT = 0.12;
        this.particles.foam(
          this.player.x - Math.cos(this.player.heading) * 34,
          this.player.y - Math.sin(this.player.heading) * 34,
        );
      }
    }

    // --- aim + fire ---
    const aim = this.input.aim();
    const wantAngle = demo && this.enemy
      ? Math.atan2(this.enemy.y - this.player.y, this.enemy.x - this.player.x)
      : Math.atan2(aim.y - this.player.y, aim.x - this.player.x);
    this.aimAngle = wantAngle;
    const trigger = demo
      ? (this.enemy && dist(this.player.x, this.player.y, this.enemy.x, this.enemy.y) < CANNON.range * 0.9 && this.reloadLeft <= 0)
      : (this.input.aimClicked() || this.input.wasPressed('Space'));
    if (trigger && this.phase === 'play') this._playerFire();

    // --- enemy ---
    if (!this.enemy && this.enemySpawnIn > 0) {
      this.enemySpawnIn -= dt;
      if (this.enemySpawnIn <= 0) this._spawnEnemy();
    }
    if (this.enemy) this._updateEnemy(dt);

    // --- balls in flight ---
    for (const b of this.ballsInFlight) b.update(dt);
    this._resolveBallHits();
    this.ballsInFlight = this.ballsInFlight.filter((b) => {
      if (b.dead) {
        if (b.splash) { this.particles.splash(b.x, b.y, true); this.sound.splash(); }
        return false;
      }
      return true;
    });

    // --- treasures ---
    for (const t of this.treasures) {
      if (dist(this.player.x, this.player.y, t.x, t.y) < this.player.radius + 26) {
        this._collectTreasure(t);
      }
    }
    if (this.treasures.length === 0) this._spawnTreasures();

    // --- sinking / win / lose ---
    if (this.enemy && this.enemy.sunk) {
      this.enemy.sinkT += dt;
      if (this.enemy.sinkT > 2.2) {
        this.enemy = null;
        if (this.sunkCount >= WIN_SINKS) {
          this.phase = 'win';
          this.sound.win();
        } else {
          this.wave++;
          this.enemySpawnIn = 3;
        }
      }
    }
    if (this.player.hull <= 0 && !this.player.sunk) {
      this.player.sunk = true;
      this.player.sinkT = 0.0001;
      this.sound.sink();
      this.say('The Salty Wench is going down…');
    }
    if (this.player.sunk) {
      this.player.sinkT += dt;
      if (this.player.sinkT > 1.8 && this.phase === 'play') {
        this.phase = 'lose';
        this.sound.lose();
      }
    }
  }

  _playerFire() {
    if (this.reloadLeft > 0) return;
    if (this.balls <= 0) { this.say('Out of cannonballs — find a chest!'); return; }
    this.balls--;
    const reload = (CANNON.reloadMs / 1000) * (1.15 - this.morale / 400);
    this.reloadLeft = reload;
    const ball = fireCannon(this.player, this.aimAngle, false, this.rng);
    this.ballsInFlight.push(ball);
    this.particles.smoke(ball.x, ball.y, 5);
    this.sound.fire();
  }

  _updateEnemy(dt) {
    const e = this.enemy;
    if (e.sunk) return;
    const d = dist(e.x, e.y, this.player.x, this.player.y);
    const toPlayer = Math.atan2(this.player.y - e.y, this.player.x - e.x);
    // Steer toward the player, then hold a firing distance and circle.
    let turn = 0;
    const want = d > ENEMY.keepRange
      ? toPlayer
      : toPlayer + Math.PI / 2.2; // broadside circle
    const diff = angleDiff(e.heading, want);
    turn = clamp(diff * 1.6, -1, 1);
    const sail = e.sailStep < 2 ? 1 : 0;
    e.update(dt, turn, sail, this.windAngle);
    // Fire when the player is in range and roughly ahead of the broadside.
    if (d < CANNON.range * 0.95 && this.enemyReloadLeft <= 0 && !this.player.sunk) {
      this.enemyReloadLeft = CANNON.enemyReloadMs / 1000;
      const aim = toPlayer + (this.rng() - 0.5) * 0.16;
      const ball = fireCannon(e, aim, true, this.rng);
      this.ballsInFlight.push(ball);
      this.particles.smoke(ball.x, ball.y, 4);
      this.sound.enemyFire();
    }
  }

  _resolveBallHits() {
    for (const b of this.ballsInFlight) {
      if (b.dead) continue;
      if (!b.fromEnemy && this.enemy && !this.enemy.sunk) {
        if (dist(b.x, b.y, this.enemy.x, this.enemy.y) < this.enemy.radius + 6) {
          b.dead = true;
          this.enemy.takeDamage(CANNON.damage);
          this.score += 10;
          this.particles.damageNumber(this.enemy.x, this.enemy.y - 30, `-${CANNON.damage}`);
          this.particles.explosion(b.x, b.y);
          this.sound.hit();
          if (this.enemy.sunk) this._onEnemySunk();
        }
      }
      if (b.fromEnemy && !this.player.sunk) {
        if (dist(b.x, b.y, this.player.x, this.player.y) < this.player.radius + 6) {
          b.dead = true;
          this.player.takeDamage(CANNON.enemyDamage);
          this.morale = Math.max(20, this.morale - 5);
          this.particles.damageNumber(this.player.x, this.player.y - 30, `-${CANNON.enemyDamage}`, '#ff8a7a');
          this.particles.explosion(b.x, b.y);
          this.sound.hit();
        }
      }
    }
  }

  _onEnemySunk() {
    const prize = 60;
    this.sunkCount++;
    this.score += 150;
    this.gold += prize;
    this.morale = Math.min(100, this.morale + 12);
    this.particles.explosion(this.enemy.x, this.enemy.y);
    this.sound.sink();
    this.say(`${this.enemy.name} sunk! +150 score, +${prize} gold`);
  }

  _collectTreasure(t) {
    this.treasures = this.treasures.filter((x) => x !== t);
    if (t.kind === 'gold') {
      const g = 20 + Math.floor(this.rng() * 21);
      this.gold += g; this.score += 25;
      this.say(`Treasure aboard! +${g} gold`);
    } else if (t.kind === 'rum') {
      this.rum++; this.morale = Math.min(100, this.morale + 10); this.score += 15;
      this.say('Rum aboard! Morale up');
    } else {
      this.balls = Math.min(CANNON.maxBalls, this.balls + 8); this.score += 15;
      this.say('Powder kegs aboard! +8 cannonballs');
    }
    this.sound.coin();
  }

  // Demo AI: sail at the nearest prize (enemy, then chest), keep the wind.
  _demoHelm() {
    const target = this.enemy && !this.enemy.sunk
      ? this.enemy
      : this.treasures[0] || { x: 640, y: 360 };
    const want = Math.atan2(target.y - this.player.y, target.x - this.player.x);
    const diff = angleDiff(this.player.heading, want);
    const d = dist(this.player.x, this.player.y, target.x, target.y);
    return {
      turn: clamp(diff * 1.8, -1, 1),
      sail: this.player.sailStep < 3 && Math.abs(diff) < 1.2 && d > 120 ? 1 : 0,
    };
  }

  // --- draw ---------------------------------------------------------------
  draw(ctx) {
    this.sea.draw(ctx);
    // Treasure chests bob on the swell.
    for (const t of this.treasures) {
      const bob = Math.sin(this.time * 1.8 + t.bob) * 3;
      ctx.save();
      ctx.translate(t.x, t.y + bob);
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(-13, -9, 26, 18);
      ctx.strokeStyle = PAL.gold; ctx.lineWidth = 2;
      ctx.strokeRect(-13, -9, 26, 18);
      ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.stroke();
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
    }
    // Cannon arc: always visible while playing, aimed at the mouse (or the
    // enemy in demo mode) — it is the shot the bounty asks the screenshots
    // to show.
    if (this.phase === 'play' && !this.paused) {
      drawCannonArc(ctx, this.player, this.aimAngle, this.time);
    }
    for (const b of this.ballsInFlight) b.draw(ctx);
    if (this.enemy) this.enemy.draw(ctx, this.time);
    this.player.draw(ctx, this.time);
    this.particles.draw(ctx);
    drawTopBar(ctx, this);
    drawCrewPanel(ctx, this);
    // Messages under the top bar.
    ctx.save();
    ctx.textAlign = 'center';
    this.messages.forEach((m, i) => {
      ctx.globalAlpha = clamp(m.life, 0, 1);
      ctx.font = 'bold 17px Georgia, serif';
      ctx.fillStyle = '#0b2030';
      ctx.fillRect(340, 60 + i * 30 - 15, 620, 26);
      ctx.strokeStyle = PAL.gold; ctx.lineWidth = 1;
      ctx.strokeRect(340, 60 + i * 30 - 15, 620, 26);
      ctx.fillStyle = PAL.gold;
      ctx.fillText(m.text, 650, 60 + i * 30 + 4);
    });
    ctx.restore();
    if (this.phase === 'title') drawTitle(ctx, this);
    if (this.phase === 'win') drawWin(ctx, this);
    if (this.phase === 'lose') drawLose(ctx, this);
    if (this.paused) drawPaused(ctx);
  }
}
