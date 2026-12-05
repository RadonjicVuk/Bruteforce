# MAGNETKO

Ti si svemirski mistik bez oružja. Telekinezom podižeš otpad i olupine, vrtiš ih oko sebe i melješ robote koji ti priđu. Gomila je ograničena na 8 komada i ukupnu masu 32 (+3 po nivou telekineze). Desni klik (ili otvoren dlan ispred kamere) ispaljuje celu gomilu kao top.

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
| ` ili F2 | debug meni (G god, N preskoči talas, O napuni gomilu do limita, L sve nadogradnje, B bos, Z umri...) |

## Kamera

Taster F ili dugme "Kamera: ruka" u meniju. Prepoznavanje šake radi MediaPipe Hand Landmarker direktno u pregledaču, a model se učitava sa CDN-a tek kad uključiš kameru. Kamera radi samo na `localhost` ili `https`. Snimak ne izlazi iz pregledača.

## Highscore

Na kraju igre upišeš ime, a meni pokazuje top 10. Dok Firebase nije podešen, lista je samo u pregledaču. Podešavanje je u [HIGHSCORES.md](HIGHSCORES.md).
## Revive

Posle smrti možeš jednom po partiji da kupiš revive (Payten). Dok Payten nije podešen, radi demo bez pravog novca. Detalji su u [PAYMENTS.md](PAYMENTS.md).

## Sprajtovi

Igra koristi osam animiranih Star Wars neprijatelja i Anakinov sprite sheet. Vidi `SPRITES_README.txt` za redosled talasa, animacije i testiranje. `npm run sheets` sada samo proverava prisustvo PNG fajlova i ne prepisuje grafiku. U debug režimu (F2), Y poziva svih osam neprijatelja.

## Kod

Pogledaj [ARCHITECTURE.md](ARCHITECTURE.md): struktura fajlova i recepti za dodavanje neprijatelja, nadogradnji i otpada.

## Objekti i balans

Pet novih PNG ambijentalnih objekata i 24 varijante delova osam neprijatelja nalaze se u `assets/objects/`. Vidi `OBJECTS_README.md` za izvor grafike, spawn/despawn i vrednosti balansa. `npm test` pokreće automatske testove bez dodatnih paketa.
