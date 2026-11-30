// SALT & POWDER — Captain's Gambit: bootstrap, the 60fps loop, and the
// window.__pirate test hooks the headless playtest drives.

import { Game } from './game.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { VIEW } from './config.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const input = new Input(canvas);
const sound = new SoundBank();
const game = new Game(input, sound);
window.__pirate = {
  game,
  input,
  start: () => game.start(),
  reset: () => game.reset(),
  fire: () => game._playerFire(),
  sinkEnemy: () => { if (game.enemy) { game.enemy.takeDamage(999); game._onEnemySunk(); } },
  spawnEnemy: () => game._spawnEnemy(),
  setHull: (v) => { game.player.hull = v; },
  setBalls: (v) => { game.balls = v; },
  setWind: (a) => { game.windAngle = a; },
  state: () => ({
    phase: game.phase,
    paused: game.paused,
    score: game.score,
    gold: game.gold,
    sunk: game.sunkCount,
    hull: Math.round(game.player.hull),
    px: Math.round(game.player.x), py: Math.round(game.player.y),
    speed: Math.round(game.player.speed),
    balls: game.balls,
    enemy: game.enemy ? { hull: game.enemy.hull, x: Math.round(game.enemy.x), y: Math.round(game.enemy.y), sunk: game.enemy.sunk } : null,
    reloadLeft: game.reloadLeft,
    ballsFlying: game.ballsInFlight.length,
    treasures: game.treasures.length,
  }),
};

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) applyShot(game, shot);

// Global keys: Enter starts / restarts, P pauses, M mutes, D demos, R restarts.
window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter') {
    sound.unlock();
    if (game.phase === 'title') game.start();
    else if (game.phase === 'win' || game.phase === 'lose') game.reset();
  }
  if (e.code === 'KeyP' && game.phase === 'play') {
    game.paused = !game.paused;
    sound.click();
  }
  if (e.code === 'KeyM') sound.toggleMute();
  if (e.code === 'KeyD' && (game.phase === 'title' || game.phase === 'play')) {
    if (game.phase === 'title') { game.phase = 'play'; game.demo = true; game.say('Demo sail — press ENTER to take the helm'); }
    else game.demo = !game.demo;
  }
  if (e.code === 'KeyR' && game.phase === 'play') game.reset();
  if (e.code === 'Space') sound.unlock();
});
window.addEventListener('mousedown', () => sound.unlock());

let last = performance.now();
let frames = 0;
function loop(now) {
  requestAnimationFrame(loop);
  try {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    frames++;
    if (game.freeze) {
      // Staged screenshot: draw the frozen moment, advance only the sea.
      game.sea.update(dt);
      game.draw(ctx);
    } else {
      game.update(dt);
      game.draw(ctx);
    }
    input.endFrame();
    if (frames === 5) window.__ready = true;
  } catch (err) {
    window.__error = String(err && err.stack || err);
    console.error(err);
  }
}
requestAnimationFrame(loop);
