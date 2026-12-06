# BRUTEFORCE (formerly MAGNETKO): notes for Claude

Gamejam prototype (48h): top-down arcade survival. The player (Anakin sprite) has no weapon. They use telekinesis to pull junk into an orbiting pile, ram enemies with it, and fire the whole pile (right click / Space / E). Waves of 8 droid types, a boss every 5th wave (the Rival Magnet, below), a pick of 1 of 3 upgrades after each wave, and a supernova super (Q / V sign). Finger-gun pose (thumb + index up) fires a blaster in the facing direction (`systems/blaster.js`, numbers in `BLASTER`, key X without camera); upgrade pick by fingers ignores that pose; gun + open palm also walks (gun counts as the fist in movement). There is optional webcam hand control (MediaPipe, vendored in `assets/mediapipe/` so it works offline; key F). The webcam image is never shown: the bottom-right HUD box draws two pixel gloves (`gfx/hands.js`) that mirror hand position and pose (`drawHandGloves` in `gfx/hud.js`, drawn in the main buffer so they're half the HUD size; display only, gameplay reads MediaPipe landmarks directly).

- Plain JS ES modules, canvas 2D, Web Audio. **No build step, no dependencies**: only `node` is needed.
- `npm start`: serves at http://localhost:5173 (`tools/serve.mjs`). Modules don't work over file://.
- Map purchases are real Payten payments (sandbox): `tools/shop.mjs` (server, `/api/maps/*`: SESSIONTOKEN → Payten hosted page → return → verified with QUERYTRANSACTION) + `src/systems/maps.js` (client). Credentials only in `.env` (gitignored; template `.env.example`); without them the shop runs in demo mode. Never commit `.env`, `.data/` or `PayTenDoc/`.
- `npm test`: headless sim tests (`tests/objects.mjs`, 8 PASS lines). Run them after gameplay changes.
- `npm run balance [games] [minutes]`: bot plays headless and reports pacing (`tools/balance-sim.mjs`).
- In game, F2 or ` opens the debug menu (G god, N skip wave, Y spawn all 8 enemies, K kill all, O fill pile, L all upgrades, B boss).
- The user writes to Claude in English. **Code comments, UI text and docs are in Serbian (Latin script)**, so keep new comments and UI strings in Serbian.

## Golden rule
Content goes in `src/data/`, numbers go in `src/config.js`, logic goes in `src/systems/`, drawing goes in `src/gfx/`. Systems never refer to specific enemies, upgrades or junk by name. `ARCHITECTURE.md` has step-by-step recipes (new enemy, upgrade, junk, gesture, sound, debug key).

## Map (about 115 KB of source in total: read whole files and don't grep around)
- `src/config.js`: every balance number (PLAYER, PILE, MAGNET, JUNK, FIRE, WAVES, CAMERA, ENERGY, HAND, RETRO, MUSIC).
- `src/core/`: `state.js` (shared mutable `G` run, `P` player, `S` derived stats, arrays `junk pile enemies bullets parts texts bolts corpses`; **these are mutated in place, never reassigned**; use `prune()` / `length = 0`), `game.js` (new game / start / pause / over + per-frame update order), `loop.js`, `input.js`, `hand.js` (webcam, tracks both hands into `hand.hands`; MediaPipe runs in a Web Worker, `hand-worker.js`, so detection never blocks a game frame; falls back to the main thread if the worker fails), `audio.js`.
- `src/data/`: `enemies.js` (8 Star Wars droid types, behaviors, spawn weights), `upgrades.js` (9 cards, max level 3; level 3 = new behavior; each card has `glove`, `lines` (one short line per level) and `scene`; effects go through stats in `BASE_STATS` that systems read, plus hooks stats/onPick/update/onFire/onHit/onProjectileHit), `junk.js` (props + 3 salvage parts per enemy), `sheets.js` (big JSON-like atlas config: frame size, anchor, anims per role), `maps.js` (map skins: floor recolor ramp, stripes, floor text, price), `gestures.js`, `sounds.js`, `palette.js`, `player.js`.
- `src/systems/`: `player`, `pile` (layout, capacity, knock-off, fire), `junk` (magnet pull, flying, ambient spawn/despawn), `enemies` (movement, collisions, bullets), `combat` (damage, death, drops), `waves`, `upgrades` (computeStats + `emit` hooks), `gestures` (two-hand combos + `handMove()`: move from open palm toward fist), `handpick` (upgrade pick by showing fingers), `super` (energy + supernova), `maps` (owned/selected map, localStorage; buyMap is a demo stub until real payments), `fx`, `music`.
- `src/gfx/`: `render.js` (~320x180 buffer, integer upscale), `entities`, `hud`, `font` (3x5 bitmap), `sheets` (PNG atlas animation), `sprites`, `pixel`, `ground` (pod arene, ivica), `mapdeco` (ukrasi mapa), `floorfx` (živ pod: talasi od ubistava, kombo disko, zvezde; brojevi u `FLOOR`), `cardscenes` (2 s mini animations on upgrade cards, 128x80 with real sprites), `crt`.
- `src/ui/screens.js` (HTML menu, pick and game over screens in `index.html`), `src/ui/attract.js` (live scene with real sprites on the start screen: move, fire, supernova, pick), `src/ui/juice-ui.js` + `css/juice-ui.css` (UI animations: marching borders, bouncing letters, card deal, shine), `src/debug/debug.js` (`DEBUG_KEYS`). `src/ui/loader.js`: loading at page open (the boot board is drawn by its own worker on its own OffscreenCanvas, `ui/boot-worker.js` + DOM-free `ui/boot-tick.js`, so it keeps moving while the main thread is busy; main-thread fallback without OffscreenCanvas; MediaPipe uses `HAND.delegate` 'GPU': its shader warm-up stalls the whole page for a moment, worker board and CSS included, but 'CPU' made the whole game much slower on Vuk's PC) (fonts, sprites, arena, camera, hand model via `hand.load`); the boot splash (`drawBoot`) starts at once, holds on the tagline with a loading bar until everything is in (`app.loading`), Enter skips waiting for the camera.
- `assets/sprites/*.png` (enemy and player atlases), `assets/objects/*.png` (props + salvage), `assets/backgrounds/`.
- Junk state `st`: 0 loose, 1 on the pile, 2 flying. `app.mode`: boot (intro splash) | menu | play | pick | pause | over.
- Juice (screen shake, comic hit words, combo, slow-mo, floor decals, wave splash panels): numbers in `JUICE` (`config.js`), words in `data/hitwords.js`, state in `systems/fx.js`, drawing in `gfx/juice.js`.

## Boss: Rival Magnet (`systems/rival.js`, numbers in `RIVAL`, drawing in `gfx/rival.js`)
- Enemies with `rival:1` (the Hailfire boss, original gold colors; Vuk didn't want it purple) own a junk pile: junk `st 3`, `it.owner`, list `e.rp`.
- Tug of war: it pulls loose junk like you do and steals pieces off your pile; each piece has `it.tug` (+1 his, -1 yours). Fist (`G.hold`) holds harder; pulling his pieces near you takes them back.
- His pile is armor (`rivalShield`, called from `hurtE`) and a weapon (`rivalThrow`: thrown pieces have `it.foe`, hit you, not enemies).
- No supernova of his own (Vuk's call): he only collects junk like you. HUD: name HAILFIRE DROID + HP bar at the bottom center, no pile text.

## Known doc drift (trust code over docs)
- `OBJECTS_README.md` lists old JUNK numbers (spawn every 2–3 s, 30 s life); `config.js` now has 0.7 s and 60 s, plus per-wave pile growth (`PILE.slotsPerWave`, `capPerWave`).
- `ARCHITECTURE.md` still mentions the old roles (`enemy_basic`, `miniboss`, `boss`...) and says `npm run sheets` overwrites sprites. It now only checks that the files exist. Those old PNGs are unused.
- Gotcha: no DOM element may have `id="dbg"`, because it breaks MediaPipe.

## Art licensing caveat
Enemy and player sprites and the salvage crops are ripped from Star Wars Ep. III (GBA). See `assets/sprites/CREDITS.txt`: attribution only, **no license**. That's fine for a private prototype, but they need replacing before any public jam submission.
