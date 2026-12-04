# MAGNETKO: arhitektura

Igra je napisana u običnom JS-u kroz ES module. Nema build koraka ni zavisnosti, samo canvas i Web Audio.

Izgled je retro pixel art. Svet se crta u mali bafer, gde je 1 piksel igre = `RETRO.pixel` piksela ekrana, i onda se uvećava bez zamućenja. Sve boje su iz palete MAGNETKO-16 (`src/data/palette.js`). Preko svega ide CRT efekat sa linijama skeniranja, koji se uključuje i isključuje tasterom V.

## Pravilo broj jedan

**Sadržaj ide u `src/data/`, brojevi u `src/config.js`, logika u `src/systems/`.**
Kad dodaješ novog neprijatelja, nadogradnju ili vrstu otpada, menjaš samo jedan fajl u `data/`. Sistemi ne treba da znaju za konkretne stvari po imenu.

## Struktura

```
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
    audio.js          sintisajzer (tone, nz)

  data/               SADRŽAJ: ovde dodaješ nove stvari
    junk.js           vrste otpada (+ kako se crtaju)
    enemies.js        vrste neprijatelja (+ ponašanje, crtanje, kada dolaze)
    upgrades.js       nadogradnje (+ kuke: stats, onFire, onHit, update...)
    sounds.js         chiptune zvučni efekti
    palette.js        paleta MAGNETKO-16 (slovo → boja)
    player.js         pixel mreža magneta

  systems/            pravila igre
    player.js         kretanje, nišan, okidanje
    pile.js           raspored gomile, kačenje, otpadanje, ispaljivanje
    junk.js           privlačenje magnetom, leteći otpad, novi otpad
    enemies.js        kretanje, sudar sa gomilom, razdvajanje, projektili
    combat.js         šteta, smrt, povreda igrača, eksplozije, plen
    waves.js          talasi i prelaz na izbor nadogradnje
    upgrades.js       računa statistike i poziva kuke nadogradnji
    fx.js             čestice, prstenovi, tekst, tresenje, natpisi
    music.js          bas ritam koji ubrzava sa brojem neprijatelja

  gfx/                samo crtanje, bez logike
    render.js         bafer niske rezolucije, slojevi sveta, uvećanje
    entities.js       otpad, neprijatelj (2 frejma + zenice), igrač
    hud.js            arkadni HUD pixel fontom
    sprites.js        pravi sve sprajtove na startu
    pixel.js          alati: mreža → slika, svođenje na paletu, obris, pixel tekst/linije/krugovi
    ground.js         tlo, mreža tačaka, granica
    crt.js            linije skeniranja i tamne ivice

  ui/screens.js       HTML ekrani (izbor nadogradnje, kraj igre)
  debug/debug.js      debug meni, lista tastera
  util/               math.js (rnd, clamp, wpick), canvas.js (pomoć za crtanje)
tools/serve.mjs       lokalni server (moduli ne rade preko file://)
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
  sprite: { scale: 2, eyes: [[3, 3]],                 // 1 piksel = 2 svetske jedinice
    rows: ['....kkk', '..kkppp', '.kppppp', '.kpwwpp', 'kppwwpp', 'kpppppp', '.kppppp', '..kkkkk', '..k.k..', '.k...k.'],
    alt:  ['...k.k.', '...k.k.'] },                   // frejm B: zamena za poslednja 2 reda
  behavior(e, dt, info) { /* info.d, info.nx, info.ny; promeni info.tx/ty za kretanje */ } },
```
Redovi su **leva polovina + srednja kolona**, a desna strana se pravi kao ogledalo. Slova su boje iz `palette.js`, a `.` je providno.
`eyes` je gornji levi ugao belog oka 2x2. Igra sama crta zenice koje gledaju ka igraču.
Spawn tabela, animacija hoda, bela verzija na pogodak, zelena na otrov, sudari i plen rade sami.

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
Dodaj unos u `src/data/junk.js` na mesto po težini, sa funkcijom `draw(g, r)`. Crtaš običnim canvas komandama, a sprite se sam pikselizuje: svede se na paletu i dobije crni obris.
Za više boja dodaj `variants: ['#...', '#...']`, pa `draw(g, r, boja)`.

### Nov zvuk
Dodaj funkciju u `src/data/sounds.js` i pozovi je sa `SFX.ime()`.

### Nova debug komanda
Dodaj red u `DEBUG_KEYS` u `src/debug/debug.js`. Panel se sam ažurira.

### Balans i izgled
Sve je u `src/config.js`: brzina, domet magneta, nosivost, ispaljivanje, talasi, kamera, a tu su i `RETRO` (veličina piksela, jačina CRT linija) i `MUSIC` (note i tempo bas ritma).

### Nova boja
Dodaj slovo u `PAL` u `src/data/palette.js`. Odmah je dostupna u pixel mrežama, a otpad se automatski svodi i na nju.

## Kako stanje radi

- `G`, `P`, `S` i nizovi (`junk`, `pile`, `enemies`...) iz `core/state.js` se nikad ne zamenjuju novim objektom, samo menjaju u mestu (`prune`, `length = 0`). Zato ih svaki modul bezbedno importuje.
- Otpad ima stanje `st`: 0 slobodan na zemlji, 1 na gomili, 2 leti posle ispaljivanja.
- `app.mode`: `menu`, `play`, `pick`, `pause`, `over`.
- Jedan frejm (`core/game.js → update`): igrač, gomila, otpad, neprijatelji, projektili, nadogradnje, talasi. Efekti se ažuriraju posle.
