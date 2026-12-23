import React, { useCallback, useEffect, useState } from "react";
import api from "../../utils/axios";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

interface SoldeCentralData {
  balance: string;
  currency: string;
  status: string;
  updated_at: string | null;
}

export default function SoldeCentral() {
  const { user } = useAuth();
  const [data, setData] = useState<SoldeCentralData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const chargerSolde = useCallback(async () => {
    if (user?.is_admin !== true) return;

    setLoading(true);
    setError("");

    try {
      const response = await api.get<SoldeCentralData>(
        "/api/admin_dashboard/solde-central"
      );

      setData(response.data);
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        "Impossible de récupérer le solde central."
      );
    } finally {
      setLoading(false);
    }
  }, [user?.is_admin]);

  useEffect(() => {
    if (user?.is_admin === true) {
      chargerSolde();
    }
  }, [chargerSolde, user?.is_admin]);

  if (user?.is_admin !== true) {
    return <Navigate to="/dashboard" replace />;
  }

  const montant = data
    ? Number(data.balance).toLocaleString("fr-FR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : "—";

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-gray-950 p-4 sm:p-8">
      <div className="max-w-4xl mx-auto">

        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Solde central CODE
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-gray-400">
              Consultation du portefeuille institutionnel.
            </p>
          </div>

          <button
            onClick={chargerSolde}
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold"
          >
            {loading ? "Actualisation..." : "Actualiser"}
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="rounded-2xl bg-white dark:bg-gray-900 border border-slate-200 dark:border-gray-800 shadow-lg p-6 sm:p-10">

          <p className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-gray-400">
            Solde du portefeuille central
          </p>

          <div className="mt-5">
            <p className="text-3xl sm:text-5xl font-extrabold text-emerald-600 break-words">
              {loading && !data ? "Chargement..." : montant}
            </p>

            {data && (
              <p className="mt-3 text-lg font-semibold text-slate-600 dark:text-gray-300">
                {data.currency}
              </p>
            )}
          </div>

          {data && (
            <div className="mt-8 pt-6 border-t border-slate-200 dark:border-gray-700 grid gap-4 sm:grid-cols-2">

              <div>
                <p className="text-sm text-slate-500 dark:text-gray-400">
                  Équivalent USD
                </p>
                <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                  {montant} USD
                </p>
                <p className="text-xs text-slate-500">
                  Base comptable : 1 CODE = 1 USD
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500 dark:text-gray-400">
                  Statut du portefeuille
                </p>
                <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                  {data.status === "active" ? "Actif" : data.status}
                </p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-sm text-slate-500 dark:text-gray-400">
                  Dernière mise à jour
                </p>
                <p className="mt-1 text-sm text-slate-900 dark:text-white">
                  {data.updated_at
                    ? new Date(data.updated_at).toLocaleString("fr-FR")
                    : "Non renseignée"}
                </p>
              </div>
            </div>
          )}
        </div>

        <p className="mt-5 text-xs text-slate-500 dark:text-gray-500">
          Montant comptable enregistré dans le portefeuille central CODE.
          Cette page est exclusivement consultative.
        </p>
      </div>
    </div>
  );
}
