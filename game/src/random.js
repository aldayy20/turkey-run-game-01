// A small seeded random source, so one seed always builds the same
// farm: the same fences, the same knives, the same corn. The game
// takes one at boot and never touches Math.random afterwards.

/** Mulberry32: a tiny generator with a full 32-bit period. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return {
    /** A float in [0, 1). */
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let mixed = state;
      mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
      mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
      return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    },
    /** An integer from 0 to `max` (exclusive). */
    int(max) {
      return Math.floor(this.next() * max);
    },
    /** A float between `low` and `high`. */
    range(low, high) {
      return low + this.next() * (high - low);
    },
    /** True with the given probability. */
    chance(p) {
      return this.next() < p;
    },
  };
}
