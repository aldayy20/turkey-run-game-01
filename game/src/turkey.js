// Pip the turkey: where she is, how high she is off the ground, and
// what she is doing. Distance is metres along the escape; height is
// pixels above the ground. The world owns the ground she runs on;
// this module owns her body: running, jumping, hiding, dashing and
// the brief flash after a hit.

import { FIELD, TURKEY } from './config.js';

export function createTurkey() {
  return {
    distance: 0,
    height: 0,
    velocityY: 0,
    onGround: true,
    hiding: false,
    hidden: false,
    dashTime: 0,
    dashReady: 0,
    invulnerable: 0,
    runCycle: 0,
    feathers: [],
    gobble: 0,
  };
}

/** Pixels of ground speed right now, before the world's scroll. */
export function turkeySpeed(turkey, move) {
  if (turkey.dashTime > 0) return TURKEY.dashSpeed;
  if (move < 0) return TURKEY.walkSpeed;
  if (move > 0) return TURKEY.cruiseSpeed * 1.12;
  return TURKEY.cruiseSpeed;
}

/** A burst of speed, if the dash has cooled down. */
export function tryDash(turkey) {
  if (turkey.dashReady > 0 || turkey.dashTime > 0) return false;
  turkey.dashTime = TURKEY.dashTime;
  turkey.dashReady = TURKEY.dashCooldown;
  return true;
}

/** A jump, only from the ground and never while hiding. */
export function tryJump(turkey) {
  if (!turkey.onGround || turkey.hiding) return false;
  turkey.velocityY = -TURKEY.jumpVelocity;
  turkey.onGround = false;
  turkey.hidden = false;
  return true;
}

/** A hit: lose the moment, scatter feathers, flash invulnerable. */
export function hurtTurkey(turkey, random) {
  turkey.invulnerable = TURKEY.invulnerable;
  turkey.hidden = false;
  turkey.hiding = false;
  for (let i = 0; i < 10; i += 1) {
    turkey.feathers.push({
      x: turkey.distance,
      y: FIELD.groundY - turkey.height - 20 - random.range(0, 40),
      vx: random.range(-90, 90),
      vy: random.range(-160, -40),
      life: random.range(0.5, 1.1),
      size: random.range(4, 9),
    });
  }
}

/** Advance her body one fixed step. */
export function stepTurkey(turkey, dt, move, hiding, random) {
  if (turkey.dashTime > 0) turkey.dashTime -= dt;
  if (turkey.dashReady > 0) turkey.dashReady -= dt;
  if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
  if (turkey.gobble > 0) turkey.gobble -= dt;

  turkey.hiding = hiding && turkey.onGround;
  const speed = turkeySpeed(turkey, move);
  turkey.distance += (speed * dt);
  turkey.runCycle += dt * (turkey.onGround ? speed * 1.6 : 4);

  if (!turkey.onGround) {
    turkey.velocityY += TURKEY.gravity * dt;
    turkey.height -= turkey.velocityY * dt;
    if (turkey.height <= 0) {
      turkey.height = 0;
      turkey.velocityY = 0;
      turkey.onGround = true;
    }
  }

  for (let i = turkey.feathers.length - 1; i >= 0; i -= 1) {
    const feather = turkey.feathers[i];
    feather.life -= dt;
    feather.x += (feather.vx * dt) / FIELD.pxPerMetre;
    feather.y += feather.vy * dt;
    feather.vy += 300 * dt;
    if (feather.life <= 0) turkey.feathers.splice(i, 1);
  }
}

/** Screen x of the turkey, in pixels, given the camera's left edge. */
export function turkeyScreenX(turkey, cameraLeftMetres) {
  return (turkey.distance - cameraLeftMetres) * FIELD.pxPerMetre;
}
