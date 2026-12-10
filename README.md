# BRUTEFORCE

**Igraš rukama. Bez kontrolera, bez tastature: samo kamera i tvoje dve šake.**

🎮 Igraj odmah: **[bruteforce.page](https://bruteforce.page)**

🏆 **Pobednik GDG hakatona** (48h gamejam, decembar 2026)

![BRUTEFORCE gameplay](game_loop.gif)

---

## O igri

Nemaš oružje. Imaš silu.

Telekinezom vučeš otpad i olupine sa poda hangara, a oni se slažu u gomilu koja se vrti oko tebe. Gomila ti je oklop dok te štiti i malj dok njome udaraš robote. Kad se nakupi dovoljno, otvoriš šake i cela gomila odleti kao topovsko đule.

Talasi droida postaju sve gušći, posle svakog talasa biraš jednu od tri nadogradnje, a svaki peti talas dolazi bos: **Hailfire droid**, rival koji skuplja otpad isto kao ti, otima ti komade sa gomile i gađa te njima. Ko jače vuče, njegov je metal.

Igra izgleda kao arkadni automat s početka 80-ih: 320x180 piksela, jarke boje, chiptune muzika i CRT ekran.

## Kontrole rukama

Igra prati **obe ruke** preko kamere. Slika sa kamere se nikad ne prikazuje i ne napušta tvoj pregledač: u uglu ekrana vidiš samo dve pikselizovane rukavice koje ponavljaju tvoje pokrete.

| Pokret | Šta radi |
|---|---|
| ✊ + ✋ pesnica i otvoren dlan | kretanje u pravcu od dlana ka pesnici, telekineza skuplja otpad |
| ✋ + ✋ otvoriš i pesnicu | ispaljuješ celu gomilu u pravcu kretanja |
| 👉 "pištolj" (palac i kažiprst gore) | blaster puca u pravcu u kom gledaš (može i umesto pesnice dok hodaš) |
| ✊ + ✊ dve pesnice | **SUPERNOVA** kad je energija puna |
| 1, 2 ili 3 prsta | izbor nadogradnje posle talasa |

Kamera se uključuje tasterom **F** ili dugmetom **Kamera** u meniju.

## Kontrole tastaturom

Ako nemaš kameru, sve radi i sa tastature:

| Taster | Šta radi |
|---|---|
| WASD / strelice | kretanje |
| Desni klik / Space / E | ispali gomilu |
| X (drži) | blaster |
| Q | supernova |
| 1 / 2 / 3 | izbor nadogradnje |
| Esc / P | pauza |
| M | zvuk |
| V | CRT efekat |
| F | kamera |

## Nadogradnje

Devet kartica, svaka do nivoa 3. Treći nivo je **evolucija** koja menja način igre, ne samo brojeve.

Veći magnet · Brža vrtnja · Čvršći oklop · Jači hitac · Otpad se vraća · Otpad eksplodira · Pametni blaster · Jača supernova · Otpad leči

## Prodavnica

Mape (Neon hangar, OTP zona, Payten zona) i izgledi junaka (Sit, Zlatni, Otrovni, Ledeni) mogu da se kupe pravim plaćanjem preko **Payten** platnog prometa (test okruženje). Cenu uvek određuje server, a kartica se unosi samo na Payten-ovoj stranici. Bez podešenih ključeva prodavnica radi u demo režimu.

## Pokretanje lokalno

Treba samo **Node 22+**. Nema `npm install`, nema build koraka.

```
npm start
```

Ili dupli klik na `start.bat`. Igra se otvara na http://localhost:5173.

Kamera radi samo na `localhost` ili preko `https`. MediaPipe biblioteka i model su u `assets/mediapipe/`, pa prepoznavanje ruku radi i bez interneta.

Za plaćanje kopiraj `.env.example` u `.env` i popuni Payten podatke. Hostovanje je opisano u [HOSTING.md](HOSTING.md).

## Tehnologija

- Čist JavaScript (ES moduli), Canvas 2D i Web Audio, bez ijedne zavisnosti
- **MediaPipe Hand Landmarker** za praćenje obe šake, u zasebnom Web Worker-u da ne koči igru
- Node server (`tools/serve.mjs`) koji služi igru i API prodavnice
- Hostovano na Render-u, domen [bruteforce.page](https://bruteforce.page)

Struktura koda i recepti za dodavanje neprijatelja, nadogradnji i otpada su u [ARCHITECTURE.md](ARCHITECTURE.md).

## Za programere

```
npm test          # automatski testovi simulacije, bez dodatnih paketa
npm run balance   # bot igra bez ekrana i meri tempo igre
```

U igri ` ili F2 otvara debug meni (G god mod, N preskoči talas, Y svih 8 neprijatelja, B bos, L sve nadogradnje, O napuni gomilu).

## Zasluge

- **Sprajtovi junaka i neprijatelja nisu naši.** Preuzeti su iz igre *Star Wars Episode III: Revenge of the Sith* (Game Boy Advance) sa [spritedatabase.net](https://spritedatabase.net) (ripovali Grim i United_Snakes53). Prava pripadaju vlasnicima igre. Korišćeni su samo za gamejam prototip, bez licence. Detalji u [IZVORI.txt](IZVORI.txt) i `assets/sprites/CREDITS.txt`.
- Muzika je originalna chiptune pravljena u kodu.
- Fontovi: Press Start 2P, VT323 i Tiny5 (Google Fonts, SIL Open Font License).
- Prepoznavanje ruku: Google MediaPipe (Apache 2.0).
