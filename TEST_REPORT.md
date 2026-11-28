# TEST_REPORT.md — Gobble Dash (The Great Turkey Escape)

Entry for the make.fun best turkey escape game bounty
(`turkey-run-game-01`). Built and tested 28 Nov 2026 in
`~/workspace/turkey-run-game-01/`. All tests below were run against
the final code in this directory, unless a line says otherwise.

## How it was tested

- **Real browser:** headless Chromium (Playwright cached headless
  shell), viewport 1280×720, served locally with `node serve.ts`
  (port 8081). Every page load was watched for console errors, page
  errors, failed requests, and any request outside the local server.
- **Module probes (Node):** the game's own modules (`world`,
  `turkey`, `farmer`) imported directly and driven by the same
  autopilot `shots.js` uses, to check the full 1,800 m run, hit
  causes, and farmer pressure without a browser in the loop.
- **Handover:** `main.ts` run locally with `MAKEFUN_OUTPUT_DIR`, and
  the written `dossier.json` compared byte-for-byte against a fresh
  `buildDossier` call with the same options.

## Screenshots (real renders, verified visually)

Taken in a real browser from `?shot=…&seed=1` (see `shots.json`).
All four are 1280×720 JPEGs, each under 256 KiB, no console errors
and no external requests on any of them.

| File | Size | Shows |
| --- | --- | --- |
| `1-title.jpg` | 52,232 B | Title screen: GOBBLE DASH, the stakes, controls, Pip and Bram in the yard |
| `2-farm.jpg` | 46,284 B | Farmyard run, 126 m: Pip mid-jump over a fence, Bram 7 m behind, SPOTTED!, full HUD (score, distance, stage, hearts, suspicion, dash) |
| `3-kitchen.jpg` | 47,710 B | Kitchen run, 1,404 m: Pip mid-jump toward the oven, Bram chasing, oven labelled, 2 hearts |
| `4-escaped.jpg` | 60,737 B | ESCAPED! panel over the forest: pines, the gate with FREEDOM →, Pip free at the left, score 2290, time 225.4 s, restart line |

SHA-256 of the final renders (seed 1, deterministic — re-shoots match):

| File | SHA-256 |
| --- | --- |
| `1-title.jpg` | `99b0e28923d82aa1ec7232f72e3b99583a0f983c77fd0c56deb06bce6db44068` |
| `2-farm.jpg` | `fa46d240b18ddd20f774ea25d87f1d341c2ad32bcc39f581d7ea5ceb6cf70a43` |
| `3-kitchen.jpg` | `c5f1d19140038013ec5aa726ea924b0370097587d4375bdcd10ffe9f17d1c3ba` |
| `4-escaped.jpg` | `85b6d5d35be2364047f7281ab5dd9a0a3e5a44f8a7bd6c42884f2bb33fed7779` |

## Interactive play-test (browser, scripted keys)

Sequence, all in one session, no console errors, no external requests
(11 requests total, all local):

| Step | Input | Observed |
| --- | --- | --- |
| Title | load | screen 0 (title) |
| Start | `Enter` | screen 1 (play) |
| Run | jump every 0.7 s, 6 times | dist 8.7 → 37.3 m, lives 3, score 8 → 37, farmer gap ~15 m, suspicion 0 → 0.17 |
| Pause / resume | `P`, `P` | screen 2 (paused), then screen 1 (play) |
| Dash | `Shift` | dash consumed, distance advanced |
| Hide | wait for cover (`hay`), hold `Down` 1 s | `hiding=true`, `hidden=true`, `nearCover=hay` |
| Run on | jump every 1.2 s | caught at 148.9 m, score 166, lives 0 (the scripted player never dodges on purpose) |
| End screen | — | screen 3 (over), CAUGHT! panel |
| Restart | `Enter` | screen 1 (play) |

The scripted player is deliberately dumb — it jumps on a fixed
rhythm and never steers around knives — so being caught is expected.
The smart autopilot (below) escapes.

## Full-run simulation (Node, real modules, same autopilot as the shots)

| Check | Result |
| --- | --- |
| 260 s run, seed 1 | **ESCAPED at t=225.4 s, 1,800 m, 1 life left, score 2290** |
| Farmer pressure | gap 11–75 m, suspicion spiking to 0.68 with charges; hiding drops it to 0 |
| Hits on the way | 2: a pumpkin at 324.9 m, a pendulum at 1,351.3 m — legitimate challenge, not unfair overlaps |
| Score | 2,290 (1,800 distance + 490 corn) |

The game is completable and tense: the autopilot, which only reacts
once a threat is close, finishes with a single life. A human who
anticipates can do better.

## Handover (`main.ts`) and gate limits

Run: `MAKEFUN_OUTPUT_DIR=/tmp/turkey-out node main.ts` → exit 0.

| Check | Limit | Actual |
| --- | --- | --- |
| `game/` files | ≤ 993 | 11 |
| `game/` bytes | ≤ 48 MiB | 70,264 |
| `/output` entries | ≤ 1000 | 16 |
| `/output` bytes | ≤ 64 MiB | 627,022 |
| `dossier.json` bytes | ≤ 1.5 MiB | 349,795 |
| `dossier.json` vs fresh `buildDossier` | byte-identical | **true** (compared as buffers; the helper returns a `Uint8Array`) |
| Screenshots | 3–4, each ≤ 256 KiB, long side ≤ 1280, short side ≥ 480 | 4, 1280×720 each, 46–61 KiB |
| `LICENSE` first line | `SPDX-License-Identifier: MIT` | verified by reading the file |

