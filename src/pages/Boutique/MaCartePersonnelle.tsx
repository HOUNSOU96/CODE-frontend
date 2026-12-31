import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, CreditCard, RefreshCw, ShieldCheck, Clock3,
  QrCode, CheckCircle2, XCircle, Smartphone, LockKeyhole
} from "lucide-react";
import QRCode from "react-qr-code";
import { useAuth } from "@/context/AuthContext";
import boutiqueApi from "@/services/boutiqueService";
import VisualCard, { type Card } from "@/components/boutique/VisualCard";

const API_URL = import.meta.env.VITE_API_URL || "https://code-backend-iuol.onrender.com";

interface QRRequest {
  id: number;
  device_label: string;
  scanned_at: string;
  expires_at: string;
}

const MaCartePersonnelle: React.FC = () => {
  const navigate = useNavigate();
  const { user, token } = useAuth();

  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [qrToken, setQrToken] = useState("");
  const [qrSeconds, setQrSeconds] = useState(0);
  const [requests, setRequests] = useState<QRRequest[]>([]);
  const [decisionId, setDecisionId] = useState<number | null>(null);

  const qrFetch = async (path: string, options: RequestInit = {}) => {
    const response = await fetch(`${API_URL}/api/auth${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.detail || "Une erreur est survenue.");
    }

    return data;
  };

  const loadCards = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await boutiqueApi.personalCard();
      setCards(Array.isArray(response.data) ? response.data : []);
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Impossible de récupérer votre carte.");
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
      setMessage(response.data?.message || "Votre demande a été envoyée.");
      await loadCards();
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Impossible d'envoyer votre demande.");
    } finally {
      setSubmitting(false);
    }
  };

  const generateQR = async () => {
    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      const data = await qrFetch("/qr-login/challenge", { method: "POST" });
      setQrToken(data.token);
      setQrSeconds(data.expires_in || 60);
      setMessage("QR généré. Scannez-le avec l'appareil souhaité.");
    } catch (err: any) {
      setError(err.message || "Impossible de générer le QR.");
    } finally {
      setSubmitting(false);
    }
  };

  const loadRequests = useCallback(async () => {
    if (!token) return;

    try {
      const data = await qrFetch("/qr-login/pending");
      setRequests(data.requests || []);
    } catch (err) {
      console.error("Actualisation des demandes QR impossible.", err);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;

    loadRequests();
    const timer = window.setInterval(loadRequests, 5000);

    return () => window.clearInterval(timer);
  }, [token, loadRequests]);

  useEffect(() => {
    if (!qrToken || qrSeconds <= 0) return;

    const timer = window.setInterval(() => {
      setQrSeconds((value) => {
        if (value <= 1) {
          setQrToken("");
          return 0;
        }
        return value - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [qrToken]);

  const decideRequest = async (id: number, approve: boolean) => {
    setDecisionId(id);
    setError("");
    setMessage("");

    try {
      const data = await qrFetch(`/qr-login/${id}/decision`, {
        method: "POST",
        body: JSON.stringify({ approve }),
      });

      setMessage(data.message || (approve ? "Connexion autorisée." : "Connexion refusée."));
      await loadRequests();
    } catch (err: any) {
      setError(err.message || "Impossible de traiter cette demande.");
    } finally {
      setDecisionId(null);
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
          <ArrowLeft size={18} /> Retour
        </button>

        <section className="overflow-hidden rounded-3xl bg-white shadow-xl dark:bg-slate-900">
          <div className="bg-gradient-to-br from-emerald-950 via-emerald-800 to-emerald-600 px-6 py-10 text-white sm:px-10">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300/40 bg-white/10 text-amber-300">
              <CreditCard size={30} />
            </div>
            <p className="text-sm font-semibold uppercase tracking-widest text-emerald-100">
              CODE — Identité personnelle
            </p>
            <h1 className="mt-2 text-3xl font-black">Ma carte personnelle</h1>
            <p className="mt-3 max-w-xl text-sm text-emerald-50">
              Gérez votre carte et sécurisez vos connexions à CODE.
            </p>
          </div>

          <div className="space-y-6 p-5 sm:p-10">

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
                  <div key={card.id} className="rounded-2xl border border-slate-200 p-5 dark:border-slate-700">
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
                  </div>
                ))}

                {!hasPendingOrActive && (
                  <div className="rounded-2xl bg-slate-50 p-6 text-center dark:bg-slate-800/60">
                    <CreditCard className="mx-auto mb-4 text-emerald-700" size={48} />
                    <h2 className="text-xl font-black text-slate-900 dark:text-white">
                      Créez votre carte personnelle
                    </h2>
                    <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                      Votre demande sera transmise à l'administration CODE pour validation.
                    </p>
                    <button
                      onClick={requestCard}
                      disabled={submitting}
                      className="mt-6 rounded-xl bg-emerald-700 px-7 py-3 font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      {submitting ? "Envoi en cours..." : "Demander ma carte personnelle"}
                    </button>
                  </div>
                )}

                {activeCards.length > 0 && (
                  <section className="overflow-hidden rounded-3xl border border-emerald-200 bg-gradient-to-br from-white to-emerald-50 shadow-sm dark:border-emerald-900 dark:from-slate-900 dark:to-emerald-950/30">
                    <div className="border-b border-emerald-100 p-5 dark:border-emerald-900">
                      <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-emerald-100 p-3 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
                          <QrCode size={25} />
                        </div>
                        <div>
                          <h2 className="text-lg font-black text-slate-900 dark:text-white">
                            Connexion sécurisée par QR CODE
                          </h2>
                          <p className="text-sm text-slate-500">
                            Autorisez les connexions depuis votre carte personnelle.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="p-5 sm:p-7">
                      {!qrToken ? (
                        <div className="text-center">
                          <LockKeyhole className="mx-auto mb-3 text-emerald-700" size={36} />
                          <p className="mb-5 text-sm text-slate-600 dark:text-slate-300">
                            Générez un QR temporaire. Il sera valable pendant 60 secondes.
                          </p>
                          <button
                            onClick={generateQR}
                            disabled={submitting}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 font-bold text-white shadow-lg transition hover:bg-emerald-800 disabled:opacity-50 sm:w-auto"
                          >
                            {submitting ? <RefreshCw className="animate-spin" /> : <QrCode />}
                            Générer mon QR de connexion
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center text-center">
                          <div className="rounded-2xl border-4 border-white bg-white p-4 shadow-lg">
                            <QRCode value={qrToken} size={220} />
                          </div>
                          <p className="mt-4 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Scannez ce code depuis votre appareil de connexion.
                          </p>
                          <div className="mt-3 flex items-center gap-2 rounded-full bg-amber-100 px-4 py-2 font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                            <Clock3 size={17} />
                            Expire dans {qrSeconds} secondes
                          </div>
                          <button
                            onClick={() => {
                              setQrToken("");
                              setQrSeconds(0);
                            }}
                            className="mt-4 text-sm font-semibold text-red-600 hover:underline"
                          >
                            Annuler ce QR
                          </button>
                        </div>
                      )}
                    </div>
                  </section>
                )}

                {activeCards.length > 0 && (
                  <section className="rounded-3xl border border-slate-200 p-5 dark:border-slate-700 sm:p-6">
                    <div className="mb-5 flex items-center justify-between gap-3">
                      <div>
                        <h2 className="flex items-center gap-2 font-black text-slate-900 dark:text-white">
                          <Smartphone className="text-emerald-700" />
                          Demandes de connexion
                        </h2>
                        <p className="mt-1 text-xs text-slate-500">
                          Actualisation automatique toutes les 5 secondes.
                        </p>
                      </div>
                      <button
                        onClick={loadRequests}
                        className="rounded-xl p-2 text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950"
                        aria-label="Actualiser les demandes"
                      >
                        <RefreshCw size={19} />
                      </button>
                    </div>

                    {requests.length === 0 ? (
                      <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500 dark:bg-slate-800">
                        Aucune demande de connexion en attente.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {requests.map((request) => (
                          <div
                            key={request.id}
                            className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900 dark:bg-amber-950/20"
                          >
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                              <div>
                                <p className="font-bold text-slate-900 dark:text-white">
                                  {request.device_label || "Appareil inconnu"}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  Demande reçue : {new Date(request.scanned_at).toLocaleString()}
                                </p>
                                <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                                  Vérifiez que vous reconnaissez cet appareil.
                                </p>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => decideRequest(request.id, true)}
                                  disabled={decisionId !== null}
                                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                                >
                                  <CheckCircle2 size={17} />
                                  Autoriser
                                </button>
                                <button
                                  onClick={() => decideRequest(request.id, false)}
                                  disabled={decisionId !== null}
                                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50"
                                >
                                  <XCircle size={17} />
                                  Refuser
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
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
