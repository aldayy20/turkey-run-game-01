// Boot and the one loop: input is read every frame, the world moves
// in fixed 1/60 s steps, and the renderer paints what is there. The
// game moves between four screens: title, play, paused and over.
//
// ?seed=N fixes the farm. ?shot=title|farm|kitchen|escaped (with
// &seed=N) stages that scene instead of running the loop, paints it
// and sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CORN, EVENT_ESCAPED, EVENT_HIT, EVENT_OVER, EVENT_SPOTTED, resetGame, stepWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_DASH, ACTION_JUMP, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  renderer.draw(world, scene.screen, scene.best, scene.time || 0);
  window.__shotReady = true;
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let clock = 0;

  // A handle for automated tests: the screen, the score and the
  // turkey's place, readable without touching the canvas.
  window.__game = {
    screen: () => screen,
    state: () => world.state,
    stage: () => world.state.stage,
  };

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    resetGame(world);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Running! Space to jump, down arrow to hide in hay.');
    audio.gobble();
  }

  function endGame(escaped) {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    if (escaped) {
      audio.escape();
      announce(`Escaped! Score ${world.state.score}. Best ${best}.`);
    } else {
      audio.caught();
      announce(`Caught. Score ${world.state.score}. Best ${best}.`);
    }
  }

  function handleActions(actions) {
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Running.');
    }
    // A click on the title or end screen starts the run too.
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      const click = input.takeClick();
      if (click) startGame();
    }
  }

  function step(actions) {
    if (screen === SCREEN_TITLE) {
      stepWorld(world, STEP, 0, 0, false, true);
      return;
    }
    const events = stepWorld(world, STEP, input.direction(), actions, input.hiding(), false);
    if (events & EVENT_HIT) audio.hit();
    if (events & EVENT_CORN) audio.pickup(false);
    if (events & EVENT_SPOTTED) audio.alarm();
    if (events & EVENT_ESCAPED) endGame(true);
    else if (events & EVENT_OVER) endGame(false);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    clock += elapsed;
    // Actions are taken once per frame and shared: the screens read
    // them for menus and the world reads them for jumps and dashes.
    const actions = input.takeActions();
    handleActions(actions);
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      accumulator += elapsed;
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(actions);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen, best, clock);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Gobble Dash. Press Enter or click to run.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
