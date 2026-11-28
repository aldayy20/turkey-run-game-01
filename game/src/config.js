// GOBBLE DASH — every tuning number, colour and stage in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales
// it to the window, so no rule below depends on the screen size.
// Distances are metres; the world draws 32 pixels per metre.

export const FIELD = { width: 1280, height: 720, groundY: 620, pxPerMetre: 32 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** The whole escape, in metres, and where each stage begins. */
export const ESCAPE_DISTANCE = 1800;
export const STAGES = [
  { name: 'Farmyard', start: 0, sky: '#f7b267', skyTop: '#ffd9a0', ground: '#8a5a2b', grass: '#c98f2e' },
  { name: 'Cornfield', start: 600, sky: '#e8873a', skyTop: '#f2a65a', ground: '#7a4a22', grass: '#d9a441' },
  { name: 'Kitchen', start: 1200, sky: '#5a3a5e', skyTop: '#8a5a7a', ground: '#4a2e35', grass: '#b08968' },
];

export const TURKEY = {
  cruiseSpeed: 8.0,
  walkSpeed: 4.5,
  jumpVelocity: 950,
  gravity: 2300,
  dashSpeed: 13.5,
  dashTime: 0.9,
  dashCooldown: 3.0,
  invulnerable: 2.0,
  width: 1.1,
  height: 1.0,
};

export const FARMER = {
  strollSpeed: 7.6,
  chargeSpeed: 9.2,
  chargeTime: 2.4,
  searchTime: 2.2,
  grabRange: 0.6,
  spotRange: 34,
  suspicionPerSecond: 0.22,
  suspicionFall: 0.8,
  graceDistance: 25,
};

export const LIVES = 3;

export const KNIFE = {
  speed: 12.5,
  lowHeight: 0.45,
  highHeight: 1.5,
  firstAt: 40,
  interval: 4.0,
  intervalPerStage: 0.55,
  minInterval: 1.8,
  warnTime: 0.55,
};

export const PUMPKIN = {
  speed: 6.5,
  firstAt: 90,
  interval: 4.2,
  intervalPerStage: 0.7,
  minInterval: 2.2,
};

export const OVEN = { width: 3.2, firstAt: 1230 };
export const PENDULUM = { firstAt: 1350, gap: 90 };

export const CORN = { points: 10, goldenPoints: 50, goldenChance: 0.12 };

/** Metres of run between obstacle groups; tighter as stages advance. */
export const OBSTACLE = { gap: 26, gapPerStage: 4, minGap: 18 };

export const PALETTE = {
  backdrop: '#1d1420',
  panel: 'rgba(20, 12, 8, 0.78)',
  panelEdge: '#f2c94c',
  text: '#fff3d6',
  muted: '#d8b98a',
  danger: '#ff5a4e',
  good: '#7ddc6a',
  turkeyBody: '#8a5230',
  turkeyWing: '#6b3d22',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c96a2e'],
  head: '#e8e2d4',
  wattle: '#e5534b',
  beak: '#f2a541',
  farmerShirt: '#c94f3d',
  farmerOveralls: '#3d5a80',
  farmerHat: '#e8c96a',
  farmerSkin: '#e8b98a',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#5a3a22',
  pumpkin: '#e8722a',
  corn: '#f2c94c',
  cornHusk: '#7da65a',
  hay: '#e8c95a',
  oven: '#3a3a3a',
  ovenFire: '#ff7a2a',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
