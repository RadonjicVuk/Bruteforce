# Hostovanje igre sa Payten plaćanjem

Igra nije samo statična stranica. `tools/serve.mjs` je Node server koji služi igru i API prodavnice (`/api/shop/*`).
Taj server razgovara sa Payten-om i u tom razgovoru koristi šifru naloga. Zato:

- **GitHub Pages, Netlify (statički), itch.io i slično NE mogu.** Tamo nema servera, pa bi šifra morala u pregledač, a to znači da je javna.
  Payten to i ne dozvoljava: nema CORS, prihvata samo poziv od servera ka serveru.
- Potreban je hosting koji pokreće **Node 20+** (najbolje 22 ili 24) i daje **HTTPS** adresu.

## Gde su tajni podaci i zašto nisu javni

| Šta | Gde stoji | Zašto ga niko ne vidi |
|---|---|---|
| MERCHANT, MERCHANTUSER, MERCHANTPASSWORD | lokalno `.env`, na hostingu promenljive okruženja | `.env` je u `.gitignore`; server ih šalje samo Payten-u, nikad pregledaču |
| `CitMit-Hackaton.pdf` (šifre, test kartica) | samo na tvom računaru | `*.pdf` je u `.gitignore` |
| Kupovine (`.data/purchases.json`) | na serveru | `.data/` je u `.gitignore` |

Server pregledaču daje **samo** `index.html`, `src/`, `css/` i `assets/`. Sve ostalo vraća 404: `/.env`, `/.data/...`,
PDF-ove, `tools/`, `.git/`, `package.json`, kao i pokušaje tipa `/src/../.env`. Proveri posle deploy-a (dole).

Pregledač nikad ne vidi ni karticu. Igrač je unosi na Payten-ovoj stranici, a server posle pita Payten (QUERYTRANSACTION) da li je plaćeno.
Cenu određuje server iz `data/maps.js` i `data/skins.js`, ne pregledač.

## Promenljive okruženja na hostingu

| Promenljiva | Vrednost |
|---|---|
| `PAYTEN_MERCHANT` | ime naloga (iz PDF-a: MERCHANTNAME) |
| `PAYTEN_MERCHANT_USER` | API korisnik (MERCHANTUSERNAME) |
| `PAYTEN_MERCHANT_PASSWORD` | API šifra (MERCHANTPASSWORD) |
| `PAYTEN_API_URL` | `https://entegrasyon.asseco-see.com.tr/msu/api/v2` (test) |
| `PAYTEN_PAY_URL` | `https://entegrasyon.asseco-see.com.tr/chipcard/pay3d/{token}` (test) |
| `PUBLIC_URL` | javna adresa igre, `https://bruteforce.page` (bez `/` na kraju). Payten vraća igrača na `PUBLIC_URL/api/shop/return` |
| `HOST` | `0.0.0.0` |
| `DATA_DIR` | fascikla na trajnom disku, npr. `/var/data` (ako hosting ima disk) |

`PORT` hosting obično postavlja sam. Za produkciju Payten daje druge adrese za `PAYTEN_API_URL` i `PAYTEN_PAY_URL` i drugi nalog.

## Opcija A: Render.com (najlakše)

1. Repo na GitHub-u (privatni je bolji). Pre push-a: `git status` ne sme da pokaže `.env`, `.data/` ni PDF.
2. Na render.com: **New → Web Service**, poveži repo.
3. Podešavanja: Runtime **Node**, Build command prazno (ili `true`), Start command `node tools/serve.mjs`.
4. **Environment**: unesi promenljive iz tabele iznad. Šifra ide samo ovde, ne u kod.
   `PUBLIC_URL=https://bruteforce.page` (domen je povezan preko Render Custom Domains). Bez njega server koristi Render-ovu adresu `*.onrender.com`, pa bi Payten vraćao igrača tamo.
5. Kupovine se čuvaju u fajlu. Na besplatnom planu disk se briše pri svakom deploy-u i restartu, pa kupljeni artikli nestanu sa servera
   (igrač ih i dalje ima u svom pregledaču). Ako to smeta: plaćeni plan + **Disk** montiran na `/var/data` i `DATA_DIR=/var/data`.
6. Besplatan servis "zaspi" posle neaktivnosti: prvo otvaranje traje ~30 s.

Railway i Fly.io rade na isti način: start komanda, promenljive okruženja i volume za `DATA_DIR`.

## Opcija B: sopstveni server (VPS)

1. Na serveru: Node 22+, `git clone` repoa.
2. Tajne u `.env` pored koda (kopija `.env.example`), dozvole samo za tvog korisnika: `chmod 600 .env`.
   Dodaj `HOST=127.0.0.1` (server ostaje iza proksija) i `PUBLIC_URL=https://tvoj-domen.rs`.
3. Pokretanje kao servis (systemd ili `pm2 start tools/serve.mjs --name bruteforce`).
4. HTTPS ispred servera, npr. Caddy (sam pribavi sertifikat). `/etc/caddy/Caddyfile`:
   ```
   tvoj-domen.rs {
       reverse_proxy 127.0.0.1:5173
   }
   ```

## Provera posle deploy-a

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://ADRESA/.env               # mora 404
curl -s -o /dev/null -w "%{http_code}\n" https://ADRESA/CitMit-Hackaton.pdf # mora 404
curl -s -o /dev/null -w "%{http_code}\n" https://ADRESA/.data/purchases.json # mora 404
curl -s https://ADRESA/api/shop/config   # {"provider":"payten",...}; "demo" znači da promenljive nisu podešene
```

Zatim u igri: **Prodavnica → Kupi**. Otvara se Payten strana sa tačnim iznosom.
Test kartica je u PDF-u (ne prepisuj je u repo). Posle plaćanja Payten te vraća u prodavnicu sa porukom.

## Ako je nešto procurelo

Ako šifra ikad završi u commitu ili na javnoj adresi, brisanje fajla nije dovoljno: ostaje u git istoriji i kešu.
Traži od Payten podrške (rs.support.msu@payten.com) novu šifru za API korisnika.

## Napomena za javnu predaju

Sprajtovi junaka i neprijatelja su iz Star Wars Ep. III (GBA), bez licence (`assets/sprites/CREDITS.txt`).
Za javnu adresu ih treba zameniti.
