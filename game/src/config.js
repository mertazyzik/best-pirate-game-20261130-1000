// SALT & POWDER — Captain's Gambit: shared constants for the pirate game.
// One job: every number the rest of the game agrees on, in one place.

export const VIEW = { w: 1280, h: 720 };

// Playable sea rectangle (the crew/cargo panel overlays the right edge).
export const SEA = { x: 0, y: 0, w: 1280, h: 720 };
export const PANEL = { x: 1006, y: 10, w: 264, h: 700 };

// Sailing.
export const SAIL = {
  maxSpeed: 150,          // px/s at full sail, downwind
  upwindFactor: 0.38,     // speed multiplier sailing straight into the wind
  downwindFactor: 1.0,
  accel: 60,              // px/s^2 while hoisting
  drag: 0.55,             // 1/s speed decay when sails lowered
  turnRate: 1.55,         // rad/s at full speed
  sailSteps: 4,           // 0 = bare poles .. 3 = full sail
};

// Combat.
export const CANNON = {
  range: 360,             // px: how far a ball flies before it splashes
  ballSpeed: 520,         // px/s
  damage: 12,             // per player ball
  enemyDamage: 7,         // per enemy ball
  reloadMs: 900,          // player reload (morale can shorten it)
  enemyReloadMs: 2400,
  spread: 0.05,           // radians of scatter
  ballsStart: 24,         // cannonballs in the hold at the start
  maxBalls: 40,
};

// Ships.
export const PLAYER = {
  hull: 100, crew: 12, morale: 80, gold: 0, rum: 3,
  radius: 26, enemySinkScore: 150,
};
export const ENEMY = {
  hull: 36, radius: 26, approachRange: 330, keepRange: 300,
};
export const WIN_SINKS = 3;      // sink this many enemy ships to win the game

// World dressing: islands and reefs are fixed so every run plays the same sea.
export const ISLANDS = [
  { x: 190, y: 150, r: 74, name: 'Turtle Cay' },
  { x: 620, y: 560, r: 88, name: 'Rum Barrel Isle' },
  { x: 880, y: 130, r: 60, name: "Widow's Rock" },
];
export const REEFS = [
  { x: 400, y: 300, r: 46 },
  { x: 760, y: 420, r: 52 },
  { x: 1050, y: 540, r: 40 },
  { x: 300, y: 540, r: 38 },
];

// Chart dressing.
export const CHART = {
  gridStep: 160,          // lat/long grid spacing in px
  route: [                // dashed trade route across the charted sea
    { x: 60, y: 640 }, { x: 300, y: 520 }, { x: 520, y: 620 },
    { x: 760, y: 470 }, { x: 980, y: 560 }, { x: 1220, y: 430 },
  ],
};

// Palette: deep charted-sea teal, parchment panel, warm sail canvas.
export const PAL = {
  seaDeep: '#0b3d4f', seaMid: '#0e5568', seaLight: '#12708a',
  foam: '#cfeef2', chartLine: 'rgba(210,235,225,0.16)',
  chartInk: 'rgba(235,225,190,0.85)', parchment: '#e8d9a8',
  parchmentDark: '#c9b078', ink: '#2b1d0e', inkSoft: '#5a4630',
  gold: '#f2b705', rum: '#a34d1d', hull: '#7a4a21', sail: '#f3e6c0',
  sailShade: '#d9c48f', enemySail: '#23202b', enemyTrim: '#b3202c',
  playerTrim: '#1f6f8b', danger: '#d33a2c', ok: '#3fae6a',
  white: '#f7f3e3', black: '#101820',
};

export const CONTROLS = [
  ['W / S', 'Hoist / lower sail'],
  ['A / D', 'Rudder port / starboard'],
  ['Mouse', 'Aim the cannons'],
  ['Click / Space', 'Fire broadside'],
  ['P', 'Pause'], ['M', 'Mute'], ['Enter', 'Start / again'],
];
