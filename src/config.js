// Svi brojevi za balans na jednom mestu. Menjaj ovde, ne u sistemima.

export const WORLD = { half: 1700 }; // arena je kvadrat od -half do +half

export const PLAYER = {
  core: 16,          // poluprečnik magneta
  speed: 275,
  accel: 9,
  hp: 34,            // početno (i maksimalno) zdravlje: trećina od nekadašnjih 100...
  hpPerWave: 8,      // ... i ovoliko više maksimalnog zdravlja (i lečenja) na početku svakog sledećeg talasa
  waveHeal: 0.25,    // plus lečenje ovolikog dela maksimalnog zdravlja na početku talasa (predah između talasa)
  invuln: 1.0,       // sekunde neranjivosti posle udarca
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
  hitCooldown: 0.22, // koliko često jedan komad može da udari
  shieldReach: 14,   // metak koji stigne do gomile zaustavi komad udaljen najviše r + ovoliko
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
  max: 180,
  // Veličine ambijentalnog otpada: faktor i relativna učestalost.
  sizes: [{ pixels: 8, w: 25 }, { pixels: 12, w: 40 }, { pixels: 16, w: 25 }, { pixels: 21, w: 10 }],
  giantPixels: 44, // tačno jedan početni kontejner; Anakin je visok oko 26 px
  ambientEvery: 0.5, // jedan novi objekat na 0.5–0.8 s (Vuk: malo više otpada)
  ambientJitter: 0.3,
  ambientMaxLoose: 40, // ne stvara nove ako je već ovoliko slobodnih u krugu localRadius
  ambientMin: 160,
  ambientMax: 360,
  localRadius: 500,
  ambientLife: 60,   // sekundi pre nego što nov otpad sa strane nestane (početni otpad na podu ne nestaje)
  debrisLife: 18,
  farDistance: 1100,
  farLife: 12,       // ... ili kad je ovoliko sekundi dalje od farDistance
  warnTime: 3,
  start: { loose: 50, starters: 12, minD: 130, maxD: 750 }, // početni otpad po podu: ostaje dok ga ne iskoristiš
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
  base: 6,
  perWave: 5,
  quad: 0.5,
  bossEvery: 5,
  maxAlive: 150,
  firstSpawn: 2.5,
  clearDelay: 1.6,
  hpMult: 1.5,       // svi neprijatelji imaju ovoliko puta više zdravlja nego u data/enemies.js
  hpPerWave: 0.18,
  hpQuad: 0.012,     // ... plus ovoliko puta (talas-1)², da kasni talasi ostanu opasni
  dmgPerWave: 0.06,  // šteta neprijatelja (dodir i meci) raste ovoliko po talasu
  contactMult: 0.6,  // šteta od dodira tela neprijatelja, u odnosu na 'd' iz data/enemies.js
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
};

// Blaster: ruka kao pištolj (palac i kažiprst gore, ostali prsti savijeni) puca u pravcu u kom gledaš.
// Bez kamere: drži X. Logika je u systems/blaster.js, crtanje u gfx/render.js.
export const BLASTER = {
  rate: 5,           // metaka u sekundi dok držiš pištolj
  damage: 8,         // šteta po metku (B1 droid ima 28 HP)
  speed: 620,        // brzina metka
  life: 0.7,         // koliko sekundi metak leti
  knock: 40,         // odbacivanje pogođenog neprijatelja
  spread: 0.05,      // nasumično rasipanje (radijani)
  confirm: 0.08,     // koliko sekundi poza pištolja mora da traje pre prvog metka (protiv treperenja)
  homeRange: 320,    // navođenje (nadogradnja Pametni blaster): meta najdalje ovoliko od metka...
  homeCone: 0.5,     // ... i ispred njega (kosinus ugla, 0.5 = do 60°)
};

