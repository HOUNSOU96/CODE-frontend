import React, { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import api from "@/utils/axios";

type Filtres = { matieres: string[]; niveaux: string[]; series: string[]; sous_series: string[] };
type Source = "banque" | "remediations";
type Editeur = {
  titre: string;
  valeur: string;
  action: (data: any) => Promise<any>;
};

const bouton = "rounded-lg px-3 py-2 text-sm font-semibold";
const champ = "mt-1 w-full rounded-lg border border-gray-300 p-3 text-sm";

const GestionQuestions: React.FC = () => {
  const { user, token } = useAuth();

  // L'administrateur bénéficie d'un accès prioritaire.
  // L'enseignant doit satisfaire toutes les conditions.
  const peutGerer = Boolean(
    user && (
      user.is_admin === true ||
      (
        user.enseignant === true &&
        user.enseignant_actif === true &&
        user.is_verified === true &&
        user.is_active === true &&
        user.is_blocked !== true
      )
    )
  );

  const [filtres, setFiltres] = useState<Filtres>({ matieres: [], niveaux: [], series: [], sous_series: [] });
  const [matiere, setMatiere] = useState("");
  const [niveau, setNiveau] = useState("");
  const [serie, setSerie] = useState("");
  const [sousSerie, setSousSerie] = useState("");
  const [source, setSource] = useState<Source>("banque");
  const [recherche, setRecherche] = useState("");
  const [resultats, setResultats] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");
  const [editeur, setEditeur] = useState<Editeur | null>(null);
  const [jsonSaisi, setJsonSaisi] = useState("");
  const [enregistrement, setEnregistrement] = useState(false);

  const chargerFiltres = useCallback(async () => {
    const { data } = await api.get("/api/gestion-questions/filtres");
    setFiltres(data);
    setMatiere((ancien) =>
      data.matieres?.includes(ancien) ? ancien : (data.matieres?.[0] || "")
    );
    setNiveau((ancien) =>
      data.niveaux?.includes(ancien) ? ancien : (data.niveaux?.[0] || "")
    );
    setSousSerie((ancien) =>
      data.sous_series?.includes(ancien) ? ancien : ""
    );
  }, []);

  const chargerQuestions = useCallback(async () => {
    if (!peutGerer || !matiere || !niveau) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setErreur("");
      const { data } = await api.get("/api/gestion-questions/questions", {
        params: { source, matiere, niveau, serie: serie || undefined, sous_serie: sousSerie || undefined, recherche: recherche.trim() || undefined },
      });
      setResultats(data.resultats || []);
      setTotal(data.total || 0);
    } catch (e: any) {
      setErreur(e.response?.data?.detail || "Impossible de charger les données.");
      setResultats([]);
    } finally {
      setLoading(false);
    }
  }, [source, matiere, niveau, serie, sousSerie, recherche, peutGerer]);

  useEffect(() => {
    if (!token || !peutGerer) return;
    chargerFiltres().catch((e) => setErreur(e.response?.data?.detail || "Erreur de chargement des filtres."));
  }, [token, peutGerer, chargerFiltres]);

  useEffect(() => {
    const timer = window.setTimeout(chargerQuestions, 250);
    return () => window.clearTimeout(timer);
  }, [chargerQuestions]);


  const contexteQuery = () => {
    const params = new URLSearchParams();
    params.set("contexte_niveau", niveau);
    if (serie) params.set("contexte_serie", serie);
    if (sousSerie) params.set("contexte_sous_serie", sousSerie);
    return `?${params.toString()}`;
  };

  const ouvrirEditeur = (titre: string, valeur: any, action: (data: any) => Promise<any>) => {
    setMessage("");
    setJsonSaisi(JSON.stringify(valeur, null, 2));
    setEditeur({ titre, valeur: JSON.stringify(valeur, null, 2), action });
  };

  const enregistrer = async () => {
    if (!editeur) return;
    let objet: any;
    try {
      objet = JSON.parse(jsonSaisi);
      if (!objet || Array.isArray(objet) || typeof objet !== "object") {
        throw new Error("Le contenu doit être un objet JSON.");
      }
    } catch (e: any) {
      setErreur("JSON invalide : " + e.message);
      return;
    }

    try {
      setEnregistrement(true);
      setErreur("");
      const resultat = await editeur.action(objet);
      setMessage(resultat.data?.message || "Modification enregistrée.");
      setEditeur(null);
      await chargerFiltres();
      await chargerQuestions();
    } catch (e: any) {
      setErreur(e.response?.data?.detail || "L'enregistrement a échoué.");
    } finally {
      setEnregistrement(false);
    }
  };

  const supprimer = async (texte: string, action: () => Promise<any>) => {
    if (!window.confirm(`Confirmer la suppression de ${texte} ? Cette action ne peut pas être annulée.`)) return;
    try {
      setErreur("");
      const resultat = await action();
      setMessage(resultat.data?.message || "Suppression effectuée.");
      await chargerFiltres();
      await chargerQuestions();
    } catch (e: any) {
      setErreur(e.response?.data?.detail || "La suppression a échoué.");
    }
  };

  const afficherSituation = (situation: any) => {
    if (!situation) return null;
    const texte = typeof situation === "string" ? situation : situation.texte;
    const image = typeof situation === "object" ? situation.image : undefined;
    return (
      <div className="mb-3 rounded-lg bg-blue-50 p-3 text-sm text-gray-700">
        {texte && <p>{texte}</p>}
        {image && <img src={image} alt="Illustration" className="mt-3 max-h-64 rounded-lg object-contain" />}
      </div>
    );
  };

  const afficherVideo = (url?: string) => {
    if (!url) return null;
    const youtube = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&?/]+)/);
    if (youtube) return (
      <div className="mt-3 aspect-video overflow-hidden rounded-xl">
        <iframe src={`https://www.youtube.com/embed/${youtube[1]}`} title="Vidéo de remédiation" className="h-full w-full" allowFullScreen />
      </div>
    );
    if (/\.(mp4|webm|ogg)(\?|$)/i.test(url)) return <video src={url} controls className="mt-3 max-h-80 w-full rounded-xl bg-black" />;
    return <a href={url} target="_blank" rel="noreferrer" className="mt-3 inline-block text-blue-600 underline">Ouvrir la vidéo</a>;
  };

  const carteQuestion = (q: any, index: number, actions?: React.ReactNode) => (
    <article key={`${q.id ?? "q"}-${index}`} className="rounded-xl border bg-white p-5 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">{q.notion || "Notion non précisée"}</span>
        <div className="flex items-center gap-2">
          {q.duration && <span className="text-xs text-gray-500">{q.duration} secondes</span>}
          {actions}
        </div>
      </div>
      {afficherSituation(q.situation)}
      <h3 className="mb-4 font-semibold text-gray-900">{q.question || "Énoncé non disponible"}</h3>
      <div className="space-y-2">
        {(q.choix || []).map((choix: string, i: number) => {
          const bonne = String(q.bonne_reponse ?? "").trim().toLowerCase() === String(choix).trim().toLowerCase()
            || String(q.bonne_reponse ?? "") === String(i)
            || String(q.bonne_reponse ?? "") === String(i + 1);
          return <div key={i} className={`rounded-lg border p-3 text-sm ${bonne ? "border-green-400 bg-green-50 text-green-800" : "border-gray-200 bg-gray-50 text-gray-700"}`}>
            {String.fromCharCode(65 + i)}. {choix}{bonne && <strong className="ml-2">✓ Bonne réponse</strong>}
          </div>;
        })}
      </div>
      {q.bonne_reponse !== undefined && <p className="mt-3 text-sm font-medium text-green-700">Réponse enregistrée : {String(q.bonne_reponse)}</p>}
    </article>
  );

  if (!token) return <Navigate to="/login" replace />;
  if (!user) return <div className="p-8 text-center">Chargement du profil...</div>;
  if (!peutGerer) return <Navigate to="/page2" replace />;

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 md:p-7">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
          {user.is_admin ? "Administration CODE" : "Espace enseignant CODE"}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-gray-900 md:text-3xl">Gestion des questions et vidéos</h1>
        <p className="mt-2 text-sm text-gray-500">Ajout, consultation, modification et suppression des contenus JSON.</p>
      </header>

      <section className="grid grid-cols-1 gap-4 rounded-xl border bg-white p-4 shadow-sm md:grid-cols-4">
        <label className="text-sm font-medium">Matière
          <select value={matiere} onChange={(e) => setMatiere(e.target.value)} className={champ}>
            {filtres.matieres.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">Classe
          <select value={niveau} onChange={(e) => setNiveau(e.target.value)} className={champ}>
            {filtres.niveaux.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">Série
          <select value={serie} onChange={(e) => setSerie(e.target.value)} className={champ}>
            <option value="">Toutes les séries</option>
            {filtres.series.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">Sous-série
          <select value={sousSerie} onChange={(e) => setSousSerie(e.target.value)} className={champ}>
            <option value="">Toutes les sous-séries</option>
            {filtres.sous_series.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </section>

      <section className="flex flex-wrap items-center gap-2">
        <button onClick={() => setSource("banque")} className={`${bouton} ${source === "banque" ? "bg-blue-700 text-white" : "bg-gray-100"}`}>Banque principale</button>
        <button onClick={() => setSource("remediations")} className={`${bouton} ${source === "remediations" ? "bg-blue-700 text-white" : "bg-gray-100"}`}>Remédiations vidéo</button>
        {source === "banque" ? (
          <button onClick={() => ouvrirEditeur("Ajouter une question", {
            id: "", niveau, matiere, serie: serie || "none", sous_serie: sousSerie || "none", notion: "", duration: 60,
            situation: { texte: "" }, question: "", choix: ["", "", "", ""], bonne_reponse: ""
          }, (data) => api.post("/api/gestion-questions/banque" + contexteQuery(), data))}
            className={`${bouton} ml-auto bg-green-600 text-white`}>+ Ajouter une question</button>
        ) : (
          <button onClick={() => ouvrirEditeur("Ajouter une vidéo", {
            id: "", titre: "", niveau, matiere, serie: serie || "none", sous_serie: sousSerie || "none", mois: [],
            videoUrl: "", notions: [], prerequis: [], questions: []
          }, (data) => api.post("/api/gestion-questions/videos" + contexteQuery(), data))}
            className={`${bouton} ml-auto bg-green-600 text-white`}>+ Ajouter une vidéo</button>
        )}
      </section>

      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input type="search" value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Rechercher une notion, une question ou une vidéo..." className="w-full rounded-lg border bg-white p-3 sm:max-w-xl" />
        <div className="rounded-lg bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-800">{total} question(s)</div>
      </section>

      {erreur && <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{erreur}</div>}
      {message && <div className="rounded-lg bg-green-50 p-4 text-sm text-green-700">{message}</div>}

      {loading ? <p className="py-10 text-center text-gray-500">Chargement des données...</p> :
        resultats.length === 0 ? <p className="rounded-xl bg-gray-50 p-10 text-center text-gray-500">Aucun résultat pour ces critères.</p> :
        source === "banque" ? (
          <div className="grid gap-4">
            {resultats.map((q, i) => carteQuestion(q, i,
              <>
                <button onClick={() => ouvrirEditeur("Modifier la question", q, (data) => api.put(`/api/gestion-questions/banque/${encodeURIComponent(q.id)}` + contexteQuery(), data))} className={`${bouton} bg-amber-100 text-amber-800`}>Modifier</button>
                {user?.is_admin && (<button onClick={() => supprimer("cette question", () => api.delete(`/api/gestion-questions/banque/${encodeURIComponent(q.id)}`))} className={`${bouton} bg-red-100 text-red-700`}>Supprimer</button>)}
              </>
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            {resultats.map((video, i) => (
              <section key={`${video._index}-${i}`} className="rounded-xl border bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">{video.titre || `Remédiation ${i + 1}`}</h2>
                    <p className="mt-1 text-sm text-gray-500">{video.niveau} · {video.matiere} · {video.questions?.length || 0} question(s) affichée(s)</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => {
                        const { _index, _questions_completes, ...videoAEnregistrer } = video;
                        videoAEnregistrer.questions = (_questions_completes || video.questions || []).map(
                          ({ _question_index, ...question }: any) => question
                        );
                        ouvrirEditeur(
                          "Modifier la vidéo",
                          videoAEnregistrer,
                          (data) => api.put(`/api/gestion-questions/videos/${_index}` + contexteQuery(), data)
                        );
                      }}
                      className={`${bouton} bg-amber-100 text-amber-800`}
                    >
                      Modifier vidéo
                    </button>
                    {user?.is_admin && (<button onClick={() => supprimer("cette vidéo et ses questions", () => api.delete(`/api/gestion-questions/videos/${video._index}`))} className={`${bouton} bg-red-100 text-red-700`}>Supprimer vidéo</button>)}
                  </div>
                </div>
                {video.notions && <p className="mt-2 text-sm text-gray-600">Notions : {video.notions.join(", ")}</p>}
                {afficherVideo(video.videoUrl)}
                <div className="mt-5 flex justify-end">
                  <button onClick={() => ouvrirEditeur("Ajouter une question à la vidéo", {
                    id: "", question: "", choix: ["", "", "", ""], bonne_reponse: "",
                    niveau: video.niveau, notion: "", duration: 20
                  }, (data) => api.post(`/api/gestion-questions/videos/${video._index}/questions` + contexteQuery(), data))}
                    className={`${bouton} bg-green-600 text-white`}>+ Ajouter une question à cette vidéo</button>
                </div>
                <div className="mt-4 grid gap-4">
                  {(video.questions || []).map((q: any, j: number) => carteQuestion(q, j,
                    <>
                      <button onClick={() => ouvrirEditeur("Modifier la question de remédiation", {...q, _question_index: undefined}, (data) => api.put(`/api/gestion-questions/videos/${video._index}/questions/${q._question_index}` + contexteQuery(), data))} className={`${bouton} bg-amber-100 text-amber-800`}>Modifier</button>
                      {user?.is_admin && (<button onClick={() => supprimer("cette question de remédiation", () => api.delete(`/api/gestion-questions/videos/${video._index}/questions/${q._question_index}`))} className={`${bouton} bg-red-100 text-red-700`}>Supprimer</button>)}
                    </>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )
      }

      {editeur && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-2xl bg-white p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold">{editeur.titre}</h2>
              <button onClick={() => setEditeur(null)} className="rounded-lg px-3 py-2 text-gray-600 hover:bg-gray-100">✕</button>
            </div>
            <p className="mb-2 text-sm text-gray-500">Modifie les champs JSON ci-dessous. Respecte le format de l’objet. Les champs obligatoires sont contrôlés par le serveur.</p>
            <textarea value={jsonSaisi} onChange={(e) => setJsonSaisi(e.target.value)} spellCheck={false} className="min-h-[360px] flex-1 rounded-lg border bg-gray-950 p-4 font-mono text-sm text-green-300" />
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setEditeur(null)} className={`${bouton} bg-gray-100`}>Annuler</button>
              <button disabled={enregistrement} onClick={enregistrer} className={`${bouton} bg-blue-700 text-white disabled:opacity-50`}>{enregistrement ? "Enregistrement..." : "Enregistrer"}</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default GestionQuestions;
