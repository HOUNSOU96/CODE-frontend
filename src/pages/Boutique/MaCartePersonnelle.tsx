import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CreditCard, RefreshCw, ShieldCheck, Clock3 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import boutiqueApi from "@/services/boutiqueService";
import VisualCard, { type Card } from "@/components/boutique/VisualCard";

const MaCartePersonnelle: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadCards = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await boutiqueApi.personalCard();
      setCards(Array.isArray(response.data) ? response.data : []);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
        "Impossible de récupérer votre carte personnelle."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  const requestCard = async () => {
    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      const response = await boutiqueApi.requestPersonalCard();
      setMessage(
        response.data?.message || "Votre demande a été envoyée."
      );
      await loadCards();
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
        "Impossible d'envoyer votre demande. Réessayez."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const pending = cards.some((card) => card.status === "pending");
  const activeCards = cards.filter((card) => card.status === "active");
  const hasPendingOrActive = pending || activeCards.length > 0;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 dark:bg-slate-950">
      <div className="mx-auto max-w-3xl">

        <button
          onClick={() => navigate(-1)}
          className="mb-6 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <ArrowLeft size={18} />
          Retour
        </button>

        <section className="overflow-hidden rounded-3xl bg-white shadow-xl dark:bg-slate-900">
          <div className="bg-gradient-to-r from-emerald-800 to-emerald-600 px-6 py-10 text-white sm:px-10">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
              <CreditCard size={30} />
            </div>

            <p className="text-sm font-semibold uppercase tracking-widest text-emerald-100">
              CODE — Identité personnelle
            </p>

            <h1 className="mt-2 text-3xl font-black">
              Ma carte personnelle
            </h1>

            <p className="mt-3 max-w-xl text-sm text-emerald-50">
              Demandez votre carte personnelle CODE et retrouvez ici
              son état d'avancement.
            </p>
          </div>

          <div className="space-y-6 p-6 sm:p-10">

            <div className="rounded-2xl border border-slate-200 p-5 dark:border-slate-700">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Titulaire
              </p>
              <p className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
                {`${user?.prenom || ""} ${user?.nom || ""}`.trim() || "Mon compte CODE"}
              </p>
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </div>
            )}

            {message && (
              <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                {message}
              </div>
            )}

            {loading ? (
              <div className="flex items-center justify-center gap-3 py-10 text-slate-500">
                <RefreshCw className="animate-spin" />
                Chargement de votre carte...
              </div>
            ) : (
              <>
                {activeCards.map((card) => (
                  <VisualCard
                    key={card.id}
                    card={card}
                    kind="personnelle"
                    holderName={`${user?.prenom || ""} ${user?.nom || ""}`.trim()}
                  />
                ))}

                {cards.filter((card) => card.status !== "active").map((card) => (
                  <div
                    key={card.id}
                    className="rounded-2xl border border-slate-200 p-5 dark:border-slate-700"
                  >
                    <div className="flex items-center gap-3">
                      {card.status === "pending" ? (
                        <Clock3 className="text-amber-500" size={28} />
                      ) : (
                        <ShieldCheck className="text-slate-500" size={28} />
                      )}
                      <div>
                        <h2 className="font-bold text-slate-900 dark:text-white">
                          Carte personnelle
                        </h2>
                        <p className="text-sm text-slate-500">
                          {card.status === "pending"
                            ? "Demande en attente de validation"
                            : card.status === "rejected"
                              ? "Votre demande a été rejetée"
                              : card.status === "blocked"
                                ? "Cette carte est bloquée"
                                : `Statut : ${card.status}`}
                        </p>
                      </div>
                    </div>
                    {card.card_number && (
                      <p className="mt-4 font-mono font-bold text-slate-700 dark:text-slate-200">
                        {card.card_number}
                      </p>
                    )}
                  </div>
                ))}

                {!hasPendingOrActive && (
                  <div className="rounded-2xl bg-slate-50 p-6 text-center dark:bg-slate-800/60">
                    <CreditCard className="mx-auto mb-4 text-emerald-700" size={48} />

                    <h2 className="text-xl font-black text-slate-900 dark:text-white">
                      Créez votre carte personnelle
                    </h2>

                    <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
                      Votre demande sera transmise à l'administration CODE
                      pour validation.
                    </p>

                    <button
                      onClick={requestCard}
                      disabled={submitting}
                      className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-7 py-3 font-bold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {submitting && <RefreshCw size={18} className="animate-spin" />}
                      {submitting ? "Envoi en cours..." : "Demander ma carte personnelle"}
                    </button>
                  </div>
                )}

                <p className="text-center text-xs text-slate-400">
                  CODE — Tout ce qui est enseignable doit pouvoir trouver sa place sur CODE.
                </p>
              </>
            )}

          </div>
        </section>
      </div>
    </main>
  );
};

export default MaCartePersonnelle;