// Energija za super moć (systems/super.js). Puni se ubistvima, troši se znakom V ili tasterom Q.
export const ENERGY = {
  max: 100,
  perKill: 5,        // po ubistvu, puta 'drop' neprijatelja (B1 1, magnaguard 5, bos 30)...
  perKillFade: 0.12, // ... podeljeno sa 1 + ovo * (talas-1): kasnije ima više neprijatelja, pa supernova ne sme svaki talas
  radius: 380,       // domet udarnog talasa izvan ivice gomile
  dmg: 150,          // šteta u centru (raste sa talasom kao i zdravlje neprijatelja), na ivici pola
  knock: 900,
  shardSpeed: 950,   // brzina otpada koji leti na sve strane
  inv: 1.5,          // sekunde neranjivosti posle
  confirm: 0.3,      // koliko dugo moraš držati dve pesnice da bi se aktivirala
  charge: 0.75,      // punjenje pre eksplozije (stvarno vreme): svet stoji, energija se sliva u igrača (crta gfx/juice.js → drawNova*)
  echoDelay: 0.6,    // eho (nadogradnja Jača supernova, nivo 3): drugi talas posle eksplozije...
  echoDmg: 0.5,      // ... sa ovolikim delom štete
  show: 1.6,         // koliko dugo traje prikaz eksplozije posle punjenja (zraci, talasi, natpis)
};

// Rivalski magnet (bos svakog 5. talasa, systems/rival.js): mračna verzija tebe sa svojom gomilom otpada.
// Isti komad vučete kao konopac (it.tug: +1 = njegov, -1 = tvoj). Nema supernovu, samo sakuplja otpad kao ti.
export const RIVAL = {
  keepDist: 140,     // na ovoliko staje od tebe (plus četvrtina tvoje gomile), dovoljno blizu za otimanje
  range: 190,        // domet njegovog magneta izvan sopstvenog tela
  pullBase: 300,     // privlačenje slobodnog otpada (kao MAGNET, malo slabije od tvog)
  pullStrength: 1300,
  maxSpeed: 700,
  maxN: 16,          // najviše komada na njegovoj gomili...
  capMass: 70,       // ... i najveća ukupna masa
  steal: 3,          // koliko brzo otima komad sa tvoje gomile (po sekundi, kad je komad tik uz njega)
  holdFist: 1,       // koliko brzo ti vraćaš komad dok držiš pesnicu (bez kamere uvek), puta jačina telekineze
  holdIdle: 0.35,    // ... a koliko kad ne držiš pesnicu
  reclaim: 2.6,      // koliko brzo ti otimaš komad sa njegove gomile (tik uz tebe, pesnica)
  rivalHold: 0.6,    // koliko on drži svoje komade
  spin: -1.8,        // njegova gomila se vrti na drugu stranu
  armorDiv: 140,     // gomila je oklop: upija masa/armorDiv štete...
  armorMax: 0.5,     // ... najviše ovoliko
  chip: 1.0,         // pogodak oštećuje komad njegove gomile za ovoliko puta štete; kad mu hp padne na 0, otpadne
  throwMin: 3,       // napad: baca gomilu na tebe ako ima bar ovoliko komada
  throwSpeed: 520,
  throwDmg: 0.8,     // šteta od bačenog komada = d komada * ovo
};

// Kontrola rukom preko kamere (taster F).
export const HAND = {
  // MediaPipe biblioteka i model su u assets/mediapipe/ (radi i bez interneta), putanje su u odnosu na ovaj fajl.
  wasm: new URL('../assets/mediapipe/wasm', import.meta.url).href,
  lib: new URL('../assets/mediapipe/vision_bundle.mjs', import.meta.url).href,
  model: new URL('../assets/mediapipe/hand_landmarker.task', import.meta.url).href,
  pickHold: 0.7,      // koliko sekundi držiš 1, 2 ili 3 prsta da izabereš nadogradnju
  pickGrace: 0.3,    // kraće treperenje od ovoga (u sekundama) ne poništava brojanje izbora
  // Ruke: pesnica = najviše fistMax ispruženih prstiju, otvoren dlan = bar openMin.
  camera: [640, 480], // rezolucija kamere (obe ruke moraju da stanu u kadar)
  // Prepoznavanje u Web Workeru (core/hand-worker.js): ne koči frejm igre, ali ruke kasne više (slika putuje do Workera
  // i nazad, a nova se šalje tek kad stari rezultat stigne). Vuk: sa Workerom pokreti kasne, zato je isključeno.
  worker: false,
  // Gde radi model: 'GPU' (grafička) ili 'CPU' (procesor). GPU pri učitavanju par sekundi priprema šejdere i za to vreme
  // zaustavi crtanje CELE stranice (i tablu u njenom Workeru i CSS animacije), jer je grafička zauzeta. CPU se učita za tren,
  // ali je u igri mnogo sporiji (Vuk: cela igra uspori), pa ostaje GPU. Debug panel (F2) pokazuje ms po slici kamere.
  delegate: 'GPU',
  fistMax: 1,
  openMin: 4,
  // Kretanje: pravac od otvorene šake ka pesnici, uvek punom brzinom (razmak ruku ne utiče).
  lostReset: 0.3,    // ako ruke nema duže od ovoliko sekundi, filter kreće iz početka
  // Filter za podrhtavanje položaja ruku (One Euro filter, util/filter.js). Debug taster R ga uključuje/isključuje.
  // Dok ruka miruje, jako izglađuje (minCutoff), a što se brže kreće, to manje izglađuje (beta), pa nema kašnjenja.
  filter: true,
  minCutoff: 1.2,    // Hz: manje = mirnije kad ruka stoji, ali tromije
  beta: 10,          // veće = manje kašnjenja pri brzim pokretima (ali više podrhtavanja tokom njih)
  dCutoff: 1,        // Hz: izglađivanje procene brzine
  confirm: 0.12,     // koliko sekundi pokret mora da traje da bi se prihvatio (protiv treperenja)
};

