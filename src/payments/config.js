// Podešavanja plaćanja na klijentu. Ovde NIKAD ne idu ključevi ni lozinke:
// Payten kredencijali stoje samo na serveru, u .env (vidi PAYMENTS.md i .env.example).
export const PAYMENTS = {
  // 'auto': pita server (/api/payments/config). Ako Payten nije podešen ili servera nema (artifact), ide demo.
  // 'mock': uvek demo, bez pravog novca. 'payten': uvek pravi Payten.
  provider: 'auto',
  api: '/api/payments',
  pollMs: 2000,       // koliko često pitamo server da li je plaćeno
  timeoutS: 600,      // posle ovoliko sekundi odustajemo od čekanja
};
