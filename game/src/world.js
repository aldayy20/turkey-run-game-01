// The escape itself: the farm, the cornfield and the kitchen the
// turkey runs through, and everything in them that can help her or
// catch her. The layout is built once from the seed, so the same seed
// always runs the same farm; the step function then moves it all one
// fixed step at a time and reports what happened as event flags.

import {
  CORN, ESCAPE_DISTANCE, FIELD, FARMER, KNIFE, LIVES, OBSTACLE,
  OVEN, PENDULUM, PUMPKIN, STAGES, STEP,
} from './config.js';
import { createFarmer, farmerGap, resetFarmerAfterGrab, stepFarmer } from './farmer.js';
import { ACTION_DASH, ACTION_JUMP } from './input.js';
import { createTurkey, hurtTurkey, stepTurkey, tryDash, tryJump, turkeySpeed } from './turkey.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_CORN = 8;
export const EVENT_SPOTTED = 16;

export function createWorld(random) {
  const world = {
    random,
    state: null,
    layout: null,
    knifeTimer: 0,
    pumpkinTimer: 0,
    time: 0,
    best: 0,
  };
  resetWorld(world);
  return world;
}

function stageIndexAt(distance) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distance >= STAGES[i].start) index = i;
  }
  return index;
}

/** Build the whole 1800 m escape from the seed: fences, hay, corn, ovens. */
function buildLayout(random) {
  const obstacles = [];
  const corn = [];
  const covers = [];
  const ovens = [];
  const pendulums = [];
  let at = 30;
  while (at < ESCAPE_DISTANCE - 30) {
    const stage = stageIndexAt(at);
    const gap = Math.max(OBSTACLE.minGap, OBSTACLE.gap - stage * OBSTACLE.gapPerStage);
    at += gap + random.range(0, 10);
    const roll = random.next();
    if (stage === 2) {
      if (roll < 0.4) ovens.push({ at, width: OVEN.width, passed: false });
      else obstacles.push({ kind: 'table', at, width: 1.6, height: 46, passed: false });
    } else if (roll < 0.55) {
      obstacles.push({ kind: 'fence', at, width: 0.9, height: 42, passed: false });
    } else if (roll < 0.8) {
      obstacles.push({ kind: 'bale', at, width: 1.5, height: 52, passed: false });
    } else {
      obstacles.push({ kind: 'fence', at, width: 0.9, height: 42, passed: false });
    }
    // A little arc of corn over most jumps, for the brave.
    if (random.chance(0.6)) {
      const base = at;
      for (let i = -1; i <= 1; i += 1) {
        corn.push({ at: base + i * 1.1, height: 95 + (i === 0 ? 35 : 0), golden: false, taken: false });
      }
    }
    if (random.chance(CORN.goldenChance)) {
      corn.push({ at: at + random.range(4, 9), height: 120, golden: true, taken: false });
    }
  }
  let coverAt = 48;
  while (coverAt < ESCAPE_DISTANCE - 20) {
    const stage = stageIndexAt(coverAt);
    covers.push({ kind: stage === 0 ? 'hay' : stage === 1 ? 'cornwall' : 'table', at: coverAt, width: 2.4 });
    coverAt += 34 + random.range(0, 18);
  }
  for (let i = 0; i < 5; i += 1) {
    pendulums.push({ at: PENDULUM.firstAt + i * PENDULUM.gap, phase: random.range(0, Math.PI * 2) });
  }
  return { obstacles, corn, covers, ovens, pendulums };
}

function resetWorld(world) {
  world.layout = buildLayout(world.random);
  world.state = {
    turkey: createTurkey(),
    farmer: createFarmer(),
    score: 0,
    cornScore: 0,
    lives: LIVES,
    time: 0,
    stage: 0,
    knives: [],
    pumpkins: [],
    nextKnife: KNIFE.firstAt,
    nextPumpkin: PUMPKIN.firstAt,
    escaped: false,
    over: false,
    lastHit: null,
    nearCover: null,
    spotted: false,
  };
  world.time = 0;
}

export function resetGame(world) {
  resetWorld(world);
}

/** Which stage the turkey is in right now. */
export function currentStage(state) {
  return STAGES[stageIndexAt(state.turkey.distance)];
}

function coverNear(state, layout) {
  const d = state.turkey.distance;
  for (let i = 0; i < layout.covers.length; i += 1) {
    const cover = layout.covers[i];
    if (Math.abs(d - cover.at) < cover.width / 2 + 0.5) return cover;
  }
  return null;
}

