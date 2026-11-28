// Keyboard and mouse, read as actions the loop consumes once.
// Keys are edges (pressed this frame), held keys are levels; the
// mouse works the same way: a click jumps, a click on a menu row
// picks it, and the pointer position is kept in canvas pixels.

export const ACTION_JUMP = 1;
export const ACTION_HIDE = 2;
export const ACTION_DASH = 4;
export const ACTION_CONFIRM = 8;
export const ACTION_PAUSE = 16;
export const ACTION_MUTE = 32;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const HIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'KeyD']);
const CONFIRM_KEYS = new Set(['Enter', 'NumpadEnter', 'Space']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);
const MOVE_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'KeyA']);

export function createInput(canvas) {
  let queued = 0;
  let held = new Set();
  let pointer = { x: 0, y: 0, clicked: false };
  let clickedRow = -1;

  function press(code) {
    if (JUMP_KEYS.has(code)) queued |= ACTION_JUMP;
    if (HIDE_KEYS.has(code)) queued |= ACTION_HIDE;
    if (DASH_KEYS.has(code)) queued |= ACTION_DASH;
    if (CONFIRM_KEYS.has(code)) queued |= ACTION_CONFIRM;
    if (PAUSE_KEYS.has(code)) queued |= ACTION_PAUSE;
    if (MUTE_KEYS.has(code)) queued |= ACTION_MUTE;
  }

  function onKeyDown(event) {
    if (MOVE_KEYS.has(event.code) || JUMP_KEYS.has(event.code) || event.code === 'Space') {
      event.preventDefault();
    }
    if (event.repeat) return;
    held.add(event.code);
    press(event.code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  function onPointerDown(event) {
    const point = canvasPoint(event);
    pointer = { x: point.x, y: point.y, clicked: true };
    queued |= ACTION_JUMP;
  }

  function onPointerMove(event) {
    const point = canvasPoint(event);
    pointer.x = point.x;
    pointer.y = point.y;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);

  return {
    /** The actions pressed since the last call, then cleared. */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    /** -1, 0 or 1: which way the held keys say to run. */
    direction() {
      const left = held.has('ArrowLeft') || held.has('KeyA');
      const right = held.has('ArrowRight');
      if (left && !right) return -1;
      if (right && !left) return 1;
      return 0;
    },
    /** True while the hide key is held down. */
    hiding() {
      return held.has('ArrowDown') || held.has('KeyS');
    },
    /** The last click in canvas pixels, consumed once. */
    takeClick() {
      const click = pointer.clicked ? { x: pointer.x, y: pointer.y } : null;
      pointer.clicked = false;
      return click;
    },
    /** The pointer's current canvas position. */
    pointer() {
      return { x: pointer.x, y: pointer.y };
    },
    /** Which menu row a click landed on, for the title/end screens. */
    takeRow(rows) {
      const click = this.takeClick();
      if (!click) return -1;
      for (let i = 0; i < rows.length; i += 1) {
        const row = rows[i];
        if (click.y >= row.top && click.y < row.bottom) return i;
      }
      return -1;
    },
  };
}
