/* ------------------------------------------------------------------
   Euphony settings. Edit this file to change prices, contact details
   and form delivery for the whole site.
------------------------------------------------------------------- */
window.EUPHONY = {
  // Paste a form URL here (Formspree, Basin, your own server...) and every
  // form on the site will POST to it. While it is empty, entries are only
  // kept in the visitor's own browser.
  formEndpoint: "",

  contact: {
    email: "owolabiemma15@gmail.com",
    whatsapp: "https://wa.me/2348025168334",
    instagram: "https://instagram.com"
  },

  // PLACEHOLDER PRICES: replace with your real ones.
  currency: "$",
  plans: [
    { id: "student", name: "Student deluxe", monthly: 1, yearly: 10, accounts: "1 account",
      blurb: "Everything in Individual, at a student price.",
      perks: ["No ads", "Offline Vault", "Lumi AI DJ", "Yearly student check"] },
    { id: "individual", name: "Individual deluxe", monthly: 1.5, yearly: 15, accounts: "1 account", featured: true,
      blurb: "The full soundstage for one listener.",
      perks: ["No ads", "Offline Vault", "Lumi AI DJ", "5-band equaliser"] },
    { id: "family", name: "Family exclusive", monthly: 2, yearly: 20, accounts: "Up to 6 accounts",
      blurb: "One bill, six separate libraries.",
      perks: ["Everything in Individual", "A private library each", "Shared family playlist"] }
  ],
  trialDays: 30
};
