# BRUTEFORCE: arhitektura

Igra je napisana u običnom JS-u kroz ES module. Nema build koraka ni zavisnosti, samo canvas i Web Audio.

Izgled je arkadni automat s početka 80-ih. Igra se crta u mali bafer od oko 320x180 piksela (kraća strana ekrana ima `RETRO.rows` piksela) i uvećava se **celim brojem**, pa nema polu-piksela ni zamućenja. Sprajtovi su ručno crtane pixel mreže, crtaju se 1:1 i okreću samo u koracima od 90°. Pozadina je crna, boje su iz palete ARKADA-16 (`src/data/palette.js`), a sav tekst u igri ide bitmap fontom 3x5 (`gfx/font.js`). Preko svega je CRT efekat sa jednom linijom skeniranja po pikselu igre, a uključuje se i isključuje tasterom V.

## Pravilo broj jedan

**Sadržaj ide u `src/data/`, brojevi u `src/config.js`, logika u `src/systems/`.**
Kad dodaješ novog neprijatelja, nadogradnju ili vrstu otpada, menjaš samo jedan fajl u `data/`. Sistemi ne treba da znaju za konkretne stvari po imenu.

## Struktura

```
assets/sprites/       PNG sprite sheetovi po ulozi (player.png, enemy_basic.png...); ako fajla nema, crta se iz koda
index.html            samo HTML ekrana (meni, izbor, pauza, kraj) + <script type="module">
css/style.css         izgled menija i panela
src/
  main.js             ulaz: platno, slike, kontrole, start petlje
  config.js           SVI brojevi za balans (brzine, domet, talasi, kamera...)

  core/               kostur igre, retko se menja
    state.js          deljeno stanje: G (partija), P (igrač), S (statistike), nizovi
    game.js           nova igra / start / pauza / kraj + redosled update-a
    loop.js           requestAnimationFrame, hit-stop, kamera
    input.js          tastatura i miš
    hand.js           kamera + MediaPipe: čita šaku i broji ispružene prste
    hand-worker.js    MediaPipe u Web Workeru (prepoznavanje ne blokira frejm igre)
    audio.js          sintisajzer (tone, nz)

  data/               SADRŽAJ: ovde dodaješ nove stvari
    junk.js           vrste otpada (+ pixel mreže)
    enemies.js        vrste neprijatelja (+ ponašanje, crtanje, kada dolaze)
    upgrades.js       nadogradnje (+ kuke: stats, onFire, onHit, update...)
    sounds.js         chiptune zvučni efekti
    palette.js        paleta ARKADA-16 (slovo → boja)
    player.js         pixel mreža junaka (2 frejma hoda)
    gestures.js       pokreti ruke (šaka, dlan...) i šta rade
    hitwords.js       strip reči pri pogocima (KLIK, BUM, TRAS...), pohvale za kombo, podnaslovi tabli talasa
    sheets.js         config sprite sheetova po ulozi (frejm, animacije, fps, skala, anchor)

  systems/            pravila igre
    player.js         kretanje, okretanje (nišan = pravac kretanja), okidanje
    pile.js           raspored gomile, kačenje, otpadanje, ispaljivanje
    junk.js           privlačenje magnetom, leteći otpad, novi otpad
    enemies.js        kretanje, sudar sa gomilom, razdvajanje, projektili
    combat.js         šteta, smrt, povreda igrača, eksplozije, plen
    waves.js          talasi i prelaz na izbor nadogradnje
    upgrades.js       računa statistike i poziva kuke nadogradnji
    gestures.js       pretvara ruku u pokrete, G.hold
    fx.js             čestice, prstenovi, tekst, natpisi + juice: blic, strip reči, kombo, usporenje, gar, strip table
    music.js          muzika kroz celu igru: bira pesmu iz data/music.js po stanju igre i zakazuje note na audio satu

  gfx/                samo crtanje, bez logike
    render.js         bafer ~320x180, slojevi sveta, celobrojno uvećanje
    entities.js       otpad, neprijatelj (2 frejma), igrač; okretanje u koracima od 90°
    hud.js            arkadni HUD
    font.js           bitmap font 3x5 (btext)
    sprites.js        pravi sve sprajtove na startu
    pixel.js          alati: mreža → slika, bela/otrovna verzija, pixel linije i krugovi
    ground.js         tlo, mreža tačaka, granica
    crt.js            linije skeniranja i tamne ivice
    juice.js          strip reči u oblačićima, gar na podu, blic, strip tabla talasa/bosa, uvodna tabla BRUTEFORCE
    sheets.js         učitava PNG sheetove i crta frejm animacije

  ui/screens.js       HTML ekrani (izbor nadogradnje, kraj igre)
  debug/debug.js      debug meni, lista tastera
  util/math.js        rnd, clamp, wpick...
tools/serve.mjs       lokalni server (moduli ne rade preko file://)
tools/make-sheets.mjs pravi placeholder sheetove iz pixel mreža (npm run sheets)
```

