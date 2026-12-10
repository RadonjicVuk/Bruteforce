# Objects / salvage update

Based on the 8 animated enemies sprite pack. All eight enemy types and Anakin remain. Hand tracking, gestures and core movement are unchanged.

## Graphics
- `assets/objects/`: 5 environmental props (power cell, metal panel, barrel, crate, heavy cargo) plus 24 salvage images (3 variants for each enemy).
- The environmental props are newly drawn pixel art using the visible Stage 02 Spaceship Corridors and Stage 11 Mustafar Hangar (Anakin) backgrounds as visual references. Direct original PNG downloads were blocked; these are NOT literal background crops.
- Salvage images are extracted from original supplied enemy art: disconnected death-frame components where available and cropped equipment/armor/body parts for the remaining enemies. Guard salvage is equipment rather than organic body parts. See `assets/sprites/CREDITS.txt`.
- To replace the environmental art later, replace the corresponding 5 PNG files with transparent images of similar dimensions and update `src/data/junk.js` radii if necessary. No changes to loading code are required.

## Balance defaults
- 8 held objects, 32 total mass; +3 mass per telekinesis upgrade, max 47. Both limits are enforced at attachment, not just visually. Carrying more no longer increases capacity by itself.
- 28 starting props (8 near the player); new ambient object attempt every 2–3 game seconds, 160–360 world units away, if fewer than 14 loose objects within 500 units. Global limit 96 objects, including carried and flying objects.
- Loose environmental props expire after 30 seconds; salvage after 18 seconds. Timers pause while held or flying. Loose items more than 850 units from the player for 4 seconds are removed. Blink during final 3 seconds of lifetime.
- Enemy death animation finishes before its own salvage appears (1–3 parts for normal enemies, 6 for Hailfire). Parts can be pulled, attached, knocked off and fired just like environmental props. Drops can be skipped at global limit.
- Hailfire base health reduced from 2600 to 1800 to compensate for the smaller pile. These are starting balance values, not playtested difficulty targets.
- Edit `src/config.js` for limits and timers and `src/data/junk.js` for individual weight/damage/health.

## Testing
`npm test`: checks file paths, capacity, upgrading, firing, despawn, spawning, all eight death/drop/attract/fire paths and 1800 simulation ticks. JavaScript syntax checked. Browser navigation was blocked by the test environment (ERR_BLOCKED_BY_ADMINISTRATOR); visual gameplay and webcam should be verified locally.

Debug: F2, then G (god), Y (all eight enemies), K (kill them and see salvage after animation), O (fill pile), J (spawn 10 props), C (heavy cargo and crate).
