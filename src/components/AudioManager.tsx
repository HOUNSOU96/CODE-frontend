import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

// Playlist de musiques
const audioPlaylist = [
  "/sounds/hymne.mp3",
  "/sounds/hymnefon.mp3",
  "/sounds/hymneadja.mp3",
  "/sounds/conference.mp3",
];

// Pages où la musique doit s’arrêter automatiquement
const shouldPauseAudio = ["/activation", "/accueil", "/inscription", "/remediationvideo", "/enseignant/mes-videos", "/entreprise/", "/boutique"];

// Global audio partagé
let globalAudio: HTMLAudioElement | null = null;

const AudioManager: React.FC = () => {
  const location = useLocation();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 2300);
  };

  /** Choisir un morceau aléatoire */
  const playRandomTrack = () => {
    if (!globalAudio) return;
    const randomIndex = Math.floor(Math.random() * audioPlaylist.length);
    globalAudio.src = audioPlaylist[randomIndex];
    globalAudio.play().then(() => setIsPlaying(true)).catch(() => {});
  };

  /** Initialisation unique de l’audio */
  useEffect(() => {
    if (!globalAudio) {
      globalAudio = new Audio(
        audioPlaylist[Math.floor(Math.random() * audioPlaylist.length)]
      );
      globalAudio.loop = false;
      globalAudio.addEventListener("ended", playRandomTrack);
    }
    audioRef.current = globalAudio;
  }, []);

  /** --- 🎧 Auto pause selon la page --- */
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const path = location.pathname.toLowerCase();
    const mustPause = shouldPauseAudio.some((p) => path.includes(p));

    if (mustPause && !audio.paused) {
      audio.pause();
      setIsPlaying(false);
    } else if (!mustPause && audio.paused) {
      audio.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  }, [location.pathname]);

  /** --- 🛑 Pause AUTOMATIQUE quand l'utilisateur quitte CODE --- */
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const pauseAudio = () => {
      if (!audio.paused) {
        audio.pause();
        setIsPlaying(false);
      }
    };

    const resumeAudio = () => {
      const path = location.pathname.toLowerCase();
      const mustPause = shouldPauseAudio.some((p) => path.includes(p));
      if (!mustPause && audio.paused) {
        audio.play().then(() => setIsPlaying(true)).catch(() => {});
      }
    };

    // Onglet réduit / caché
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") pauseAudio();
      else resumeAudio();
    };

    // Quand l’utilisateur clique ailleurs
    const handleBlur = () => pauseAudio();
    const handleFocus = () => resumeAudio();

    // Fermeture de l’onglet
    const handleUnload = () => pauseAudio();

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("beforeunload", handleUnload);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("beforeunload", handleUnload);
    };
  }, [location.pathname]);

  /** --- Bouton manuel --- */
  const handleToggleAudio = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      audio.play().then(() => {
        setIsPlaying(true);
        showNotification("▶️ Musique reprise");
      });
    } else {
      audio.pause();
      setIsPlaying(false);
      showNotification("⏸️ Musique en pause");
    }
  };

  /** --- Le bouton n’apparait que sur /page2 --- */
  const isVisible = location.pathname.toLowerCase() === "/page2";
  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 bg-white/90 dark:bg-gray-800 rounded-xl shadow-lg p-4 flex flex-col items-center gap-2 w-[160px]">
      <button
        onClick={handleToggleAudio}
        className="w-full text-sm font-semibold text-gray-800 dark:text-white bg-blue-100 dark:bg-blue-900 px-4 py-2 rounded-md hover:bg-blue-200 dark:hover:bg-blue-800 transition"
      >
        {isPlaying ? "⏸️ Pause" : "▶️ Play"}
      </button>

      <div className="text-[11px] text-gray-500 dark:text-gray-400 italic text-center">
        {isPlaying ? "Lecture en cours..." : "Cliquez pour reprendre."}
      </div>

      {notification && (
        <div className="absolute top-[-40px] right-0 bg-black/80 text-white text-xs px-3 py-1 rounded shadow-lg">
          {notification}
        </div>
      )}
    </div>
  );
};

export default AudioManager;