## Pokretanje

```
npm start          ili dupli klik na start.bat
```
Otvori http://localhost:5173. Za debug meni pritisni ` ili F2.

## Recepti

### Nov neprijatelj
Dodaj unos u `src/data/enemies.js`:
```js
magnetoder: { r: 16, hp: 50, s: 90, d: 12, bite: 2, c: PAL.p, c2: PAL.k, drop: 2,
  spawn: { from: 4, weight: w => 2 + w * .2 },        // od 4. talasa
  sprite: { scale: 1,                                 // 1 piksel mreže = 1 piksel igre = 2 svetske jedinice
    rows: ['....ppp', '..ppppp', '.pppwpp', 'ppppppp', 'pp.pp.p', 'ppppppp', '..p.p..', '.p...p.'],
    alt:  ['..p.p..', '...p.p.'] },                   // frejm B: zamena za poslednja 2 reda (koraci)
  behavior(e, dt, info) { /* info.d, info.nx, info.ny; promeni info.tx/ty za kretanje */ } },
```
Redovi su **leva polovina + srednja kolona**, a desna strana se pravi kao ogledalo. Slova su boje iz `palette.js`, a `.` je providno.
Bez obrisa: pozadina je crna, pa sprajt treba da bude od jarkih boja. Neka bude približno `r` piksela širok (r = poluprečnik u svetskim jedinicama).
Spawn tabela, animacija hoda, bela verzija na pogodak, zelena na otrov, sudari i plen rade sami.

### Sprite sheet za lik
Likovi koji imaju ulogu (`player`, i `role` u `data/enemies.js`: `enemy_basic` dron, `enemy_assault` strelac, `miniboss` teški mek, `boss` kolos) crtaju se iz PNG-a u `assets/sprites/` ako postoji. Ako ne postoji, crtaju se iz pixel mreže kao ranije.

1. Nacrtaj sheet: frejmovi su iste veličine i poređani u mrežu, a **svaka animacija je jedan red** (frejmovi idu s leva na desno). Lik gleda nadesno, a igra ga sama okreće. Pozadina je providna, a boje su po mogućstvu iz palete.
2. Sačuvaj ga kao `assets/sprites/<uloga>.png` (imena su u `src/data/sheets.js`).
3. U `src/data/sheets.js` podesi `frame: [širina, visina]`, `scale`, `anchor` i `anims` (`row`, `frames`, `fps`, `loop`).

Igra koristi animacije `idle`, `walk`, `attack`, `hit` i `death`. Ako neka fali, ima rezervu: walk → idle, attack → walk, hit → beli blic, death → samo čestice. Bela verzija za pogodak i zelena za otrov se prave same.
Nova uloga: dodaj unos u `SHEETS` i `role: 'ime'` neprijatelju. Placeholder sheetovi se prave sa `npm run sheets`. Ta komanda pregazi fajlove u `assets/sprites/`, pa je ne pokreći kad ubaciš svoje.
Koristi samo svoju ili slobodno licenciranu grafiku, jer igra ide na jam.

