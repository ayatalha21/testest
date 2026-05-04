export const categories = [
  {
    id: "6v6",
    name: "Football 6v6",
    tag: "Indoor · Synthétique",
    desc: "Terrains couverts à taille humaine pour des matchs intenses entre amis.",
    price: 60,
    duration: "1h",
    image: "/src/assets/cat-6v6.jpg",
  },
  {
    id: "7v7",
    name: "Football 7v7",
    tag: "Outdoor · Gazon synthétique",
    desc: "Le format club. Plus d'espace, plus de jeu, plus de spectacle.",
    price: 80,
    duration: "1h",
    image: "/src/assets/cat-7v7.jpg",
  },
  {
    id: "padel",
    name: "Padel",
    tag: "Indoor · Verre & béton",
    desc: "Le sport qui monte. Courts premium éclairés LED, raquettes dispo.",
    price: 30,
    duration: "1h30",
    image: "/src/assets/cat-padel.jpg",
  },
];

export const stats = [
  { value: 12, suffix: "", label: "Terrains" },
  { value: 18, suffix: "h/j", label: "Ouverture" },
  { value: 4200, suffix: "+", label: "Joueurs/mois" },
  { value: 98, suffix: "%", label: "Satisfaction" },
];

export const schedule = [
  { day: "Lundi", hours: "10:00 — 23:00" },
  { day: "Mardi", hours: "10:00 — 23:00" },
  { day: "Mercredi", hours: "09:00 — 23:00" },
  { day: "Jeudi", hours: "10:00 — 23:00" },
  { day: "Vendredi", hours: "10:00 — 00:00" },
  { day: "Samedi", hours: "08:00 — 00:00" },
  { day: "Dimanche", hours: "08:00 — 22:00" },
];

export const rules = [
  {
    q: "Comment fonctionne la réservation ?",
    a: "Choisissez votre catégorie, date et durée. Le système vous propose les créneaux libres en temps réel. Connexion requise pour confirmer.",
  },
  {
    q: "La règle des 3 absences",
    a: "Au-delà de 3 absences non justifiées, votre compte est temporairement blacklisté. Annuler à l'avance n'est pas une absence.",
  },
  {
    q: "Modifier ou annuler ?",
    a: "Tant que la réservation est future, vous pouvez la déplacer ou l'annuler depuis votre espace. Le créneau est libéré instantanément.",
  },
  {
    q: "Paiement",
    a: "Paiement sur place uniquement en V1. Espèces acceptées. Reçu numérique envoyé par email.",
  },
  {
    q: "Abonnement hebdomadaire ?",
    a: "Oui — créneau fixe, terrain garanti, tarif réduit. Demandez à l'accueil pour activer un abonnement.",
  },
];