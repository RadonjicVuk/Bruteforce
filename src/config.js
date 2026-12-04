// Svi brojevi za balans na jednom mestu. Menjaj ovde, ne u sistemima.

export const WORLD = { half: 1700 }; // arena je kvadrat od -half do +half

export const PLAYER = {
  core: 16,          // poluprečnik magneta
  speed: 275,
  accel: 9,
  hp: 34,            // početno (i maksimalno) zdravlje: trećina od nekadašnjih 100...
  hpPerWave: 12,     // ... i ovoliko više maksimalnog zdravlja (i lečenja) na početku svakog sledećeg talasa
  invuln: 0.7,       // sekunde neranjivosti posle udarca
  hurtKnockback: 380,
};

export const PILE = {
  max: 8,            // početna granica broja komada
  slotsPerWave: 1,   // dodatni komad po završenom talasu
  capPerWave: 6,     // dodatna nosivost po završenom talasu
  decayStart: 10,    // posle ovoliko sekundi na gomili komad počinje da se sabija
  compactTime: 12,   // za koliko sekundi se sabije do compactMin
  compactMin: 0.6,   // sabijen komad je ovoliki deo prvobitne veličine (ista masa, gušća gomila)
  crumbleAt: 30,     // posle ovoliko sekundi na gomili komad se raspadne...
  crumbleJitter: 8,  // ... plus nasumično 0 do ovoliko sekundi, da ne propadnu svi odjednom
  packing: 0.78,     // veće = gušća lopta
  spinSpeed: 2.4,
  spinMassDiv: 320,  // što veće, to manje masa usporava vrtnju
  follow: 16,        // koliko brzo komadi stižu na svoje mesto
  slowMassDiv: 220,  // koliko masa usporava kretanje
  minSlow: 0.36,
  capBase: 32,       // početna ukupna masa
  capPerLevel: 3,    // po nivou jače telekineze
  hitCooldown: 0.22, // koliko često jedan komad može da udari
  resist: 0.55,      // aura usporava neprijatelja na ovoliki deo brzine guranja nazad (< 1 = probije se)
  ramPush: 1.2,      // koliko jako gomila odgurne neprijatelja kad je nabiješ u njega
  idleDmg: 0.3,      // šteta i ...
  idleKnock: 0.15,   // ... odbacivanje kad stojiš, u odnosu na puno nabijanje
  biteMult: 1.5,     // koliko brže neprijatelji obijaju komade gomile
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
  max: 96,
  // Veličine ambijentalnog otpada: faktor i relativna učestalost.
  sizes: [{ pixels: 8, w: 25 }, { pixels: 12, w: 40 }, { pixels: 16, w: 25 }, { pixels: 21, w: 10 }],
  giantPixels: 44, // tačno jedan početni kontejner; Anakin je visok oko 26 px
  ambientEvery: 2.0, // jedan novi objekat na 2–3 s
  ambientJitter: 1.0,
  ambientMaxLoose: 14,
  ambientMin: 160,
  ambientMax: 360,
  localRadius: 500,
  ambientLife: 30,
  debrisLife: 18,
  farDistance: 850,
  farLife: 4,
  warnTime: 3,
  start: { loose: 20, starters: 8 },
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
  hpMult: 2.2,       // svi neprijatelji imaju ovoliko puta više zdravlja nego u data/enemies.js
  hpPerWave: 0.3,
  speedPerWave: 0.015,
  speedMaxBonus: 0.4,
};

export const CAMERA = {
  follow: 7,
  zoomSpeed: 2.5,
  lead: 40,          // koliko svetskih jedinica kamera gleda ispred igrača, u pravcu gde je okrenut
  zoomMax: 1,        // 1 = sprajtovi u punoj veličini
  zoomMin: 0.5,
  zoomPileDiv: 500,  // što veće, to se kamera manje odmiče kad gomila raste
  shake: 6,          // u pikselima igre
  shakeDecay: 1.7,
};

// Energija za super moć (systems/super.js). Puni se ubistvima, troši se znakom V ili tasterom Q.
export const ENERGY = {
  max: 100,
  perKill: 5,        // po ubistvu, puta 'drop' neprijatelja (dron 1, brute 4, bos 30)
  radius: 380,       // domet udarnog talasa izvan ivice gomile
  dmg: 150,          // šteta u centru (raste sa talasom kao i zdravlje neprijatelja), na ivici pola
  knock: 900,
  shardSpeed: 950,   // brzina otpada koji leti na sve strane
  inv: 1.5,          // sekunde neranjivosti posle
  confirm: 0.3,      // koliko dugo moraš držati znak V da bi se aktivirao
};

// Kontrola rukom preko kamere (taster F).
export const HAND = {
  wasm: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm',
  lib: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs',
  model: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
  pickHold: 3,       // koliko sekundi držiš 1, 2 ili 3 prsta da izabereš nadogradnju
  pickGrace: 0.3,    // kraće treperenje od ovoga (u sekundama) ne poništava brojanje izbora
  aimDead: 0.06,     // nišan pesnicom: koliko daleko od centra kadra (0..0.5) ruka mora biti da bi okrenula nišan
  confirm: 0.12,     // koliko sekundi pokret mora da traje da bi se prihvatio (protiv treperenja)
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

// Revive posle smrti, plaća se mikrotransakcijom (src/payments/). Cenu čita i server, klijent je ne bira.
export const REVIVE = {
  price: '99.00',    // iznos za Payten (decimalni string, sa porezom)
  currency: 'RSD',   // ISO alfa kod; proveriti da li ga Payten nalog podržava
  label: '99 RSD',   // kako se cena prikazuje u igri
  maxPerRun: 1,      // koliko puta po partiji možeš da kupiš revive
  hpFrac: 0.5,       // sa ovolikim delom maksimalnog zdravlja se vraćaš
  inv: 3,            // sekunde neranjivosti posle oživljavanja
  pushRadius: 320,   // neprijatelji u ovom krugu budu odbačeni
  pushKnock: 700,    // koliko jako
};