### Nov pokret ruke
Dodaj unos u `src/data/gestures.js`:
```js
{ k: 'shield', n: 'Dva prsta', d: 'Gomila se zbije u štit.', unlocked: false, hold: true,
  detect: h => h.fingers === 2,          // h = { fingers, x, y, lm } (lm = 21 tačka šake iz MediaPipe-a)
  onStart() { ... }, onHold(dt) { ... }, onEnd() { ... } },
```
Prvi otključan unos čiji `detect` vrati true postaje aktivan pokret (posle `HAND.confirm` sekundi, da ne treperi). `hold` kaže da li telekineza za to vreme vuče otpad.
`unlocked: false` je pokret koji će kasnije otključavati nadogradnja: dovoljno je da njen `onPick` nađe pokret i postavi mu `unlocked = true`.

### Nova nadogradnja
Dodaj unos u `src/data/upgrades.js`. Izaberi kuku koja ti treba:
```js
{ k: 'vampir', n: 'Vampirski magnet', d: 'Svako ubistvo leči 2 zdravlja.', max: 3,
  onHit(lv, e) { if (e.hp <= 0) P.hp = Math.min(P.mhp, P.hp + 2 * lv); } },
```
Kuke: `stats(s, lv)`, `onPick(lv)`, `update(lv, dt)`, `onFire(lv)`, `onHit(lv, e, dmg)`, `onProjectileHit(lv, it, e)`.
Nova statistika: dodaj je u `BASE_STATS`, pa je čitaj iz `S` u sistemu.
Nova kuka: pozovi `emit('imeKuke', ...)` na mestu u sistemu gde se to dešava.

### Nova vrsta otpada
Dodaj unos u `src/data/junk.js` na mesto po težini, sa pixel mrežom u `art` (oko `r` piksela širine). `mirror: true` znači da crtaš samo levu polovinu.
Za više boja dodaj `variants: ['r', 'b']` i napiši `art` kao funkciju koja od slova boje pravi redove (pogledaj `carArt`). Bela verzija za blic se pravi sama.

### Juice (sočnost)
Svi brojevi su u `JUICE` u `src/config.js` (koliko reči, kombo, usporenje, trajanje tabli). Nova strip reč: dopiši string u `src/data/hitwords.js`.
U sistemu pozovi nešto iz `systems/fx.js` (tresenja ekrana nema, izbačeno je namerno): `flash(t)`, `word(x, y, 'hit'|'big'|'kill'|'boss')` (reči samo za pogodak neprijatelja), `impact(x, y, big)`, `puff(...)`, `decal(...)`, `splash(naslov, podnaslov, 'wave'|'boss')`, `slowmo(t)`.
Pri pokretanju igra je u `app.mode = 'boot'` (uvodna tabla) dok ne istekne `JUICE.boot` ili igrač ne pritisne taster/klikne; tada `endBoot()` prikazuje meni.

### Nov zvuk
Dodaj funkciju u `src/data/sounds.js` i pozovi je sa `SFX.ime()`.

### Nova debug komanda
Dodaj red u `DEBUG_KEYS` u `src/debug/debug.js`. Panel se sam ažurira.

### Balans i izgled
Sve je u `src/config.js`: brzina, domet magneta, nosivost, ispaljivanje, talasi, kamera, a tu su i `RETRO` (koliko piksela ima ekran, svetskih jedinica po pikselu, jačina CRT linija) i `MUSIC` (jačina muzike i ubrzanje tokom talasa; same pesme su u `src/data/music.js`).

### Nova boja
Dodaj slovo u `PAL` u `src/data/palette.js`. Odmah je dostupna u svim pixel mrežama.

## Kako stanje radi

- `G`, `P`, `S` i nizovi (`junk`, `pile`, `enemies`...) iz `core/state.js` se nikad ne zamenjuju novim objektom, samo menjaju u mestu (`prune`, `length = 0`). Zato ih svaki modul bezbedno importuje.
- Otpad ima stanje `st`: 0 slobodan na zemlji, 1 na gomili, 2 leti posle ispaljivanja.
- `app.mode`: `menu`, `play`, `pick`, `pause`, `over`.
- Jedan frejm (`core/game.js → update`): igrač, gomila, otpad, neprijatelji, projektili, nadogradnje, talasi. Efekti se ažuriraju posle.
