import React, { useCallback, useEffect, useRef, useState } from "react";
import { Music, Play, Pause, Square, SkipForward } from "lucide-react";
import api from "@/utils/axios";
import { loadYouTubeApi } from "@/components/boutique/youtubeApi";

type MusicTrack = {
  video_id: number;
  title: string;
  description?: string | null;
  youtube_video_id: string;
};

type PlaylistResponse = {
  mode: "paid" | "free";
  selections: MusicTrack[];
  default_music: MusicTrack | null;
};

type YouTubePlayer = {
  playVideo: () => void;
  unMute: () => void;
  setVolume: (volume: number) => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  loadVideoById: (id: string) => void;
  destroy: () => void;
};

type YouTubeEvent = {
  data: number;
};

type YouTubePlayerOptions = {
  height: string;
  width: string;
  videoId: string;
  playerVars?: Record<string, number | string>;
  events?: {
    onReady?: (event: { target: YouTubePlayer }) => void;
    onAutoplayBlocked?: () => void;
    onStateChange?: (event: YouTubeEvent) => void;
  };
};

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement,
        options: YouTubePlayerOptions
      ) => YouTubePlayer;
      PlayerState: {
        ENDED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

type Props = {
  businessId: number;
};

const VitrineMusicPlayer: React.FC<Props> = ({ businessId }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);
  const tracksRef = useRef<MusicTrack[]>([]);
  const indexRef = useRef(0);
  const readyRef = useRef(false);
  const inactiveRef = useRef(false);
  const signatureRef = useRef("");

  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [mode, setMode] = useState<"paid" | "free">("free");
  const [playing, setPlaying] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchPlaylist = useCallback(async () => {
    try {
      const response = await api.get<PlaylistResponse>(
        `/api/boutique/musique/public/entreprises/${businessId}/playlist`
      );

      const data = response.data;

      const nextTracks =
        data.mode === "paid"
          ? (Array.isArray(data.selections) ? data.selections : [])
          : data.default_music
            ? [data.default_music]
            : [];

      const validTracks = nextTracks.filter(
        (track) =>
          track &&
          typeof track.youtube_video_id === "string" &&
          /^[a-zA-Z0-9_-]{11}$/.test(track.youtube_video_id)
      );

      const signature = validTracks
        .map((track) => `${track.video_id}:${track.youtube_video_id}`)
        .join("|");

      setMode(data.mode);

      if (signature !== signatureRef.current) {
        signatureRef.current = signature;
        tracksRef.current = validTracks;
        indexRef.current = 0;
        setCurrentIndex(0);
        setTracks(validTracks);
      }

      setMessage(
        validTracks.length === 0
          ? "Aucune musique n'est disponible actuellement."
          : ""
      );
    } catch {
      setMessage("Impossible de charger la musique de cette vitrine.");
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    void fetchPlaylist();

    const timer = window.setInterval(() => {
      void fetchPlaylist();
    }, 60000);

    return () => window.clearInterval(timer);
  }, [fetchPlaylist]);

  useEffect(() => {
    const pausePlayback = () => {
      inactiveRef.current = true;
      playerRef.current?.pauseVideo();
      setPlaying(false);
    };

    const handleVisibility = () => {
      if (document.visibilityState !== "visible") pausePlayback();
    };

    window.addEventListener("blur", pausePlayback);
    window.addEventListener("pagehide", pausePlayback);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("blur", pausePlayback);
      window.removeEventListener("pagehide", pausePlayback);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const loadTrack = useCallback((index: number) => {
    const list = tracksRef.current;

    if (
      !list.length ||
      !playerRef.current ||
      !readyRef.current ||
      inactiveRef.current
    ) {
      return;
    }

    const safeIndex = ((index % list.length) + list.length) % list.length;

    indexRef.current = safeIndex;
    setCurrentIndex(safeIndex);

    playerRef.current.loadVideoById(
      list[safeIndex].youtube_video_id
    );
    setPlaying(true);
  }, []);

  const nextTrack = useCallback(() => {
    inactiveRef.current = false;
    if (tracksRef.current.length > 1) {
      loadTrack(indexRef.current + 1);
    } else if (tracksRef.current.length === 1) {
      loadTrack(0);
    }
  }, [loadTrack]);

  // Création du lecteur lorsque la playlist devient disponible.
  useEffect(() => {
    if (!tracks.length || !containerRef.current || playerRef.current) {
      return;
    }

    let cancelled = false;

    const initialize = async () => {
      try {
        await loadYouTubeApi();

        if (cancelled || !containerRef.current || !window.YT?.Player) {
          return;
        }

        const firstTrack = tracksRef.current[0];

        if (!firstTrack) return;

        playerRef.current = new window.YT.Player(
          containerRef.current,
          {
            height: "200",
            width: "100%",
            videoId: firstTrack.youtube_video_id,
            playerVars: {
              playsinline: 1,
              rel: 0,
              autoplay: 0,
              controls: 0,
            },
            events: {
              onReady: (event) => {
                readyRef.current = true;
                try {
                  if (
                    !inactiveRef.current &&
                    document.visibilityState === "visible" &&
                    document.hasFocus()
                  ) {
                    event.target.unMute();
                    event.target.setVolume(70);
                    event.target.playVideo();
                    setPlaying(true);
                    setMessage("Démarrage automatique de la musique...");
                  } else {
                    event.target.pauseVideo();
                    setPlaying(false);
                  }
                } catch {
                  setMessage("Touchez Lire pour démarrer la musique.");
                }
              },
              onAutoplayBlocked: () => {
                setPlaying(false);
                setMessage("Touchez Lire pour écouter la musique.");
              },
              onStateChange: (event: YouTubeEvent) => {
                if (
                  window.YT &&
                  event.data === window.YT.PlayerState.ENDED
                ) {
                  if (tracksRef.current.length > 1) {
                    loadTrack(indexRef.current + 1);
                  } else {
                    setPlaying(false);
                  }
                }
              },
            },
          }
        );
      } catch {
        setMessage("Le lecteur YouTube n'a pas pu être initialisé.");
      }
    };

    void initialize();

    return () => {
      cancelled = true;
    };
  }, [tracks, loadTrack]);

  // Si la playlist change pendant la visite, charger la nouvelle première piste.
  useEffect(() => {
    if (
      tracks.length &&
      playerRef.current &&
      readyRef.current
    ) {
      loadTrack(0);
    }
  }, [tracks, loadTrack]);

  useEffect(() => {
    return () => {
      readyRef.current = false;

      if (playerRef.current) {
        try {
          playerRef.current.stopVideo();
          playerRef.current.destroy();
        } catch {
          // Le lecteur peut déjà avoir été détruit par le navigateur.
        }

        playerRef.current = null;
      }
    };
  }, []);

  const play = () => {
    if (!playerRef.current || !readyRef.current) {
      setMessage("Le lecteur est en cours de préparation. Réessaie.");
      return;
    }

    inactiveRef.current = false;
    playerRef.current.unMute();
    playerRef.current.setVolume(70);
    playerRef.current.playVideo();
    setPlaying(true);
    setMessage("");
  };

  const pause = () => {
    inactiveRef.current = true;
    playerRef.current?.pauseVideo();
    setPlaying(false);
  };

  const stop = () => {
    inactiveRef.current = true;
    playerRef.current?.stopVideo();
    setPlaying(false);
  };

  const currentTrack = tracks[currentIndex];

  return (
    <section className="relative mb-10 overflow-hidden rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="mb-4 flex items-center gap-3">
        <div className="rounded-xl bg-emerald-100 p-3 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
          <Music size={22} />
        </div>

        <div>
          <h2 className="text-lg font-black">
            Ambiance musicale
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {mode === "paid"
              ? "Sélection musicale de cette entreprise"
              : "Musique gratuite commune de CODE"}
          </p>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">
          Chargement de la musique...
        </p>
      ) : (
        <>
          <div className="mb-3">
            <p className="font-semibold">
              {currentTrack?.title || "Musique indisponible"}
            </p>

            {currentTrack?.description && (
              <p className="mt-1 text-sm text-slate-500">
                {currentTrack.description}
              </p>
            )}
          </div>

          <div
            ref={containerRef}
            className="pointer-events-none absolute left-0 top-0 h-[200px] w-[200px] overflow-hidden opacity-0"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={play}
              disabled={!tracks.length}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-40"
            >
              <Play size={17} />
              Lire
            </button>

            <button
              type="button"
              onClick={pause}
              disabled={!tracks.length}
              className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-bold disabled:opacity-40"
            >
              <Pause size={17} />
              Pause
            </button>

            <button
              type="button"
              onClick={stop}
              disabled={!tracks.length}
              className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-bold disabled:opacity-40"
            >
              <Square size={16} />
              Arrêter
            </button>

            <button
              type="button"
              onClick={nextTrack}
              disabled={tracks.length < 2}
              className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-bold disabled:opacity-40"
            >
              <SkipForward size={17} />
              Suivant
            </button>
          </div>

          {tracks.length > 1 && (
            <p className="mt-3 text-xs text-slate-500">
              Morceau {currentIndex + 1} sur {tracks.length}
            </p>
          )}

          {message && (
            <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">
              {message}
            </p>
          )}
        </>
      )}
    </section>
  );
};

export default VitrineMusicPlayer;