// Arkadni izgled: igra se crta u malom baferu (~320x180) i uvećava celim brojem.
// Živ pod arene (gfx/floorfx.js): LED ćelije koje reaguju na igru.
export const FLOOR = {
  cell: 16,          // veličina ćelije u pikselima igre (pločica poda je 320x256, panel 64)
  waveSpeed: 260,    // brzina talasa od ubistva (svetskih jedinica u sekundi)
  waveLife: 0.55,
  waveAlpha: 0.4,
  maxWaves: 6,       // najviše talasa istovremeno
  novaLife: 1.6,     // talas supernove
  comboMax: 0.06,    // najjača providnost "disko" poda pri velikom kombou
};

export const RETRO = {
  rows: 270,         // koliko piksela igre ima kraća strana ekrana (veće = kamera dalje od karaktera)
  hudScale: 2,       // HUD se crta ovoliko puta krupnije od sveta, da ostane čitljiv
  unitsPerPx: 2,     // svetskih jedinica po pikselu igre kad je zoom 1
  charScale: 1.6,    // igrač i neprijatelji se crtaju ovoliko krupnije (samo izgled, hitboksovi i balans isti)
  statScale: 1.4,    // statistike levo gore (zdravlje, energija, gomila) su ovoliko krupnije od ostatka HUD-a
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

// Sočnost (juice): tresenje ekrana, strip reči, blic, kombo, usporenje, tragovi na podu, strip table.
// Tresenje radi kao "trauma" 0..1: udarci je dodaju, ona opada, a pomeraj ekrana je trauma² * shakeMax.
export const JUICE = {
  shakeMax: 7,        // najveće tresenje u pikselima igre (trauma 1)
  shakeDecay: 1.8,    // koliko traume nestane u sekundi
  shake: { hit: .05, bigHit: .2, kill: .1, bigKill: .4, boss: 1, hurt: .45, fire: .1, firePerMass: .0015, boom: .35, super: .85, bossIn: .6 },
  bigHit: 40,         // šteta od koje je pogodak "jak" (veća reč, jače tresenje, mali hit-stop)
  junkBlink: 12,      // koliko puta u sekundi ispaljen otpad bljesne belo
  wordGap: .06,       // najmanji razmak između dve strip reči (s)
  wordMax: 6,         // najviše reči odjednom na ekranu
  wordChance: .4,     // šansa za reč pri običnom pogotku (jaki pogoci, ubistva i eksplozije uvek)
  wordLife: .32,
  comboWindow: 1.8,   // ubistva sa manje od ovoliko sekundi razmaka se nižu u kombo
  comboMin: 3,        // kombo se prikazuje od ovoliko ubistava
  slowScale: .3,      // usporenje posle poslednjeg ubistva u talasu...
  slowTime: .7,       // ... koliko traje (s, stvarno vreme)
  squash: .14,        // koliko traje gnječenje neprijatelja pri pogotku (s)
  decals: 70,         // najviše tragova (gari i ulja) na podu
  decalLife: 16,      // sekundi pre nego što trag izbledi
  splash: 1.7,        // trajanje strip table na početku talasa (s)
  boot: 3.4,          // trajanje uvodne strip table pri pokretanju igre; posle ide sama na početnu (taster je i dalje preskače)
};
