import React, { useEffect, useRef, useState } from "react";
import { Music, Play, Pause, Volume2 } from "lucide-react";
import api from "@/utils/axios";
import { loadYouTubeApi } from "@/components/boutique/youtubeApi";

type Track = {
  title: string;
  description?: string | null;
  youtube_video_id: string;
};

const BoutiqueMusicPlayer: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<any>(null);
  const inactiveRef = useRef(false);
  const [track, setTrack] = useState<Track | null>(null);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [muted, setMuted] = useState(false);
  const [message, setMessage] = useState("Chargement de la musique...");

  useEffect(() => {
    let cancelled = false;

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

    const initialize = async () => {
      try {
        const response = await api.get(
          "/api/boutique/musique/public/musique-gratuite"
        );

        const music: Track | null = response.data?.default_music;

        if (!music || !/^[a-zA-Z0-9_-]{11}$/.test(music.youtube_video_id)) {
          if (!cancelled) {
            setMessage("Aucune musique gratuite n'est configurée actuellement.");
          }
          return;
        }

        if (cancelled) return;
        setTrack(music);

        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => resolve())
        );

        await loadYouTubeApi();

        if (cancelled || !containerRef.current) return;

        playerRef.current = new (window as any).YT.Player(
          containerRef.current,
          {
            width: "100%",
            height: "200",
            videoId: music.youtube_video_id,
            playerVars: {
              playsinline: 1,
              controls: 0,
              rel: 0,
              autoplay: 0,
            },
            events: {
              onReady: (event: any) => {
                if (cancelled) return;

                setReady(true);

                try {
                  if (
                    !inactiveRef.current &&
                    document.visibilityState === "visible" &&
                    document.hasFocus()
                  ) {
                    event.target.unMute();
                    event.target.setVolume(70);
                    event.target.playVideo();
                    setMuted(false);
                    setMessage("Démarrage automatique de la musique...");
                  } else {
                    event.target.pauseVideo();
                    setPlaying(false);
                  }
                } catch {
                  setMuted(true);
                  setMessage("Touchez Activer le son pour écouter la musique.");
                }
              },

              onStateChange: (event: any) => {
                if (cancelled) return;

                if (event.data === 1) {
                  setPlaying(true);
                  setMessage("");
                } else if (event.data === 2 || event.data === 0) {
                  setPlaying(false);
                }
              },

              onError: () => {
                if (!cancelled) {
                  setPlaying(false);
                  setMessage("Impossible de lire cette musique. Vérifiez la vidéo YouTube.");
                }
              },

              onAutoplayBlocked: () => {
                if (!cancelled) {
                  setPlaying(false);
                  setMuted(true);
                  setMessage("Touchez Activer le son pour démarrer la musique.");
                }
              },
            },
          }
        );
      } catch (error) {
        console.error("Erreur lecteur musical CODE :", error);

        if (!cancelled) {
          setMessage("Impossible de charger la musique. Réessayez.");
        }
      }
    };

    void initialize();

    return () => {
      cancelled = true;
      window.removeEventListener("blur", pausePlayback);
      window.removeEventListener("pagehide", pausePlayback);
      document.removeEventListener("visibilitychange", handleVisibility);

      try {
        playerRef.current?.destroy();
      } catch {
        // Le lecteur peut déjà être détruit.
      }

      playerRef.current = null;
    };
  }, []);

  const toggle = () => {
    const player = playerRef.current;

    if (!player || !ready) return;

    try {
      if (muted) {
        inactiveRef.current = false;
        player.unMute();
        player.setVolume(70);
        setMuted(false);
        player.playVideo();
        setMessage("Son activé.");
        return;
      }

      if (playing) {
        inactiveRef.current = true;
        player.pauseVideo();
      } else {
        inactiveRef.current = false;
        player.playVideo();
      }
    } catch (error) {
      console.error("Erreur commande lecteur musical :", error);
      setMessage("Impossible de commander la lecture.");
    }
  };

  if (!track) {
    return (
      <section className="mb-6 rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <Music className="text-emerald-700" />
          <div>
            <p className="font-bold">Ambiance musicale CODE</p>
            <p className="text-xs text-slate-500">{message}</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative mb-6 overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-4 shadow-sm dark:border-slate-700 dark:from-slate-900 dark:to-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-700 p-3 text-white">
            <Music size={22} />
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Ambiance musicale CODE
            </p>
            <h2 className="font-black text-slate-900 dark:text-white">
              {track.title}
            </h2>
            {track.description && (
              <p className="text-xs text-slate-500">{track.description}</p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={toggle}
          disabled={!ready}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
        >
          {muted ? (
            <><Volume2 size={18} /> Activer le son</>
          ) : playing ? (
            <><Pause size={18} /> Pause</>
          ) : (
            <><Play size={18} /> Lire</>
          )}
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
        <Volume2 size={15} />
        {message || (playing ? "Lecture en cours" : "Musique en pause")}
      </div>

      <div
        ref={containerRef}
        className="pointer-events-none absolute left-0 top-0 h-[200px] w-[200px] overflow-hidden opacity-0"
        aria-hidden="true"
      />
    </section>
  );
};

export default BoutiqueMusicPlayer;
