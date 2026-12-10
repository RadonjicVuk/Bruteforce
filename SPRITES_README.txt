BRUTEFORCE — eight-enemy sprite roster

Run: npm start (Node.js; no npm install required)
Open http://localhost:5173. Press F for webcam, V to toggle CRT.
Testing: start the game, F2 opens debug menu, G enables god mode, Y spawns all eight enemies near the player, K kills all enemies so you can inspect death animations.

Only the following eight enemies are registered in src/data/enemies.js:
Wave 1: B1 Battle Droid
Wave 2: Super Battle Droid, Neimoidian Guard
Wave 3: Assault Droid, Destroyer Droid (Droideka)
Wave 4: Vulture Droid, MagnaGuard
Wave 5 and every fifth wave thereafter: Hailfire Droid boss
Earlier enemies continue spawning on subsequent waves.

PNG atlases live in assets/sprites/; src/data/sheets.js defines frame size, rows, timing, scale and direction. Anakin remains the player with expanded animations. Hailfire has no destroyed-body sequence in the supplied sheet, so its death combines the intact vehicle with source missile explosion frames. Some poses/FX are not used (e.g. alternate palettes and standalone effects). Shield animation is visual only. Camera and hand-tracking code is unchanged. Enemy types, attacks, health, movement, projectile appearance and spawn timing/weights have been adapted. Balancing is preliminary.

npm run sheets now checks for atlas files and no longer overwrites them. Credits are in assets/sprites/CREDITS.txt.

To update an existing git checkout: copy the contents of this project over your branch checkout; do not replace .git. Old unused PNGs enemy_basic.png, enemy_assault.png, miniboss.png and boss.png can be deleted. They are not referenced by the new roster.
