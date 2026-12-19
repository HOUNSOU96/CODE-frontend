import React, { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import api from "@/utils/axios";
import { listerMatieres } from "@/services/matieresService";

type Filtres = { matieres: string[]; niveaux: string[]; series: string[] };
type Source = "banque" | "remediations";
type Editeur = {
  titre: string;
  valeur: string;
  action: (data: any) => Promise<any>;
};

const bouton = "rounded-lg px-3 py-2 text-sm font-semibold";
const champ = "mt-1 w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 p-3 text-sm";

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

  const [filtres, setFiltres] = useState<Filtres>({ matieres: [], niveaux: [], series: [] });
  const [subjectsCatalogue, setSubjectsCatalogue] = useState<string[]>([]);
  // Toutes les matières actives du catalogue backend,
  // complétées par celles déjà présentes dans les données.
  const matieresDisponibles = Array.from(new Set([
    ...subjectsCatalogue,
    ...(filtres.matieres || [])
  ])).sort((a, b) => a.localeCompare(b, "fr"));

  const [matiere, setMatiere] = useState("");
  const [niveau, setNiveau] = useState("");
  const [serie, setSerie] = useState("");
  const [source, setSource] = useState<Source>("banque");
  const [recherche, setRecherche] = useState("");
  const [resultats, setResultats] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");
  const [editeur, setEditeur] = useState<Editeur | null>(null);
  const [formulaire, setFormulaire] = useState<any>({});
  const [fichierImage, setFichierImage] = useState<File | null>(null);
  const [enregistrement, setEnregistrement] = useState(false);

  // ============================================================
  // CHARGER LES MATIÈRES DEPUIS LE BACKEND
  // ============================================================

  useEffect(() => {
    let actif = true;

    const chargerCatalogue = async () => {
      try {
        const matieres = await listerMatieres();

        if (actif) {
          setSubjectsCatalogue(
            matieres
              .filter((matiere) => matiere.active)
              .map((matiere) => matiere.label)
              .filter(Boolean)
          );
        }
      } catch (e) {
        console.error(
          "[GestionQuestions] Impossible de charger le catalogue :",
          e
        );
      }
    };

    chargerCatalogue();

    return () => {
      actif = false;
    };
  }, []);

  const chargerFiltres = useCallback(async () => {
    const { data } = await api.get("/api/gestion-questions/filtres");
    setFiltres(data);
    setMatiere((ancien) =>
      data.matieres?.includes(ancien) ? ancien : (data.matieres?.[0] || "")
    );
    setNiveau((ancien) =>
      data.niveaux?.includes(ancien) ? ancien : (data.niveaux?.[0] || "")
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
        params: { source, matiere, niveau, serie: serie || undefined, recherche: recherche.trim() || undefined },
      });
      setResultats(data.resultats || []);
      setTotal(data.total || 0);
    } catch (e: any) {
      setErreur(e.response?.data?.detail || "Impossible de charger les données.");
      setResultats([]);
    } finally {
      setLoading(false);
    }
  }, [source, matiere, niveau, serie, recherche, peutGerer]);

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
    return `?${params.toString()}`;
  };

  const ouvrirEditeur = (titre: string, valeur: any, action: (data: any) => Promise<any>) => {
    setMessage("");
    setErreur("");
    setFichierImage(null);
    const copie = JSON.parse(JSON.stringify(valeur || {}));
    setFormulaire(copie);
    setEditeur({ titre, valeur: "", action });
  };

  const modifierChamp = (nom: string, valeur: any) => {
    setFormulaire((ancien: any) => ({ ...ancien, [nom]: valeur }));
  };

  const imageActuelle = () => {
    if (editeur?.titre.toLowerCase().includes("vidéo")) {
      return formulaire.image || "";
    }
    return formulaire.situation && typeof formulaire.situation === "object"
      ? formulaire.situation.image || ""
      : "";
  };

  const televerserImage = async (fichier: File) => {
    const donnees = new FormData();
    donnees.append("fichier", fichier);
    const { data } = await api.post("/api/gestion-questions/image", donnees);
    return data.image as string;
  };

  const enregistrer = async () => {
    if (!editeur) return;

    const objet: any = { ...formulaire };

    try {
      setEnregistrement(true);
      setErreur("");

      if (fichierImage) {
        const cheminImage = await televerserImage(fichierImage);

        if (editeur.titre.toLowerCase().includes("vidéo")) {
          objet.image = cheminImage;
        } else {
          const situation = objet.situation && typeof objet.situation === "object"
            ? { ...objet.situation }
            : { texte: typeof objet.situation === "string" ? objet.situation : "" };
          situation.image = cheminImage;
          objet.situation = situation;
        }
      }

      const resultat = await editeur.action(objet);
      setMessage(resultat.data?.message || "Enregistrement effectué.");
      setEditeur(null);
      setFichierImage(null);
      await chargerFiltres();
      await chargerQuestions();
    } catch (e: any) {
      setErreur(e.response?.data?.detail || e.message || "L'enregistrement a échoué.");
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
      <div className="mb-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 p-3 text-sm text-gray-700 dark:text-slate-200">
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
    <article key={`${q.id ?? "q"}-${index}`} className="rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800 dark:text-blue-200">{q.notion || "Notion non précisée"}</span>
        <div className="flex items-center gap-2">
          {q.duration && <span className="text-xs text-gray-500 dark:text-slate-400">{q.duration} secondes</span>}
          {actions}
        </div>
      </div>
      {afficherSituation(q.situation)}
      <h3 className="mb-4 font-semibold text-gray-900 dark:text-white">{q.question || "Énoncé non disponible"}</h3>
      <div className="space-y-2">
        {(q.choix || []).map((choix: string, i: number) => {
          const bonne = String(q.bonne_reponse ?? "").trim().toLowerCase() === String(choix).trim().toLowerCase()
            || String(q.bonne_reponse ?? "") === String(i)
            || String(q.bonne_reponse ?? "") === String(i + 1);
          return <div key={i} className={`rounded-lg border p-3 text-sm ${bonne ? "border-green-400 bg-green-50 dark:bg-green-950/40 text-green-800" : "border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-700 dark:text-slate-200"}`}>
            {String.fromCharCode(65 + i)}. {choix}{bonne && <strong className="ml-2">✓ Bonne réponse</strong>}
          </div>;
        })}
      </div>
      {q.bonne_reponse !== undefined && <p className="mt-3 text-sm font-medium text-green-700 dark:text-green-300">Réponse enregistrée : {String(q.bonne_reponse)}</p>}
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
        <h1 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white md:text-3xl">Gestion des questions et vidéos</h1>
        <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">Ajout, consultation, modification et suppression des questions et vidéos.</p>
      </header>

      <section className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-sm md:grid-cols-4">
        <label className="text-sm font-medium">Matière
          <select value={matiere} onChange={(e) => setMatiere(e.target.value)} className={champ}>
            {matieresDisponibles.map((m) => <option key={m} value={m}>{m}</option>)}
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
      </section>

      <section className="flex flex-wrap items-center gap-2">
        <button onClick={() => setSource("banque")} className={`${bouton} ${source === "banque" ? "bg-blue-700 text-white" : "bg-gray-100 dark:bg-slate-700 text-gray-800 dark:text-slate-100"}`}>Banque principale</button>
        <button onClick={() => setSource("remediations")} className={`${bouton} ${source === "remediations" ? "bg-blue-700 text-white" : "bg-gray-100 dark:bg-slate-700 text-gray-800 dark:text-slate-100"}`}>Remédiations vidéo</button>
        {source === "banque" ? (
          <button onClick={() => ouvrirEditeur("Ajouter une question", {
            id: "", niveau, matiere, serie: serie || "none", notion: "", duration: 60,
            situation: { texte: "" }, question: "", choix: ["", "", "", ""], bonne_reponse: ""
          }, (data) => api.post("/api/gestion-questions/banque" + contexteQuery(), data))}
            className={`${bouton} ml-auto bg-green-600 text-white`}>+ Ajouter une question</button>
        ) : (
          <button onClick={() => ouvrirEditeur("Ajouter une vidéo", {
            id: "", titre: "", niveau, matiere, serie: serie || "none", mois: [],
            videoUrl: "", notions: [], prerequis: [], questions: []
          }, (data) => api.post("/api/gestion-questions/videos" + contexteQuery(), data))}
            className={`${bouton} ml-auto bg-green-600 text-white`}>+ Ajouter une vidéo</button>
        )}
      </section>

      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input type="search" value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Rechercher une notion, une question ou une vidéo..." className="w-full rounded-lg border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 p-3 sm:max-w-xl" />
        <div className="rounded-lg bg-blue-50 dark:bg-blue-950/40 px-4 py-3 text-sm font-semibold text-blue-800 dark:text-blue-200">{total} question(s)</div>
      </section>

      {erreur && <div className="rounded-lg bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-700 dark:text-red-300">{erreur}</div>}
      {message && <div className="rounded-lg bg-green-50 dark:bg-green-950/40 p-4 text-sm text-green-700 dark:text-green-300">{message}</div>}

      {loading ? <p className="py-10 text-center text-gray-500 dark:text-slate-400">Chargement des données...</p> :
        resultats.length === 0 ? <p className="rounded-xl bg-gray-50 dark:bg-slate-800 p-10 text-center text-gray-500 dark:text-slate-400">Aucun résultat pour ces critères.</p> :
        source === "banque" ? (
          <div className="grid gap-4">
            {resultats.map((q, i) => carteQuestion(q, i,
              <>
                <button onClick={() => ouvrirEditeur("Modifier la question", q, (data) => api.put(`/api/gestion-questions/banque/${encodeURIComponent(q.id)}` + contexteQuery(), data))} className={`${bouton} bg-amber-100 text-amber-800`}>Modifier</button>
                {user?.is_admin && (<button onClick={() => supprimer("cette question", () => api.delete(`/api/gestion-questions/banque/${encodeURIComponent(q.id)}`))} className={`${bouton} bg-red-100 text-red-700 dark:text-red-300`}>Supprimer</button>)}
              </>
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            {resultats.map((video, i) => (
              <section key={`${video._index}-${i}`} className="rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">{video.titre || `Remédiation ${i + 1}`}</h2>
                    <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">{video.niveau} · {video.matiere} · {video.questions?.length || 0} question(s) affichée(s)</p>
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
                    {user?.is_admin && (<button onClick={() => supprimer("cette vidéo et ses questions", () => api.delete(`/api/gestion-questions/videos/${video._index}`))} className={`${bouton} bg-red-100 text-red-700 dark:text-red-300`}>Supprimer vidéo</button>)}
                  </div>
                </div>
                {video.notions && <p className="mt-2 text-sm text-gray-600 dark:text-slate-300">Notions : {video.notions.join(", ")}</p>}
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
                      {user?.is_admin && (<button onClick={() => supprimer("cette question de remédiation", () => api.delete(`/api/gestion-questions/videos/${video._index}/questions/${q._question_index}`))} className={`${bouton} bg-red-100 text-red-700 dark:text-red-300`}>Supprimer</button>)}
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
          <div className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white dark:bg-slate-900 text-gray-900 dark:text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-slate-700 p-5">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">{editeur.titre}</h2>
              <button onClick={() => setEditeur(null)} className="rounded-lg px-3 py-2 text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:bg-slate-700">✕</button>
            </div>

            <div className="space-y-4 overflow-y-auto p-5">
              {editeur.titre.toLowerCase().includes("vidéo") ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">

                    <label className="text-sm font-semibold">Titre de la vidéo *
                      <input value={formulaire.titre || ""} onChange={e => modifierChamp("titre", e.target.value)} className={champ} />
                    </label>
                    <label className="text-sm font-semibold">Classe *
                      <input value={formulaire.niveau || ""} onChange={e => modifierChamp("niveau", e.target.value)} className={champ} />
                    </label>
                    <label className="text-sm font-semibold">Matière *
                      <select
                        value={formulaire.matiere || ""}
                        onChange={e => modifierChamp("matiere", e.target.value)}
                        className={champ}
                        required
                      >
                        <option value="">Choisir une matière</option>
                        {matieresDisponibles.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-sm font-semibold">Série
                      <input value={formulaire.serie === "none" ? "" : formulaire.serie || ""} onChange={e => modifierChamp("serie", e.target.value || "none")} className={champ} placeholder="Facultatif" />
                    </label>
                    <label className="text-sm font-semibold">Lien de la vidéo
                      <input value={formulaire.videoUrl || ""} onChange={e => modifierChamp("videoUrl", e.target.value)} className={champ} placeholder="https://..." />
                    </label>
                  </div>

                  <label className="block text-sm font-semibold">Notions (une par ligne)
                    <textarea value={(formulaire.notions || []).join("\n")} onChange={e => modifierChamp("notions", e.target.value.split("\n").map((v: string) => v.trim()).filter(Boolean))} className={champ} rows={3} />
                  </label>
                  <label className="block text-sm font-semibold">Prérequis (un par ligne)
                    <textarea value={(formulaire.prerequis || []).join("\n")} onChange={e => modifierChamp("prerequis", e.target.value.split("\n").map((v: string) => v.trim()).filter(Boolean))} className={champ} rows={3} />
                  </label>
                  <label className="block text-sm font-semibold">Mois (un par ligne)
                    <textarea value={(formulaire.mois || []).join("\n")} onChange={e => modifierChamp("mois", e.target.value.split("\n").map((v: string) => v.trim()).filter(Boolean))} className={champ} rows={3} />
                  </label>
                  <p className="text-xs text-gray-500 dark:text-slate-400">Les questions déjà associées à cette vidéo sont conservées pendant sa modification.</p>
                </>
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">

                    {editeur.titre === "Ajouter une question" || editeur.titre === "Modifier la question" ? (
                      <>
                        <label className="text-sm font-semibold">Classe *
                          <input value={formulaire.niveau || ""} onChange={e => modifierChamp("niveau", e.target.value)} className={champ} />
                        </label>
                        <label className="text-sm font-semibold">Matière *
                      <select
                        value={formulaire.matiere || ""}
                        onChange={e => modifierChamp("matiere", e.target.value)}
                        className={champ}
                        required
                      >
                        <option value="">Choisir une matière</option>
                        {matieresDisponibles.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </label>
                        <label className="text-sm font-semibold">Série
                          <input value={formulaire.serie === "none" ? "" : formulaire.serie || ""} onChange={e => modifierChamp("serie", e.target.value || "none")} className={champ} placeholder="Facultatif" />
                        </label>
                      </>
                    ) : null}
                    <label className="text-sm font-semibold">Notion
                      <input value={formulaire.notion || ""} onChange={e => modifierChamp("notion", e.target.value)} className={champ} />
                    </label>
                    <label className="text-sm font-semibold">Durée (secondes)
                      <input type="number" min="1" value={formulaire.duration ?? 60} onChange={e => modifierChamp("duration", Number(e.target.value))} className={champ} />
                    </label>
                  </div>

                  <label className="block text-sm font-semibold">Situation / contexte
                    <textarea
                      value={typeof formulaire.situation === "string" ? formulaire.situation : formulaire.situation?.texte || ""}
                      onChange={e => modifierChamp("situation", {
                        ...(formulaire.situation && typeof formulaire.situation === "object" ? formulaire.situation : {}),
                        texte: e.target.value
                      })}
                      className={champ}
                      rows={3}
                      placeholder="Décrire la situation éventuelle..."
                    />
                  </label>
                </>
              )}

              {!editeur.titre.toLowerCase().includes("vidéo") && (
                <>
                  <label className="block text-sm font-semibold">Énoncé de la question *
                    <textarea value={formulaire.question || ""} onChange={e => modifierChamp("question", e.target.value)} className={champ} rows={3} />
                  </label>

                  <div className="space-y-3">
  <p className="text-sm font-semibold">Propositions de réponses *</p>
  {(formulaire.choix || ["", "", "", ""]).map((choix: string, index: number) => (
    <div key={index} className="flex items-center gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 font-bold text-blue-800 dark:bg-blue-900 dark:text-blue-200">
        {String.fromCharCode(65 + index)}
      </span>
      <input
        value={choix}
        onChange={e => {
          const nouvelles = [...(formulaire.choix || ["", "", "", ""])];
          nouvelles[index] = e.target.value;
          modifierChamp("choix", nouvelles);
        }}
        className={champ}
        placeholder={`Proposition ${String.fromCharCode(65 + index)}`}
        required
      />
    </div>
  ))}
  <button type="button"
    onClick={() => modifierChamp("choix", [...(formulaire.choix || []), ""])}
    className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
    + Ajouter une proposition
  </button>
</div>

<label className="block text-sm font-semibold">Bonne réponse *
  <select value={formulaire.bonne_reponse || ""}
    onChange={e => modifierChamp("bonne_reponse", e.target.value)}
    className={champ} required>
    <option value="">Choisir la bonne réponse</option>
    {(formulaire.choix || []).filter((v: string) => v.trim()).map((v: string, index: number) => (
      <option key={index} value={v}>{String.fromCharCode(65 + index)} — {v}</option>
    ))}
  </select>
</label>
                </>
              )}

              <div className="rounded-xl border border-dashed border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 p-4">
                <label className="block text-sm font-semibold text-gray-800 dark:text-slate-100">
                  Image associée (facultatif)
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={e => setFichierImage(e.target.files?.[0] || null)}
                    className="mt-2 block w-full text-sm"
                  />
                </label>
                <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">Formats acceptés : JPG, PNG, WEBP et GIF. Maximum 8 Mo.</p>
                {fichierImage && <p className="mt-2 text-sm text-blue-700 dark:text-blue-300">Nouvelle image : {fichierImage.name}</p>}
                {imageActuelle() && !fichierImage && (
                  <div className="mt-3">
                    <p className="mb-2 text-xs text-gray-600 dark:text-slate-300">Image actuellement enregistrée :</p>
                    <img src={imageActuelle()} alt="Image associée" className="max-h-48 rounded-lg border bg-white dark:bg-slate-900 object-contain" />
                  </div>
                )}
                {fichierImage && (
                  <img src={URL.createObjectURL(fichierImage)} alt="Aperçu de la nouvelle image" className="mt-3 max-h-48 rounded-lg border bg-white dark:bg-slate-900 object-contain" />
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 p-4">
              <button onClick={() => { setEditeur(null); setFichierImage(null); }} className={`${bouton} bg-gray-200 dark:bg-slate-700`}>Annuler</button>
              <button disabled={enregistrement} onClick={enregistrer} className={`${bouton} bg-blue-700 text-white disabled:opacity-50`}>
                {enregistrement ? "Enregistrement..." : "Enregistrer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default GestionQuestions;
