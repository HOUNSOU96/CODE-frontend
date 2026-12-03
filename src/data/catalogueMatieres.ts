export type MatiereCODE = {
  id: string;
  label: string;
  categorie: string;
};

export const CATALOGUE_MATIERES: MatiereCODE[] = [
  { id: "maths", label: "Mathématiques", categorie: "Sciences" },
  { id: "physique", label: "Physique", categorie: "PCT" },
  { id: "chimie", label: "Chimie", categorie: "PCT" },
  { id: "technologie", label: "Technologie", categorie: "PCT" },
  { id: "svt", label: "Sciences de la Vie et de la Terre", categorie: "Sciences" },
  { id: "philosophie", label: "Philosophie", categorie: "Sciences humaines" },
  { id: "intelligenceartificielle", label: "Intelligence artificielle", categorie: "Informatique" },

  { id: "fon", label: "Fon", categorie: "Langues" },
  { id: "francais", label: "Français", categorie: "Langues" },
  { id: "anglais", label: "Anglais", categorie: "Langues" },
  { id: "allemand", label: "Allemand", categorie: "Langues" },
  { id: "espagnole", label: "Espagnol", categorie: "Langues" },
  { id: "chinois", label: "Chinois", categorie: "Langues" },

  { id: "htmlcss", label: "HTML et CSS", categorie: "Informatique" },
  { id: "python", label: "Python", categorie: "Informatique" },
  { id: "javascript", label: "JavaScript", categorie: "Informatique" },
  { id: "langager", label: "Langage R", categorie: "Informatique" },
  { id: "langagec", label: "Langage C", categorie: "Informatique" },
  { id: "langagecplusplus", label: "C++", categorie: "Informatique" },

  { id: "histoirebenin", label: "Histoire du Bénin", categorie: "Histoire" },
  { id: "histoirefrance", label: "Histoire de la France", categorie: "Histoire" },
  { id: "histoireetatsunis", label: "Histoire des États-Unis", categorie: "Histoire" },
  { id: "histoirerussie", label: "Histoire de la Russie", categorie: "Histoire" },
  { id: "histoirejapon", label: "Histoire du Japon", categorie: "Histoire" },
  { id: "histoirechine", label: "Histoire de la Chine", categorie: "Histoire" },
  { id: "histoireinde", label: "Histoire de l'Inde", categorie: "Histoire" },
  { id: "histoireurss", label: "Histoire de l'URSS", categorie: "Histoire" },
  { id: "histoireafrique", label: "Histoire de l'Afrique", categorie: "Histoire" },
  { id: "histoireamerique", label: "Histoire de l'Amérique", categorie: "Histoire" },
  { id: "histoireasie", label: "Histoire de l'Asie", categorie: "Histoire" },

  { id: "geographiebenin", label: "Géographie du Bénin", categorie: "Géographie" },
  { id: "geographiefrance", label: "Géographie de la France", categorie: "Géographie" },
  { id: "geographieetatsunis", label: "Géographie des États-Unis", categorie: "Géographie" },
  { id: "geographierussie", label: "Géographie de la Russie", categorie: "Géographie" },
  { id: "geographiejapon", label: "Géographie du Japon", categorie: "Géographie" },
  { id: "geographiechine", label: "Géographie de la Chine", categorie: "Géographie" },
  { id: "geographieinde", label: "Géographie de l'Inde", categorie: "Géographie" },
  { id: "geographieurss", label: "Géographie de l'URSS", categorie: "Géographie" },
  { id: "geographieafrique", label: "Géographie de l'Afrique", categorie: "Géographie" },
  { id: "geographieamerique", label: "Géographie de l'Amérique", categorie: "Géographie" },
  { id: "geographieasie", label: "Géographie de l'Asie", categorie: "Géographie" },

  { id: "piano", label: "Piano", categorie: "Musique" },
  { id: "guitare", label: "Guitare", categorie: "Musique" },
  { id: "batterie", label: "Batterie", categorie: "Musique" },
  { id: "fanfare", label: "Fanfare", categorie: "Musique" },
  { id: "trompette", label: "Trompette", categorie: "Musique" },
  { id: "chant", label: "Chant", categorie: "Musique" },

  { id: "gymnastique", label: "Gymnastique", categorie: "EPS" },
  { id: "enchainement", label: "Enchaînements", categorie: "EPS" },
  { id: "grimper", label: "Grimper", categorie: "EPS" },
  { id: "sautenlongueur", label: "Saut en longueur", categorie: "EPS" },
  { id: "sautenhauteur", label: "Saut en hauteur", categorie: "EPS" },
  { id: "triplesaut", label: "Triple saut", categorie: "EPS" },
  { id: "football", label: "Football", categorie: "EPS" },
  { id: "basketball", label: "Basketball", categorie: "EPS" },
  { id: "volleyball", label: "Volleyball", categorie: "EPS" },

  { id: "jeux", label: "Jeux", categorie: "Divertissement" },
  { id: "bricolage", label: "Bricolage", categorie: "Divertissement" },
  { id: "proverbesetvertus", label: "Proverbes et vertus", categorie: "Divertissement" },
  { id: "libertefinanciere", label: "Liberté financière", categorie: "Divertissement" },
  { id: "trading", label: "Trading", categorie: "Divertissement" },
  { id: "1xbet", label: "1xBet", categorie: "Divertissement" },
];
