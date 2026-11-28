// The screenshot scenes behind ?shot=title|farm|kitchen|escaped.
// Each one plays the real rules forward from a fresh world, steered
// by a simple autopilot (jump the fence, duck the high knife, hide
// when Bram is onto her, dash when he closes in), so the frame is
// what a real run looks like and the same seed always gives the same
// frame.

import { ESCAPE_DISTANCE, STEP, TURKEY } from './config.js';
import { ACTION_DASH, ACTION_JUMP } from './input.js';
import { FARMER_CHARGE } from './farmer.js';
import { EVENT_ESCAPED, EVENT_OVER, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { turkeySpeed } from './turkey.js';

const TITLE_SECONDS = 4;
const FARM_SECONDS = 14;
const KITCHEN_SECONDS = 9;
const ESCAPE_LIMIT_SECONDS = 260;
const JUMP_AHEAD = 4.0;

/** The nearest thing ahead that a jump would clear, in metres. */
function nextJumpable(state, layout) {
  const d = state.turkey.distance;
  let nearest = Infinity;
  for (let i = 0; i < layout.obstacles.length; i += 1) {
    const obstacle = layout.obstacles[i];
    if (obstacle.passed) continue;
    const gap = obstacle.at - d;
    if (gap > 0 && gap < nearest) nearest = gap;
  }
  for (let i = 0; i < layout.ovens.length; i += 1) {
    const oven = layout.ovens[i];
    if (oven.passed) continue;
    // Measured to the far edge of the oven's hot zone: the jump must
    // land past it, and the oven is wide enough that jumping from the
    // near edge would land inside it.
    const gap = oven.at + oven.width / 2 + 0.3 - d;
    if (gap > 0 && gap < nearest) nearest = gap;
  }
  return nearest;
}

/** The nearest rolling pumpkin ahead, in metres, or Infinity. */
function nextPumpkin(state) {
  const d = state.turkey.distance;
  let nearest = Infinity;
  for (let i = 0; i < state.pumpkins.length; i += 1) {
    const gap = state.pumpkins[i].at - d;
    if (gap > 0 && gap < nearest) nearest = gap;
  }
  return nearest;
}

/** The point where a jump started now would land, in metres. */
function landingPoint(state) {
  const airtime = (2 * TURKEY.jumpVelocity) / TURKEY.gravity;
  return state.turkey.distance + turkeySpeed(state.turkey, 0) * airtime;
}

/** True when no fence or oven sits within 1.5 m of the landing point. */
function landingClear(state, layout) {
  const land = landingPoint(state);
  for (let i = 0; i < layout.obstacles.length; i += 1) {
    const obstacle = layout.obstacles[i];
    if (!obstacle.passed && Math.abs(obstacle.at - land) < 1.5) return false;
  }
  for (let i = 0; i < layout.ovens.length; i += 1) {
    const oven = layout.ovens[i];
    if (!oven.passed && Math.abs(oven.at - land) < 1.5 + oven.width / 2) return false;
  }
  return true;
}

/** Decide this step's move, jump and hide from what is ahead. */
function autopilot(world) {
  const state = world.state;
  const layout = world.layout;
  const turkey = state.turkey;
  let move = 0;
  let actions = 0;
  let hiding = false;

  // A high knife overhead: stay on the ground, whatever else is
  // ahead — unless a fence is about to hit anyway, when the jump is
  // the better gamble. The knife closes fast, so the window is wide.
  let highKnifeNear = false;
  for (let i = 0; i < state.knives.length; i += 1) {
    const knife = state.knives[i];
    if (knife.warn > 0) continue;
    const gap = knife.at - turkey.distance;
    if (gap > 0 && gap < 12 && knife.height >= 1) highKnifeNear = true;
  }

  const jumpable = nextJumpable(state, layout);
  const pumpkinGap = nextPumpkin(state);
  if (turkey.onGround && (!highKnifeNear || jumpable < 1.8) && jumpable < JUMP_AHEAD) {
    actions |= ACTION_JUMP;
  }
  // Pumpkins roll toward her, so they are jumped earlier than fences —
  // but only when the jump would not land on the fence behind them.
  if (turkey.onGround && !highKnifeNear && pumpkinGap < 7 && landingClear(state, layout)) {
    actions |= ACTION_JUMP;
  }

  // A low knife is jumped early — it closes fast, so the jump must
  // already be in the air when it arrives. A high one is waited out.
  // If a fence is close ahead, the fence jump comes first: it clears
  // the knife too, and jumping for the knife now would land on it.
  // Either way the jump only starts when its landing is clear.
  for (let i = 0; i < state.knives.length; i += 1) {
    const knife = state.knives[i];
    if (knife.warn > 0) continue;
    const gap = knife.at - turkey.distance;
    if (gap > 0 && gap < 9) {
      if (knife.height < 1 && turkey.onGround && !highKnifeNear && jumpable > 6.5
        && landingClear(state, layout)) {
        actions |= ACTION_JUMP;
      }
    }
  }

  // The swinging knife: slow down while its blade is low — but never
  // while a fence or oven is close enough to need a full-speed jump.
  for (let i = 0; i < layout.pendulums.length; i += 1) {
    const pendulum = layout.pendulums[i];
    const gap = pendulum.at - turkey.distance;
    if (gap > 0 && gap < 2.2 && Math.sin(pendulum.phase) > 0.45 && jumpable > 8) move = -1;
  }

  // Bram is onto her: duck into the next cover the moment she
  // reaches it. She keeps her speed — slowing down would ruin her
  // jump over the next fence.
  const cover = state.nearCover;
  if (state.farmer.suspicion > 0.55 && cover && turkey.onGround) hiding = true;

  // He is nearly on her: burn the dash.
  if (state.turkey.distance - state.farmer.distance < 6 && turkey.dashReady <= 0) {
    actions |= ACTION_DASH;
  }
  return { move, actions, hiding };
}

/** Run the world forward with the autopilot for `seconds` of play. */
function runFor(world, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const choice = autopilot(world);
    const events = stepWorld(world, STEP, choice.move, choice.actions, choice.hiding, false);
    if (events & (EVENT_OVER | EVENT_ESCAPED)) return events;
  }
  return 0;
}

