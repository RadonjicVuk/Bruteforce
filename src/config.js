// Svi brojevi za balans na jednom mestu. Menjaj ovde, ne u sistemima.

export const WORLD = { half: 1700 }; // arena je kvadrat od -half do +half

export const PLAYER = {
  core: 16,          // poluprečnik magneta
  speed: 275,
  accel: 9,
  hp: 100,
  invuln: 0.7,       // sekunde neranjivosti posle udarca
  hurtKnockback: 380,
};

export const PILE = {
  max: 320,          // maksimalno komada na gomili
  packing: 0.78,     // veće = gušća lopta
  spinSpeed: 2.4,
  spinMassDiv: 320,  // što veće, to manje masa usporava vrtnju
  follow: 16,        // koliko brzo komadi stižu na svoje mesto
  slowMassDiv: 220,  // koliko masa usporava kretanje
  minSlow: 0.36,
  capBase: 4,        // nosivost = capBase + masa * capPerMass * pull
  capPerMass: 0.32,
  hitCooldown: 0.22, // koliko često jedan komad može da udari
};

export const MAGNET = {
  range: 150,        // domet privlačenja izvan ivice gomile
  pullBase: 450,
  pullStrength: 1700,
  maxSpeed: 900,
  attachFactor: 0.5,
  recallRange: 4000, // domet bumerang nadogradnje
};

export const JUNK = {
  max: 1100,
  ambientEvery: 0.22,
  ambientMaxLoose: 260,
  ambientMin: 450,
  ambientMax: 1100,
  start: { loose: 320, carts: 26, cars: 14, starters: 16 },
};

export const FIRE = {
  cooldown: 0.55,
  speedMin: 780,
  speedMax: 1000,
  spread: 0.16,
  dmgMult: 2.2,
  settleSpeed: 150,  // ispod ove brzine ispaljen komad ponovo postaje slobodan
  friction: 1.25,
  recoilBase: 120,
  recoilPerMass: 1.5,
  recoilMax: 700,
};

export const WAVES = {
  base: 10,
  perWave: 7,
  quad: 0.6,
  bossEvery: 5,
  maxAlive: 150,
  firstSpawn: 1.4,
  clearDelay: 1.6,
  hpPerWave: 0.2,
  speedPerWave: 0.015,
  speedMaxBonus: 0.4,
};

export const CAMERA = {
  follow: 7,
  zoomSpeed: 2.5,
  lead: 0.12,
  zoomMax: 1,        // 1 = sprajtovi u punoj veličini
  zoomMin: 0.5,
  zoomPileDiv: 500,  // što veće, to se kamera manje odmiče kad gomila raste
  shake: 6,          // u pikselima igre
  shakeDecay: 1.7,
};

// Kontrola rukom preko kamere (taster F).
export const HAND = {
  wasm: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm',
  lib: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs',
  model: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
  confirm: 0.12,     // koliko sekundi pokret mora da traje da bi se prihvatio (protiv treperenja)
  aimDead: 0.08,     // koliko dlan mora da se pomeri od sredine kadra da bi nišanio rukom
};

// Arkadni izgled: igra se crta u malom baferu (~320x180) i uvećava celim brojem.
export const RETRO = {
  rows: 180,         // koliko piksela igre ima kraća strana ekrana
  unitsPerPx: 2,     // svetskih jedinica po pikselu igre kad je zoom 1
  halfBelow: 0.75,   // ispod ovog zooma sprajtovi se crtaju u pola veličine
  scanline: 0.22,    // jačina CRT linija (V uključuje/isključuje)
};

// Bas ritam tokom talasa (frekvencije u Hz). Ubrzava sa brojem neprijatelja.
export const MUSIC = {
  notes: [110, 165, 110, 98, 110, 165, 131, 123],
  slow: 0.42,
  fast: 0.16,
  perEnemy: 0.004,
};
