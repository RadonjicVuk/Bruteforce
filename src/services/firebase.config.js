// Firebase podaci za highscore listu. Dok je null, skorovi se čuvaju samo u ovom pregledaču (localStorage).
// Kako da ih dobiješ: HIGHSCORES.md. Ovo nisu tajni ključevi (Firebase ih ionako šalje u pregledač),
// a bazu štite pravila iz firestore.rules.
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyD5kaQMeXPbXRDFhNw62k8Flm6swmVoPDc",

  authDomain: "vader-surviver.firebaseapp.com",

  projectId: "vader-surviver",

  storageBucket: "vader-surviver.firebasestorage.app",

  messagingSenderId: "945846386350",

  appId: "1:945846386350:web:86f9c7624fd2a82dee373f",

  measurementId: "G-TDKFMRPNL0"
};
