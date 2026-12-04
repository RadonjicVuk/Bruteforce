# MAGNETKO

Ti si magnet. Nemaš oružje. Sav otpad se lepi za tebe, kruži oko tebe i melje sve što ti priđe. Što je gomila veća, jači si, ali sporiji. Desni klik ispaljuje celu gomilu kao top.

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
| ` ili F2 | debug meni (G god, N preskoči talas, O +100 na gomilu, L sve nadogradnje, B bos, Z umri...) |

## Kod

Pogledaj [ARCHITECTURE.md](ARCHITECTURE.md): struktura fajlova i recepti za dodavanje neprijatelja, nadogradnji i otpada.
