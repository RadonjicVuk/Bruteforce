# MAGNETKO

Ti si svemirski mistik bez oružja. Telekinezom podižeš otpad i olupine, vrtiš ih oko sebe i melješ robote koji ti priđu. Što je gomila veća, jači si, ali sporiji. Desni klik (ili otvoren dlan ispred kamere) ispaljuje celu gomilu kao top.

Gamejam prototip, napravljen za 48 sati. Izgleda kao automat s početka 80-ih: 320x180 piksela, crna pozadina, jarke boje, chiptune zvuk i CRT ekran.

## Pokretanje

```
npm start
```
Može i dupli klik na `start.bat`. Igra se otvara na http://localhost:5173. Treba samo Node, bez `npm install`.

## Kontrole

| Taster | Šta radi |
|---|---|
| WASD / strelice | kretanje |
| Desni klik / Space / E | ispali sve što nosiš |
| Esc / P | pauza |
| M | zvuk |
| V | CRT efekat |
| F | kamera: upravljanje rukom (stisnuta šaka drži otpad, otvoren dlan ga pušta da odleti tamo gde je ruka) |
| ` ili F2 | debug meni (G god, N preskoči talas, O +100 na gomilu, L sve nadogradnje, B bos, Z umri...) |

## Kamera

Taster F ili dugme "Kamera: ruka" u meniju. Prepoznavanje šake radi MediaPipe Hand Landmarker direktno u pregledaču, a model se učitava sa CDN-a tek kad uključiš kameru. Kamera radi samo na `localhost` ili `https`. Snimak ne izlazi iz pregledača.

## Sprajtovi

Likovi mogu da se crtaju iz PNG sprite sheetova u `assets/sprites/` (idle, walk, attack, hit, death). Ako fajla nema, igra crta iz koda. Uputstvo je u ARCHITECTURE.md ("Sprite sheet za lik"), a placeholder sheetovi se prave sa `npm run sheets`.

## Kod

Pogledaj [ARCHITECTURE.md](ARCHITECTURE.md): struktura fajlova i recepti za dodavanje neprijatelja, nadogradnji i otpada.
