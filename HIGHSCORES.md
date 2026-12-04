# Highscore lista (Firebase)

Na kraju igre upišeš ime i skor ide na listu. Meni pokazuje top 10.
Skor je `ubistva × 10 + pređeni talasi × 250 + najveća gomila × 5`. Brojevi su u `HIGHSCORES` u `src/config.js`.

Dok Firebase nije podešen, lista se čuva samo u tvom pregledaču (localStorage), a igra to i napiše. Ako Firebase padne, igra se sama vrati na lokalnu listu.

## Podešavanje, korak po korak

1. Otvori https://console.firebase.google.com i klikni **Create a project** (npr. `magnetko`). Google Analytics ti ne treba.
2. U meniju levo: **Build → Firestore Database → Create database**. Izaberi lokaciju (npr. `eur3`) i **production mode**.
3. U Firestore otvori karticu **Rules**, zameni sve sadržajem fajla `firestore.rules` iz repoa i klikni **Publish**. Pravila dozvoljavaju čitanje i dodavanje skora, a zabranjuju izmenu i brisanje. Proveravaju i polja: ime do 10 znakova i brojevi u razumnim granicama.
4. Idi na **Project settings** (zupčanik) → **Your apps** → ikonica **</>** (Web). Daj ime aplikaciji, Hosting ne treba, i klikni **Register app**.
5. Kopiraj objekat `firebaseConfig` koji ti pokaže (apiKey, authDomain, projectId...).
6. U `src/services/firebase.config.js` zameni `null` tim objektom (primer je u `firebase.config.example.js`). Ovi podaci nisu tajni, pa smeju na GitHub. Bazu štite pravila iz koraka 3.
7. Pokreni `npm start`, odigraj partiju i upiši ime. Skor treba da se pojavi u konzoli pod **Firestore → scores**.

Pre jama: u **Project settings → App Check** možeš da uključiš zaštitu, da samo tvoja igra može da piše u bazu. Bez toga neko vešt može ručno da upiše lažan skor (u granicama iz pravila). Ako se to desi, brišeš ga iz konzole.
