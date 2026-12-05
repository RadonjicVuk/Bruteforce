# Plaćanje: revive preko Payten-a

Kad padneš, na ekranu kraja igre stoji dugme **Oživi · 99 RSD**. Posle plaćanja nastavljaš istu partiju sa pola zdravlja, 3 sekunde neranjivosti i talasom koji odbaci neprijatelje oko tebe. Gomila, talas i nadogradnje ostaju. Revive može jednom po partiji.

## Dva režima

- **Demo (podrazumevano):** dok Payten nije podešen, igra pokazuje "DEMO PLAĆANJE" prozor bez kartice i bez novca. Tako radi i artifact, jer nema server.
- **Payten:** čim server ima sve podatke iz `.env`, igra sama prelazi na pravo plaćanje (`provider: 'auto'` u `src/payments/config.js`).

## Kako teče pravo plaćanje

1. Igra pošalje `POST /api/payments/revive` našem serveru (`tools/payten.mjs`). Cenu određuje server iz `REVIVE` u `src/config.js`, pa je igrač ne može promeniti.
2. Server pozove Payten MSU API v2 sa `ACTION=SESSIONTOKEN`, `SESSIONTYPE=PAYMENTSESSION`, `MERCHANTPAYMENTID`, `AMOUNT`, `CURRENCY` i `RETURNURL`, i dobije `sessionToken`.
3. Igra otvori Payten stranicu za plaćanje u novom prozoru, pa partija ostaje živa u starom.
4. Payten vrati kupca na `/api/payments/return`. Server proveri `sdSha512` (sha512 od `merchantPaymentId|customerId|sessionToken|responseCode|random|secretKey`) i da je `responseCode` `00`.
5. Igra pita `/api/payments/status` na svake 2 sekunde i oživljava tek kad server kaže `paid`. Jedno plaćanje važi za jedan revive.

## Šta treba od tebe da bi bilo pravo

1. Merchant nalog kod Payten-a (test pa produkcija). Od njih dobijaš `MERCHANT`, `MERCHANTUSER`, `MERCHANTPASSWORD` i `secretKey` za hash.
2. Od Payten podrške potvrdi:
   - tačnu adresu hosted payment stranice za token (ide u `PAYTEN_PAY_URL`, sa `{token}`),
   - produkcijsku adresu API-ja,
   - da je valuta `RSD` dozvoljena na nalogu (u dokumentaciji primeri koriste `TRY`),
   - da li treba prijaviti `RETURNURL`.
3. Kopiraj `.env.example` u `.env` i popuni. `.env` je u `.gitignore`, pa ključevi nikad ne idu na GitHub.
4. Pokreni `npm start`. `GET /api/payments/config` tada vraća `payten`.
5. Za javnu igru treba pravi server sa HTTPS-om (statični hosting kao itch.io nema gde da drži tajne), a `PUBLIC_URL` je njegova adresa.

Pre pravog puštanja dodaj i proveru plaćanja preko Payten query API-ja, umesto da se oslanjaš samo na povratak pregledača. Payten to preporučuje. Mesto za to je ruta `return` u `tools/payten.mjs`. Spisak plaćanja je sada u memoriji servera, pa se gubi kad se server restartuje.

Dokumentacija: https://merchantsafeunipay.com/msu/api/v2/doc