function spawnKnife(state, random) {
  const stage = stageIndexAt(state.turkey.distance);
  const interval = Math.max(KNIFE.minInterval, KNIFE.interval - stage * KNIFE.intervalPerStage);
  state.nextKnife = state.turkey.distance + interval * (8 + random.range(0, 3));
  state.knives.push({
    at: state.turkey.distance + 20,
    height: random.chance(0.5) ? KNIFE.lowHeight : KNIFE.highHeight,
    warn: KNIFE.warnTime,
    active: true,
  });
}

function spawnPumpkin(state, random) {
  const stage = stageIndexAt(state.turkey.distance);
  const interval = Math.max(PUMPKIN.minInterval, PUMPKIN.interval - stage * PUMPKIN.intervalPerStage);
  state.nextPumpkin = state.turkey.distance + interval * (8 + random.range(0, 3));
  state.pumpkins.push({ at: state.turkey.distance + 26, active: true });
}

/**
 * True when a fence, oven or swinging knife sits where the turkey will
 * be when a hazard thrown now arrives, or when the other hazard is
 * already on its way in — spawning then would force two dodges at
 * once, which no jump can cover. The spawn waits instead.
 */
function spawnClear(state, layout) {
  const d = state.turkey.distance;
  for (let i = 0; i < layout.obstacles.length; i += 1) {
    const gap = layout.obstacles[i].at - d;
    if (gap > 4 && gap < 20) return false;
  }
  for (let i = 0; i < layout.ovens.length; i += 1) {
    const gap = layout.ovens[i].at - d;
    if (gap > 4 && gap < 20) return false;
  }
  for (let i = 0; i < layout.pendulums.length; i += 1) {
    const gap = layout.pendulums[i].at - d;
    if (gap > 4 && gap < 20) return false;
  }
  for (let i = 0; i < state.knives.length; i += 1) {
    const gap = state.knives[i].at - d;
    if (gap > 8 && gap < 22) return false;
  }
  for (let i = 0; i < state.pumpkins.length; i += 1) {
    const gap = state.pumpkins[i].at - d;
    if (gap > 8 && gap < 22) return false;
  }
  return true;
}

function hitTurkey(world, state, cause) {
  if (state.turkey.invulnerable > 0) return EVENT_NONE;
  state.lives -= 1;
  state.lastHit = cause;
  hurtTurkey(state.turkey, world.random);
  resetFarmerAfterGrab(state.farmer, state.turkey.distance);
  state.turkey.distance += 2;
  if (state.lives <= 0) {
    state.over = true;
    return EVENT_HIT | EVENT_OVER;
  }
  return EVENT_HIT;
}

/**
 * One fixed step. `move` is -1/0/1, `actions` are this frame's input
 * edges, `hiding` is the held hide key, `attract` runs the title
 * screen's background farm. Returns event flags.
 */
