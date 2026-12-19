import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../../hooks/useAuth";

import {
  GiSoccerBall,
  GiBasketballBasket,
  GiVolleyballBall,
  GiMountainClimbing,
  GiRunningShoe,
  GiJumpingRope,
  GiBodyBalance,
} from "react-icons/gi";

import {
  listerActivites,
  type ElementCatalogue,
} from "@/services/matieresService";

// Présentation visuelle conservée dans le frontend.
// Les identifiants correspondent au catalogue backend,
// sauf routeId qui préserve certaines anciennes routes.
const presentationEPS: Record<
  string,
  {
    icon: React.ElementType;
    color: string;
    label?: string;
    routeId?: string;
  }
> = {
  gymnastique: {
    icon: GiBodyBalance,
    color: "text-blue-600",
  },
  enchainement: {
    icon: GiBodyBalance,
    color: "text-red-600",
    label: "Enchaînement",
  },
  grimper: {
    icon: GiMountainClimbing,
    color: "text-green-600",
  },
  sautenlongueur: {
    icon: GiJumpingRope,
    color: "text-purple-600",
  },
  sautenhauteur: {
    icon: GiJumpingRope,
    color: "text-pink-600",
  },
  triplesaut: {
    icon: GiJumpingRope,
    color: "text-yellow-600",
  },
  football: {
    icon: GiSoccerBall,
    color: "text-orange-600",
  },
  basketball: {
    icon: GiBasketballBasket,
    color: "text-indigo-600",
  },
  volleyball: {
    icon: GiVolleyballBall,
    color: "text-teal-600",
    routeId: "voleyball",
  },
  course: {
    icon: GiRunningShoe,
    color: "text-red-400",
  },
  coursehaies: {
    icon: GiRunningShoe,
    color: "text-blue-400",
  },
  corde: {
    icon: GiJumpingRope,
    color: "text-yellow-400",
  },
};

const Matiere: React.FC = () => {
  const { loading } = useAuth();
  const navigate = useNavigate();

  const [activites, setActivites] = useState<ElementCatalogue[]>([]);
  const [chargementCatalogue, setChargementCatalogue] = useState(true);
  const [erreurCatalogue, setErreurCatalogue] = useState("");

  useEffect(() => {
    let actif = true;

    const chargerActivites = async () => {
      try {
        setChargementCatalogue(true);
        setErreurCatalogue("");

        const donnees = await listerActivites("eps");

        if (actif) {
          setActivites(donnees);
        }
      } catch (error) {
        console.error("Erreur de chargement du catalogue EPS :", error);

        if (actif) {
          setErreurCatalogue(
            "Impossible de charger les activités. Vérifiez votre connexion et réessayez."
          );
        }
      } finally {
        if (actif) {
          setChargementCatalogue(false);
        }
      }
    };

    chargerActivites();

    return () => {
      actif = false;
    };
  }, []);

  if (loading || chargementCatalogue) {
    return <div>Chargement...</div>;
  }

  const cardStyle =
    "flex flex-col items-center justify-center gap-3 bg-white/90 dark:bg-gray-700 shadow-lg rounded-xl p-4 text-center hover:bg-blue-100 dark:hover:bg-blue-900 transition text-sm sm:text-base font-semibold text-gray-800 dark:text-white cursor-pointer";

  const handleChoice = (matiere: string) => {
    const presentation = presentationEPS[matiere];

    if (!presentation) return;

    navigate(`/home/home${presentation.routeId || matiere}`);
  };

  if (erreurCatalogue) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 text-white">
        <p className="text-center mb-6">{erreurCatalogue}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-6 py-3 bg-white/80 dark:bg-gray-600 hover:bg-white dark:hover:bg-gray-500 rounded-full text-sm text-gray-800 dark:text-white transition font-medium"
        >
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <motion.div
      className="min-h-screen flex flex-col items-center justify-center px-4 text-white z-20"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -30 }}
      transition={{ duration: 0.5 }}
    >
      <h1 className="text-3xl font-bold text-center mb-10 text-white">
        CHOISISSEZ UNE ACTIVITÉ
      </h1>

      <div className="flex flex-wrap justify-center gap-6 max-w-5xl">
        {activites.map((m) => {
          const presentation = presentationEPS[m.id];

          // Une activité sans présentation visuelle n'est pas
          // affichée avant que son apparence soit définie.
          if (!presentation) return null;

          const Icon = presentation.icon;

          return (
            <div key={m.id} className="w-36 h-36 perspective">
              <motion.div
                className="card-3d w-full h-full rounded-xl"
                animate={{ rotateY: [0, 360] }}
                transition={{
                  duration: 6,
                  repeat: Infinity,
                  repeatDelay: 10,
                  ease: "easeInOut",
                }}
                onClick={() => handleChoice(m.id)}
              >
                <div className={`${cardStyle} card-face`}>
                  <Icon className={`text-5xl mb-2 ${presentation.color}`} />
                  {presentation.label || m.label}
                </div>

                <div
                  className="card-face card-back bg-cover bg-center rounded-xl shadow-lg"
                  style={{ backgroundImage: "url('/coin.svg')" }}
                ></div>
              </motion.div>
            </div>
          );
        })}
      </div>

      <button
        onClick={() => navigate("/matiere")}
        className="mt-12 px-6 py-3 bg-white/80 dark:bg-gray-600 hover:bg-white dark:hover:bg-gray-500 rounded-full text-sm text-gray-800 dark:text-white transition font-medium"
      >
        ⬅️ Changer de matière
      </button>

      <style>{`
        .perspective { perspective: 1000px; }
        .card-3d { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; }
        .card-face { position: absolute; width: 100%; height: 100%; backface-visibility: hidden; border-radius: 1rem; padding: 10px; }
        .card-back { transform: rotateY(180deg); }
      `}</style>
    </motion.div>
  );
};

export default Matiere;
