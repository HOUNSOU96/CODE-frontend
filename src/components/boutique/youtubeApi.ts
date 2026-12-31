let youtubeApiPromise: Promise<void> | null = null;

export function loadYouTubeApi(): Promise<void> {
  if ((window as any).YT?.Player) return Promise.resolve();
  if (youtubeApiPromise) return youtubeApiPromise;

  youtubeApiPromise = new Promise<void>((resolve, reject) => {
    const previous = (window as any).onYouTubeIframeAPIReady;

    const timeout = window.setTimeout(() => {
      youtubeApiPromise = null;
      reject(new Error("Délai de chargement YouTube dépassé."));
    }, 15000);

    (window as any).onYouTubeIframeAPIReady = () => {
      try {
        previous?.();
      } finally {
        window.clearTimeout(timeout);
        if ((window as any).YT?.Player) {
          resolve();
        } else {
          youtubeApiPromise = null;
          reject(new Error("API YouTube indisponible."));
        }
      }
    };

    let script = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );

    if (!script) {
      script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeout);
        youtubeApiPromise = null;
        reject(new Error("Impossible de charger YouTube."));
      };
      document.head.appendChild(script);
    }
  });

  return youtubeApiPromise;
}
