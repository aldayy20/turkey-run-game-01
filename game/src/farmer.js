// Farmer Bram: the chase. He strolls behind the turkey, and when he
// can see her in the open his suspicion climbs; full suspicion and he
// charges. Lose him in the hay or the corn and he searches the spot
// where he last saw her, then gives up and strolls on. Get too close
// and he grabs her.

import { FARMER } from './config.js';

export const FARMER_PATROL = 0;
export const FARMER_CHARGE = 1;
export const FARMER_SEARCH = 2;

export function createFarmer() {
  return {
    distance: -14,
    state: FARMER_PATROL,
    suspicion: 0,
    chargeTime: 0,
    searchTime: 0,
    lastSeen: 0,
    runCycle: 0,
    shouting: 0,
  };
}

/** How far behind the turkey he is, in metres. */
export function farmerGap(farmer, turkeyDistance) {
  return turkeyDistance - farmer.distance;
}

/**
 * Advance the farmer one fixed step. `visible` says the turkey is out
 * in the open within his sight; `cover` says she is hidden. Returns
 * true when he grabs her.
 */
export function stepFarmer(farmer, dt, turkeyDistance, visible, cover) {
  if (farmer.shouting > 0) farmer.shouting -= dt;
  const gap = farmerGap(farmer, turkeyDistance);

  if (visible && !cover) {
    // The first stretch is grace: Bram is still waking up, so his
    // suspicion does not climb until the turkey is properly away.
    if (turkeyDistance > FARMER.graceDistance) {
      farmer.suspicion += FARMER.suspicionPerSecond * dt * (gap < 12 ? 1.6 : 1);
    }
    farmer.lastSeen = turkeyDistance;
  } else {
    farmer.suspicion -= FARMER.suspicionFall * dt;
  }
  farmer.suspicion = Math.max(0, Math.min(1, farmer.suspicion));

  if (farmer.state === FARMER_CHARGE) {
    farmer.chargeTime -= dt;
    farmer.distance += FARMER.chargeSpeed * dt;
    farmer.runCycle += dt * 14;
    if (farmer.chargeTime <= 0) {
      farmer.state = FARMER_PATROL;
      farmer.suspicion = 0.2;
    }
  } else if (farmer.state === FARMER_SEARCH) {
    farmer.searchTime -= dt;
    const target = farmer.lastSeen - 1;
    const dir = target > farmer.distance ? 1 : -1;
    farmer.distance += dir * FARMER.strollSpeed * 0.7 * dt;
    farmer.runCycle += dt * 8;
    if (farmer.searchTime <= 0) {
      farmer.state = FARMER_PATROL;
      farmer.suspicion = 0;
    }
  } else {
    farmer.distance += FARMER.strollSpeed * dt;
    farmer.runCycle += dt * 9;
    if (farmer.suspicion >= 1) {
      farmer.state = FARMER_CHARGE;
      farmer.chargeTime = FARMER.chargeTime;
      farmer.shouting = 0.8;
    }
  }

  // She slipped out of sight while he was closing in: he searches
  // where he last saw her instead of running past it.
  if (farmer.state === FARMER_CHARGE && cover && farmer.suspicion <= 0) {
    farmer.state = FARMER_SEARCH;
    farmer.searchTime = FARMER.searchTime;
  }

  return farmerGap(farmer, turkeyDistance) <= FARMER.grabRange;
}

/** Put him back behind her after a grab, ready to stroll again. */
export function resetFarmerAfterGrab(farmer, turkeyDistance) {
  farmer.distance = turkeyDistance - 12;
  farmer.state = FARMER_PATROL;
  farmer.suspicion = 0.3;
  farmer.chargeTime = 0;
  farmer.searchTime = 0;
}
