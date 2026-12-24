import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ShieldCheck, ShieldX, RefreshCw, CreditCard } from "lucide-react";
import api from "@/utils/axios";

type CardType = "personal" | "customer" | "business";

type VerificationResult = {
  verified: boolean;
  card_type: string;
  card_number: string;
  status: string;
  holder?: {
    name?: string;
    firstname?: string;
  };
  business?: {
    id?: number;
    slug?: string;
    name?: string;
    profession?: string;
    city?: string;
    country?: string;
  };
};

const endpoints: Record<CardType, string> = {
  personal: "personal",
  customer: "customer",
  business: "business",
};

const labels: Record<string, string> = {
  personnelle: "Carte personnelle",
  client: "Carte client",
  entreprise: "Carte professionnelle",
};

const VerificationCarte: React.FC = () => {
  const { type, cardNumber } = useParams<{
    type: string;
    cardNumber: string;
  }>();

  const navigate = useNavigate();

  const [result, setResult] = useState<VerificationResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const verify = async () => {
      setLoading(true);
      setError(false);
      setResult(null);

      if (
        !type ||
        !cardNumber ||
        !Object.prototype.hasOwnProperty.call(endpoints, type)
      ) {
        setError(true);
        setLoading(false);
        return;
      }

      try {
        const response = await api.get(
          `/api/public/card-verification/${endpoints[type as CardType]}/${encodeURIComponent(cardNumber)}`
        );

        if (!cancelled) {
          setResult(response.data);
        }
      } catch {
        if (!cancelled) {
          setError(true);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    verify();

    return () => {
      cancelled = true;
    };
  }, [type, cardNumber]);

  // Après vérification, retour obligatoire par l'accueil CODE.
  // Les cartes professionnelles et clients ouvrent ensuite
  // la vitrine publique de leur entreprise.
  // Une carte personnelle utilise uniquement la session du visiteur.

  useEffect(() => {
    if (!result?.verified) return;

    let destination:
      | { type: "personal" }
      | { type: "business"; slug: string }
      | null = null;

    if (type === "personal") {
      destination = { type: "personal" };
    } else if (
      (type === "business" || type === "customer") &&
      result.business?.slug
    ) {
      destination = {
        type: "business",
        slug: result.business.slug,
      };
    }

    if (!destination) return;

    const timer = window.setTimeout(() => {
      navigate("/", {
        replace: true,
        state: { qrFlow: destination },
      });
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [result, type, navigate]);

  const holderName = result?.holder
    ? `${result.holder.firstname || ""} ${result.holder.name || ""}`.trim()
    : "";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10 dark:bg-slate-950">
      <section className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-xl dark:bg-slate-900">
        <div className="bg-gradient-to-r from-emerald-900 to-emerald-600 px-6 py-8 text-center text-white">
          <CreditCard className="mx-auto mb-3" size={42} />
          <h1 className="text-2xl font-black">CODE</h1>
          <p className="mt-2 text-sm text-emerald-100">
            Vérification officielle d'une carte
          </p>
        </div>

        <div className="p-6 sm:p-8">
          {loading ? (
            <div className="py-10 text-center">
              <RefreshCw className="mx-auto mb-4 animate-spin text-emerald-700" size={36} />
              <p className="text-slate-600 dark:text-slate-300">
                Vérification de la carte en cours...
              </p>
            </div>
          ) : result?.verified ? (
            <div className="text-center">
              <ShieldCheck className="mx-auto mb-4 text-emerald-600" size={64} />

              <h2 className="text-2xl font-black text-emerald-700">
                CARTE AUTHENTIQUE ET ACTIVE
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Cette carte a été vérifiée auprès du système CODE.
              </p>

              <div className="mt-7 space-y-4 rounded-2xl bg-slate-50 p-5 text-left dark:bg-slate-800">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-400">
                    Type de carte
                  </p>
                  <p className="mt-1 font-bold text-slate-900 dark:text-white">
                    {labels[result.card_type] || result.card_type}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase text-slate-400">
                    Numéro de carte
                  </p>
                  <p className="mt-1 font-mono font-bold text-slate-900 dark:text-white">
                    {result.card_number}
                  </p>
                </div>

                {holderName && (
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-400">
                      Titulaire
                    </p>
                    <p className="mt-1 font-bold text-slate-900 dark:text-white">
                      {holderName}
                    </p>
                  </div>
                )}

                {result.business && (
                  <>
                    <div>
                      <p className="text-xs font-bold uppercase text-slate-400">
                        Entreprise
                      </p>
                      <p className="mt-1 font-bold text-slate-900 dark:text-white">
                        {result.business.name}
                      </p>
                    </div>

                    {result.business.profession && (
                      <div>
                        <p className="text-xs font-bold uppercase text-slate-400">
                          Profession
                        </p>
                        <p className="mt-1 text-slate-800 dark:text-slate-200">
                          {result.business.profession}
                        </p>
                      </div>
                    )}

                    {(result.business.city || result.business.country) && (
                      <div>
                        <p className="text-xs font-bold uppercase text-slate-400">
                          Localisation
                        </p>
                        <p className="mt-1 text-slate-800 dark:text-slate-200">
                          {[result.business.city, result.business.country]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      </div>
                    )}
                  </>
                )}

                <div>
                  <p className="text-xs font-bold uppercase text-slate-400">
                    Statut
                  </p>
                  <span className="mt-2 inline-block rounded-full bg-emerald-100 px-4 py-2 text-sm font-bold text-emerald-800">
                    ACTIVE
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center">
              <ShieldX className="mx-auto mb-4 text-red-600" size={64} />

              <h2 className="text-2xl font-black text-red-700">
                CARTE NON VALIDE
              </h2>

              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                Cette carte est introuvable, inactive ou ne peut pas être authentifiée par le système CODE.
              </p>
            </div>
          )}

          <div className="mt-8 border-t border-slate-200 pt-5 text-center dark:border-slate-700">
            <p className="text-xs text-slate-400">
              Vérification officielle — Écosystème CODE
            </p>
            <Link
              to="/"
              className="mt-4 inline-block rounded-xl bg-emerald-700 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-800"
            >
              Visiter CODE
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
};

export default VerificationCarte;
