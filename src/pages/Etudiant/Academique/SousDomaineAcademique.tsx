import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";

const libelles: Record<string, string> = {
  "chimie-generale": "Chimie générale",
  "chimie-organique": "Chimie organique",
  "chimie-minerale": "Chimie minérale",
  "chimie-analytique": "Chimie analytique",
  "biochimie": "Biochimie",
  "thermochimie": "Thermochimie",
  "nombres-et-calculs": "Nombres et calculs",
  "algebre": "Algèbre",
  "geometrie": "Géométrie",
  "analyse": "Analyse",
  "probabilites": "Probabilités",
  "statistiques": "Statistiques",
  "logique-mathematique": "Logique mathématique",
  "mathematiques-discretes": "Mathématiques discrètes",
  "mathematiques-appliquees": "Mathématiques appliquées",
};

const nomsDomaines: Record<string, string> = {
  mathematiques: "Mathématiques",
  physique: "Physique",
  chimie: "Chimie",
  informatique: "Informatique",
  langues: "Langues",
  "litterature-arts": "Littérature et arts",
  "sciences-humaines-sociales": "Sciences humaines et sociales",
  "sciences-terre": "Sciences de la Terre",
  "sciences-vie": "Sciences de la vie",
};

const formater = (texte: string) =>
  texte
    .split("-")
    .map(mot => mot.charAt(0).toUpperCase() + mot.slice(1))
    .join(" ");

const SousDomaineAcademique: React.FC = () => {
  const { domaine = "", sousDomaine = "" } = useParams();
  const navigate = useNavigate();

  const domaineNom = nomsDomaines[domaine] || formater(domaine);
  const sousDomaineNom =
    libelles[sousDomaine] || formater(sousDomaine);

  return (
    <motion.main
      className="min-h-screen px-4 py-12 flex flex-col items-center text-center"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="w-full max-w-4xl">
        <p className="text-sm text-gray-500 dark:text-gray-300 mb-4">
          CODE · Univers du savoir et des compétences
        </p>

        <h1 className="text-3xl md:text-5xl font-extrabold text-gray-900 dark:text-white">
          {sousDomaineNom}
        </h1>

        <h2 className="mt-3 text-lg md:text-xl font-semibold text-blue-600 dark:text-blue-300">
          {domaineNom}
        </h2>

        <div className="mt-10 rounded-2xl bg-white dark:bg-gray-800 shadow-lg p-6 md:p-10 text-gray-700 dark:text-gray-200">
          <div className="text-5xl mb-5">📚</div>
          <h3 className="text-xl font-bold mb-3">
            Bienvenue dans cet espace d’apprentissage
          </h3>
          <p className="leading-relaxed">
            Cet espace est consacré à {sousDomaineNom.toLowerCase()}.
            CODE organise progressivement les ressources, les cours,
            les exercices et les évaluations de ce domaine.
          </p>
          <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
            Les contenus pédagogiques spécifiques seront accessibles
            ici au fur et à mesure de leur intégration dans CODE.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <button
            onClick={() => navigate(`/domaines/academique/${domaine}`)}
            className="rounded-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold transition"
          >
            ← Retour à {domaineNom}
          </button>

          <button
            onClick={() => navigate("/domaines/academique")}
            className="rounded-full px-6 py-3 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold transition"
          >
            Domaines académiques
          </button>
        </div>
      </div>
    </motion.main>
  );
};

export default SousDomaineAcademique;