`/output` contains `game/` (11 files), `screenshots/` (4 files) and
`dossier.json` (schema `makefun/dossier/v1`, cover image 0, 4 images,
text 71,043 bytes).

## Bugs found by testing, and fixed

| # | Symptom | Cause | Fix | Re-test |
| --- | --- | --- | --- | --- |
| 1 | Autopilot died at 187 m, 23 s, every run | Knives too fast and frequent, farmer suspicion rising 0.55/s, covers too sparse to hide in | Knife interval 2.6 → 4.0 s, speed 15 → 12.5 m/s; suspicion 0.55 → 0.22/s, charge 10.6 → 9.2 m/s, 25 m grace; covers every 34–52 m | Autopilot reached 382 m |
| 2 | Still dying on fences at full height | Double obstacle groups (fence + bale 3.2 m apart): one jump cannot clear both, the turkey lands on the second | One obstacle per group; minimum group gap 14 → 18 m | Autopilot reached 625 m |
| 3 | Jump for a knife landed on the fence behind it | The knife jump fired the moment the knife was near, with no regard for where the jump lands | `landingClear`: knife and pumpkin jumps only start when no fence/oven sits within 1.5 m of the landing point | Autopilot reached 1,199 m with 3 lives |
| 4 | Oven hits at height 9 px despite jumping | Ovens are 3.2 m wide; the jump was measured from the near edge and landed inside the hot zone | `nextJumpable` measures ovens to the far edge of the hot zone | Oven hits gone |
| 5 | Slowing down for a pendulum or a cover broke the next jump | Jump distance depends on speed; at 4.5 m/s the jump lands short of the fence/oven | Cover slowdown removed (she hides at full speed); pendulum slowdown only when no jumpable is within 8 m | No slowdown hits |
| 6 | Knives and pumpkins arriving together with a fence | Two dodges at once is a jump no turkey can make | `spawnClear`: neither hazard spawns while a fence, oven or pendulum is 4–20 m ahead, or while the other hazard is in flight | No overlap hits in the full run |
| 7 | Farmer fell 250 m behind after 30 s and never mattered again | Stroll 6.4 m/s vs turkey 8 m/s; spot range 26 m meant suspicion never built once the gap grew | Stroll 6.4 → 7.6 m/s, spot range 26 → 34 m | Gap stays 11–75 m with regular charges |
| 8 | HUD meter labels sat on the pale sky (white on pale, unreadable) and DASH READY overlapped the sun | Meters were drawn below the 64 px dark panel | Panel extended to 108 px; both meters and their labels live inside it | Labels readable in every shot |
| 9 | Turkey and farmer too small to read at a glance | Drawn life-size (~50 px turkey, ~160 px farmer) | Both drawn 1.35× about their feet | Both read clearly in the farm and kitchen shots |
| 10 | Escaped screen showed the kitchen behind the panel, with the gate text cut by it | `drawOver` reused the play scene | Dedicated forest scene (`drawForest`): pines, sun, the gate with FREEDOM →, Pip free at the left | Escaped shot reads as an escape |
| 11 | Farm shot had no farmer in frame; kitchen shot had no oven | The autopilot outran the farmer; the oven was behind the camera | Shots are staged after the real run: farm — Pip mid-jump over a fence, Bram 7 m behind, suspicion 0.85; kitchen — Pip mid-jump toward the next oven, Bram 9 m behind | Both shots show the chase and the danger |

## Not verified

- **Audio:** the gobble, thud and dash sounds are synthesised
  WebAudio (no audio files); it was checked that `audio.js` runs
  without errors, but nobody listened to it with ears.
- **Full human play-through:** the full 1,800 m run was verified by
  the Node simulation with the real modules (above) and by the
  scripted browser play-test for title → play → pause → dash →
  hide → caught → restart — not by a human playing all three stages
  end to end in the browser.
- **Determinism across machines:** screenshots are deterministic for
  `seed=1` on this machine (re-shoots are byte-identical); no
  cross-machine check was done.

## Files

- `game/` — the game (11 files, one clear job per file):
  `index.html`, `src/config.js` (tuning), `src/random.js` (seeded
  RNG), `src/input.js` (keyboard/mouse), `src/turkey.js` (Pip:
  run/jump/dash/hide), `src/farmer.js` (Bram: patrol/spot/charge/
  search), `src/world.js` (rules, hazards, layout, fairness guards),
  `src/render.js` (all drawing), `src/audio.js` (WebAudio synth),
  `src/main.js` (loop, screens), `src/shots.js` (screenshot scenes
  + autopilot).
- `main.ts` — handover to `/output` (rewritten in the builder's own
  wording; behaviour identical to the kit's starter).
- `serve.ts` — local static server for `game/`.
- `shots.json` — the 4 screenshot scenes.
- `screenshots/` — the 4 renders above.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `README.md`, `LICENSE` (MIT, SPDX first line).