/**
 * Set `world` to the named scene and return the screen to draw over
 * it, the best score to show, and the clock for the renderer.
 */
export function stageShot(name, world) {
  if (name === 'farm') {
    runFor(world, FARM_SECONDS);
    // Frame the chase: Pip mid-jump over the next fence, Bram seven
    // metres behind her and closing, suspicion high enough to shout.
    const state = world.state;
    for (let i = 0; i < world.layout.obstacles.length; i += 1) {
      const obstacle = world.layout.obstacles[i];
      if (obstacle.at > state.turkey.distance + 2) {
        state.turkey.distance = obstacle.at - 1.5;
        state.turkey.height = 130;
        state.turkey.onGround = false;
        break;
      }
    }
    state.farmer.distance = state.turkey.distance - 7;
    state.farmer.suspicion = 0.85;
    state.farmer.state = FARMER_CHARGE;
    return { screen: SCREEN_PLAY, best: world.state.score, time: 6 };
  }
  if (name === 'kitchen') {
    // Drop Pip at the kitchen door and run her through it for real,
    // then frame the next oven ahead of her, mid-jump toward it.
    const state = world.state;
    state.turkey.distance = 1250;
    state.farmer.distance = 1236;
    state.knives = [];
    state.pumpkins = [];
    state.nextKnife = 1262;
    state.nextPumpkin = 1272;
    runFor(world, KITCHEN_SECONDS);
    for (let i = 0; i < world.layout.ovens.length; i += 1) {
      const oven = world.layout.ovens[i];
      if (oven.at > state.turkey.distance + 2) {
        state.turkey.distance = oven.at - 3;
        state.turkey.height = 120;
        state.turkey.onGround = false;
        break;
      }
    }
    state.farmer.distance = state.turkey.distance - 9;
    state.farmer.suspicion = 0.85;
    state.farmer.state = FARMER_CHARGE;
    return { screen: SCREEN_PLAY, best: world.state.score, time: 10 };
  }
  if (name === 'escaped') {
    let events = runFor(world, ESCAPE_LIMIT_SECONDS);
    if (!(events & EVENT_ESCAPED)) {
      // A hurried pilot got caught; give her the last stretch again,
      // fresh and close to the gate, and let her run it for real.
      const state = world.state;
      state.turkey.distance = ESCAPE_DISTANCE - 12;
      state.farmer.distance = ESCAPE_DISTANCE - 30;
      state.lives = 3;
      state.turkey.invulnerable = 2;
      state.knives = [];
      state.pumpkins = [];
      events = runFor(world, 20);
    }
    const over = world.state.escaped;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score, time: 14 };
  }
  // Title: the farm idles behind the menu.
  for (let i = 0; i < Math.floor(TITLE_SECONDS / STEP); i += 1) {
    stepWorld(world, STEP, 0, 0, false, true);
  }
  return { screen: SCREEN_TITLE, best: 0, time: 2 };
}