export function stepWorld(world, dt, move, actions, hiding, attract) {
  const state = world.state;
  const layout = world.layout;
  const turkey = state.turkey;
  let events = EVENT_NONE;
  state.time += dt;

  const cover = coverNear(state, layout);
  state.nearCover = cover;
  const wantsHide = hiding && cover !== null && turkey.onGround;
  turkey.hidden = wantsHide;

  if (actions && (actions & ACTION_JUMP)) tryJump(turkey);
  if (actions && (actions & ACTION_DASH)) tryDash(turkey);

  const speed = wantsHide ? 0 : turkeySpeed(turkey, move);
  const before = turkey.distance;
  stepTurkey(turkey, dt, move, wantsHide, world.random);
  if (wantsHide) turkey.distance = before;

  const gap = farmerGap(state.farmer, turkey.distance);
  const visible = !turkey.hidden && gap < FARMER.spotRange && turkey.height < 120;
  if (visible && state.farmer.suspicion > 0.7) events |= EVENT_SPOTTED;
  state.spotted = visible && state.farmer.suspicion > 0.7;
  if (stepFarmer(state.farmer, dt, turkey.distance, visible, turkey.hidden)) {
    const hit = hitTurkey(world, state, 'farmer');
    events |= hit;
    if (events & EVENT_OVER) return events;
  }

  // Knives are thrown from the farmhouse ahead; pumpkins roll in.
  // Neither spawns while a fence, oven or pendulum is about to demand
  // a jump, or while the other hazard is already on its way in —
  // two dodges at once is a jump no turkey can make.
  if (!attract) {
    if (turkey.distance >= state.nextKnife && spawnClear(state, layout)) {
      spawnKnife(state, world.random);
    }
    if (turkey.distance >= state.nextPumpkin && spawnClear(state, layout)) {
      spawnPumpkin(state, world.random);
    }
  }
  for (let i = state.knives.length - 1; i >= 0; i -= 1) {
    const knife = state.knives[i];
    if (knife.warn > 0) knife.warn -= dt;
    else knife.at -= KNIFE.speed * dt;
    if (knife.at < turkey.distance - 24) state.knives.splice(i, 1);
    else if (knife.warn <= 0 && Math.abs(knife.at - turkey.distance) < 0.7) {
      const knifeY = knife.height * FIELD.pxPerMetre;
      const turkeyTop = turkey.height + 34;
      const turkeyBottom = turkey.height;
      if (knifeY < turkeyTop + 14 && knifeY + 10 > turkeyBottom - 6) {
        const hit = hitTurkey(world, state, 'knife');
        events |= hit;
        state.knives.splice(i, 1);
        if (events & EVENT_OVER) return events;
      }
    }
  }
  for (let i = state.pumpkins.length - 1; i >= 0; i -= 1) {
    const pumpkin = state.pumpkins[i];
    pumpkin.at -= PUMPKIN.speed * dt;
    if (pumpkin.at < turkey.distance - 24) state.pumpkins.splice(i, 1);
    else if (Math.abs(pumpkin.at - turkey.distance) < 0.8 && turkey.height < 34) {
      const hit = hitTurkey(world, state, 'pumpkin');
      events |= hit;
      state.pumpkins.splice(i, 1);
      if (events & EVENT_OVER) return events;
    }
  }

  // Fences and bales: jump them or trip on them.
  for (let i = 0; i < layout.obstacles.length; i += 1) {
    const obstacle = layout.obstacles[i];
    if (obstacle.passed) continue;
    if (turkey.distance > obstacle.at + obstacle.width) {
      obstacle.passed = true;
      continue;
    }
    if (Math.abs(turkey.distance - obstacle.at) < obstacle.width / 2 + 0.3) {
      if (turkey.height < obstacle.height - 12) {
        const hit = hitTurkey(world, state, 'obstacle');
        events |= hit;
        obstacle.passed = true;
        if (events & EVENT_OVER) return events;
      }
    }
  }

  // The kitchen's ovens: glowing floor you must jump, never stand on.
  for (let i = 0; i < layout.ovens.length; i += 1) {
    const oven = layout.ovens[i];
    if (oven.passed) continue;
    if (turkey.distance > oven.at + oven.width) {
      oven.passed = true;
      continue;
    }
    if (Math.abs(turkey.distance - oven.at) < oven.width / 2 + 0.3 && turkey.height < 10) {
      const hit = hitTurkey(world, state, 'oven');
      events |= hit;
      oven.passed = true;
      if (events & EVENT_OVER) return events;
    }
  }

  // The swinging carving knife over the kitchen table.
  for (let i = 0; i < layout.pendulums.length; i += 1) {
    const pendulum = layout.pendulums[i];
    pendulum.phase += dt * 3.4;
    const swing = Math.sin(pendulum.phase);
    if (Math.abs(turkey.distance - pendulum.at) < 0.7 && swing > 0.72 && turkey.height < 56) {
      const hit = hitTurkey(world, state, 'pendulum');
      events |= hit;
      if (events & EVENT_OVER) return events;
    }
  }

  // Corn: run through it to eat it.
  for (let i = 0; i < layout.corn.length; i += 1) {
    const cob = layout.corn[i];
    if (cob.taken) continue;
    if (Math.abs(turkey.distance - cob.at) < 0.7) {
      const cobY = cob.height;
      const turkeyTop = turkey.height + 40;
      if (cobY < turkeyTop + 12 && cobY + 12 > turkey.height - 8) {
        cob.taken = true;
        state.cornScore += cob.golden ? CORN.goldenPoints : CORN.points;
        events |= EVENT_CORN;
      }
    }
  }

  state.stage = stageIndexAt(turkey.distance);
  state.score = Math.floor(turkey.distance) + state.cornScore;

  if (turkey.distance >= ESCAPE_DISTANCE && !state.escaped) {
    state.escaped = true;
    events |= EVENT_ESCAPED;
  }
  return events;
}
