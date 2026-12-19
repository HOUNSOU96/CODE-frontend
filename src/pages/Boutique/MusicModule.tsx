import React, { useEffect, useState } from "react";
import { Music, Play, RefreshCw, Plus, Power, Save } from "lucide-react";
import boutiqueApi from "@/services/boutiqueService";
import { useCurrency } from "@/services/currencyService";

type Video = {
  id: number;
  title: string;
  description?: string;
  youtube_video_id: string;
  is_active?: boolean;
  sort_order?: number;
};

type Props = { businessId?: number; isAdmin?: boolean; preferredCurrency?: string };


const date = (v?: string) =>
  v ? new Date(v).toLocaleString("fr-FR") : "—";

const MusicModule: React.FC<Props> = ({ businessId, isAdmin = false, preferredCurrency = "XOF" }) => {
  const { formatMoney } = useCurrency(preferredCurrency);
  const [videos, setVideos] = useState<Video[]>([]);
  const [price, setPrice] = useState("0");
  const [duration, setDuration] = useState(7);
  const [playlist, setPlaylist] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [defaultMusic, setDefaultMusic] = useState<any>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [youtubeId, setYoutubeId] = useState("");
  const [sortOrder, setSortOrder] = useState("0");

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    setBusy(true);
    setError("");

    try {
      if (isAdmin) {
        const [v, t, d] = await Promise.all([
          boutiqueApi.adminMusicVideos(),
          boutiqueApi.musicPrice(),
          boutiqueApi.adminDefaultMusic(),
        ]);

        setVideos(v.data || []);
        setPrice(String(t.data?.amount ?? "0"));
        setDuration(t.data?.duration_days ?? 7);
        setDefaultMusic(d.data?.default_music ?? null);
      } else if (businessId) {
        const [v, t, pl, h] = await Promise.all([
          boutiqueApi.musicVideos(),
          boutiqueApi.musicPrice(),
          boutiqueApi.musicPlaylist(businessId),
          boutiqueApi.musicHistory(businessId),
        ]);

        setVideos(v.data || []);
        setPrice(String(t.data?.amount ?? "0"));
        setDuration(t.data?.duration_days ?? 7);
        setPlaylist(pl.data);
        setHistory(h.data || []);
      }
    } catch (e: any) {
      setError(e?.response?.data?.detail ||
        "Impossible de charger les informations musicales.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    void load();
  }, [businessId, isAdmin]);

  const run = async (fn: () => Promise<any>, success: string) => {
    setBusy(true);
    setError("");
    setNotice("");

    try {
      await fn();
      setNotice(success);
      await load();
    } catch (e: any) {
      setError(e?.response?.data?.detail ||
        e?.response?.data?.message || "Opération impossible.");
    } finally {
      setBusy(false);
    }
  };

  const addVideo = (e: React.FormEvent) => {
    e.preventDefault();

    void run(
      () => boutiqueApi.adminCreateMusicVideo({
        title,
        description,
        youtube_video_id: youtubeId.trim(),
        sort_order: Number(sortOrder),
        is_active: true,
      }),
      "Vidéo ajoutée."
    ).then(() => {
      setTitle("");
      setDescription("");
      setYoutubeId("");
    });
  };

  const choose = (video: Video) => {
    if (!businessId) return;

    if (!window.confirm(
      `Activer « ${video.title} » pour ${formatMoney(price, "CODE")} pendant ${duration} jours ?`
    )) return;

    const key = globalThis.crypto?.randomUUID?.() ||
      `music_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;

    void run(
      () => boutiqueApi.musicSelectVideo(businessId, video.id, key),
      "Musique activée. Le paiement a été traité."
    );
  };

  return (
    <section className="mb-6 rounded-2xl border border-violet-200 bg-white p-5 shadow-sm dark:border-violet-900 dark:bg-slate-900">

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-black">
            <Music className="text-violet-600" />
            {isAdmin ? "Administration musicale CODE" : "Musique d’ambiance"}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {isAdmin
              ? "Gestion du catalogue, du tarif et de la musique gratuite."
              : `Abonnement : ${formatMoney(price, "CODE")} pour ${duration} jours.`}
          </p>
        </div>

        <button type="button" onClick={() => void load()}
          disabled={busy}
          className="rounded-lg border px-3 py-2 text-sm dark:border-slate-700">
          <RefreshCw size={15} className="mr-2 inline" />
          Actualiser
        </button>
      </div>

      {notice && <p className="mb-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}
      {error && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {isAdmin ? (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run(
                () => boutiqueApi.adminSetMusicPrice(Number(price)),
                "Tarif mis à jour."
              );
            }}
            className="mb-5 flex flex-wrap items-end gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800"
          >
            <label className="text-sm font-semibold">
              Tarif par sélection (CODE)
              <input type="number" min="0.01" step="0.01" required
                value={price} onChange={e => setPrice(e.target.value)}
                className="mt-1 block w-48 rounded-lg dark:bg-slate-900" />
            </label>
            <button disabled={busy}
              className="rounded-lg bg-violet-700 px-4 py-2 font-bold text-white">
              <Save size={15} className="mr-1 inline" />
              Enregistrer
            </button>
          </form>

          <form onSubmit={addVideo}
            className="mb-5 grid gap-3 rounded-xl border p-4 dark:border-slate-700 sm:grid-cols-2">
            <h4 className="font-bold sm:col-span-2">Ajouter une vidéo YouTube</h4>
            <input required placeholder="Titre" value={title}
              onChange={e => setTitle(e.target.value)}
              className="rounded-lg dark:bg-slate-800" />
            <input required minLength={11} maxLength={11}
              placeholder="ID YouTube (11 caractères)"
              value={youtubeId} onChange={e => setYoutubeId(e.target.value)}
              className="rounded-lg dark:bg-slate-800" />
            <input placeholder="Description" value={description}
              onChange={e => setDescription(e.target.value)}
              className="rounded-lg dark:bg-slate-800" />
            <input type="number" placeholder="Ordre" value={sortOrder}
              onChange={e => setSortOrder(e.target.value)}
              className="rounded-lg dark:bg-slate-800" />
            <button disabled={busy}
              className="rounded-lg bg-violet-700 px-4 py-2 font-bold text-white sm:col-span-2">
              <Plus size={16} className="mr-1 inline" /> Ajouter au catalogue
            </button>
          </form>

          <div className="mb-5 rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
            <h4 className="mb-2 font-bold">Musique gratuite commune</h4>
            <p className="mb-2 text-sm text-slate-500">
              Actuellement : {defaultMusic?.title || "Aucune musique définie"}
            </p>
            <div className="flex flex-wrap gap-2">
              <select id="code-default-music"
                className="min-w-0 flex-1 rounded-lg dark:bg-slate-900"
                defaultValue={defaultMusic?.video_id ?? ""}>
                <option value="">Choisir une vidéo active</option>
                {videos.filter(v => v.is_active).map(v =>
                  <option key={v.id} value={v.id}>{v.title}</option>
                )}
              </select>
              <button type="button" disabled={busy}
                onClick={() => {
                  const id = Number(
                    (document.getElementById("code-default-music") as HTMLSelectElement).value
                  );
                  if (id) void run(
                    () => boutiqueApi.adminSetDefaultMusic(id),
                    "Musique gratuite commune définie."
                  );
                }}
                className="rounded-lg bg-emerald-700 px-4 py-2 font-bold text-white">
                Définir
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {videos.map(v => (
              <div key={v.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 dark:border-slate-700">
                <div>
                  <p className="font-bold">{v.title}</p>
                  <p className="text-xs text-slate-500">
                    {v.youtube_video_id} · {v.is_active ? "Active" : "Désactivée"}
                  </p>
                </div>
                {v.is_active && (
                  <button type="button" disabled={busy}
                    onClick={() => {
                      if (window.confirm(`Désactiver « ${v.title} » ?`))
                        void run(
                          () => boutiqueApi.adminDeactivateMusicVideo(v.id),
                          "Vidéo désactivée."
                        );
                    }}
                    className="rounded-lg bg-red-100 px-3 py-2 text-sm font-bold text-red-700">
                    <Power size={14} className="mr-1 inline" /> Désactiver
                  </button>
                )}
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          {playlist?.mode === "paid" &&
            (playlist.selections || []).map((s: any) => (
              <div key={s.id} className="mb-4 rounded-xl bg-violet-50 p-3 dark:bg-violet-950">
                <p className="font-bold">Lecture active : {s.title}</p>
                <p className="text-xs text-slate-500">
                  Expire le {date(s.expires_at)}
                </p>
                <div className="mt-3 aspect-video overflow-hidden rounded-lg">
                  <iframe className="h-full w-full"
                    src={`https://www.youtube-nocookie.com/embed/${s.youtube_video_id}?rel=0`}
                    title={s.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen />
                </div>
              </div>
            ))}

          {playlist?.mode === "free" && playlist?.default_music && (
            <div className="mb-4 rounded-xl bg-emerald-50 p-3 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100">
              <p className="mb-2 font-bold">
                Musique gratuite commune : {playlist.default_music.title}
              </p>
              {playlist.default_music.description && (
                <p className="mb-3 text-sm opacity-80">
                  {playlist.default_music.description}
                </p>
              )}
              <div className="aspect-video overflow-hidden rounded-lg">
                <iframe
                  className="h-full w-full"
                  src={`https://www.youtube-nocookie.com/embed/${playlist.default_music.youtube_video_id}?rel=0`}
                  title={playlist.default_music.title}
                  loading="lazy"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            </div>
          )}

          <h4 className="mb-3 font-bold">
            Catalogue musical — {formatMoney(price, "CODE")} / {duration} jours
          </h4>

          <div className="grid gap-3 sm:grid-cols-2">
            {videos.map(v => (
              <article key={v.id}
                className="rounded-xl border p-3 dark:border-slate-700">
                <p className="font-bold">{v.title}</p>
                {v.description && <p className="mt-1 text-xs text-slate-500">{v.description}</p>}
                <div className="mt-3 aspect-video overflow-hidden rounded-lg">
                  <iframe className="h-full w-full"
                    src={`https://www.youtube-nocookie.com/embed/${v.youtube_video_id}?rel=0`}
                    title={v.title} loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen />
                </div>
                <button type="button" disabled={busy}
                  onClick={() => choose(v)}
                  className="mt-3 w-full rounded-lg bg-violet-700 px-3 py-2 text-sm font-bold text-white">
                  <Play size={15} className="mr-1 inline" /> Activer cette musique
                </button>
              </article>
            ))}
          </div>

          <div className="mt-5">
            <h4 className="mb-2 font-bold">Historique des activations</h4>
            {history.length === 0
              ? <p className="text-sm text-slate-500">Aucune activation enregistrée.</p>
              : history.map((h: any) => (
                <div key={h.id}
                  className="mb-2 flex flex-wrap justify-between gap-2 rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800">
                  <span className="font-semibold">{h.title} · {formatMoney(h.amount_paid, "CODE")}</span>
                  <span className="text-xs text-slate-500">
                    Du {date(h.started_at)} au {date(h.expires_at)} · {h.is_active ? "Active" : "Terminée"}
                  </span>
                </div>
              ))}
          </div>
        </>
      )}
    </section>
  );
};

export default MusicModule;
