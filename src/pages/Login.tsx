// 📁 src/pages/Login.tsx

import React, { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Eye, EyeOff, WifiOff, QrCode, Camera, X, ShieldCheck } from "lucide-react";
import { BrowserQRCodeReader } from "@zxing/browser";
import InstallPWA from "@/components/InstallPWA";
import { motion } from "framer-motion";
import { syncOfflineQueue } from "@/offline/syncQueue";

const ADMINS = [
  "deogratiashounsou@gmail.com",
  "admin2@example.com",
  "admin3@exemple.com",
];

// ============================================================
// COMPOSANT
// ============================================================

const Login: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [erreurLocal, setErreurLocal] = useState("");
  const [loading, setLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [blink, setBlink] = useState(false);

  const [showQrScanner, setShowQrScanner] = useState(false);
  const [qrScanning, setQrScanning] = useState(false);
  const [qrPollSecret, setQrPollSecret] = useState("");
  const [qrStatus, setQrStatus] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scannerControlsRef = useRef<{ stop: () => void } | null>(null);
  const qrConsumedRef = useRef(false);

  // ============================================================
  // ÉTAT DE LA CONNEXION INTERNET
  // ============================================================

  const [isOffline, setIsOffline] = useState<boolean>(() => {
    if (typeof navigator === "undefined") {
      return false;
    }

    return !navigator.onLine;
  });

  const {
    loginWithPassword,
    erreur,
    setErreur,
    setUser,
  } = useAuth();

  const navigate = useNavigate();

  const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:8000";

  // ============================================================
  // DÉTECTION DE LA CONNEXION INTERNET
  // ============================================================

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
    };

    const handleOffline = () => {
      setIsOffline(true);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // ============================================================
  // DÉTECTION DE LA SAISIE DU MOT DE PASSE
  // ============================================================

  useEffect(() => {
    if (!password) {
      setIsTyping(false);
      return;
    }

    setIsTyping(true);

    const timer = setTimeout(() => {
      setIsTyping(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, [password]);

  // ============================================================
  // CLIGNEMENT AUTOMATIQUE
  // ============================================================

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let blinkTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleBlink = () => {
      const timeout = Math.random() * 3000 + 2000;

      timer = setTimeout(() => {
        setBlink(true);

        blinkTimer = setTimeout(() => {
          setBlink(false);
        }, 200);

        scheduleBlink();
      }, timeout);
    };

    scheduleBlink();

    return () => {
      if (timer) {
        clearTimeout(timer);
      }

      if (blinkTimer) {
        clearTimeout(blinkTimer);
      }
    };
  }, []);

  // ============================================================
  // CONNEXION
  // ============================================================

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // ----------------------------------------------------------
    // VÉRIFICATION HORS LIGNE
    // ----------------------------------------------------------

    if (!navigator.onLine) {
      setErreurLocal(
        "Vous êtes actuellement hors ligne. La connexion nécessite une connexion Internet."
      );

      setIsOffline(true);
      return;
    }

    setLoading(true);
    setErreurLocal("");
    setErreur(null);

    try {
      const res = await fetch(
        `${API_URL}/api/auth/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            password,
          }),
        }
      );

      let data: any = null;

      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!res.ok) {
        // ======================================================
        // UTILISATEUR BLOQUÉ
        // ======================================================

        if (data?.detail === "USER_BLOCKED") {
          setErreurLocal(
            "Votre compte a été bloqué. Contactez un administrateur."
          );
        }

        // ======================================================
        // UTILISATEUR NON VALIDÉ
        // ======================================================

        else if (data?.detail === "USER_NOT_VALIDATED") {
          setErreurLocal(
            "Votre compte n'est pas encore validé. Veuillez vérifier vos emails ou vous inscrire."
          );
        }

        // ======================================================
        // AUTRE ERREUR
        // ======================================================

        else {
          setErreurLocal(
            data?.detail ||
              "Email ou mot de passe incorrect."
          );
        }

        return;
      }

      // ========================================================
      // CONNEXION RÉUSSIE
      // ========================================================

      if (data?.access_token && data?.user) {
        const token = data.access_token;

        // ======================================================
        // DÉTECTION ADMIN
        // ======================================================

        const userEmail =
          typeof data.user.email === "string"
            ? data.user.email.toLowerCase()
            : "";

        const dataUser = {
          ...data.user,

          is_admin: ADMINS
            .map((e) => e.toLowerCase())
            .includes(userEmail),
        };

        // ======================================================
        // ENREGISTREMENT DANS AUTH CONTEXT
        // ======================================================

        loginWithPassword(token, dataUser);
        setUser(dataUser);

        // ======================================================
        // SYNCHRONISATION DES DONNÉES HORS LIGNE
        //
        // La connexion vient d'être établie.
        // Le token est maintenant disponible pour les requêtes
        // authentifiées effectuées par syncOfflineQueue().
        //
        // Une erreur de synchronisation ne doit jamais empêcher
        // l'utilisateur de se connecter.
        // ======================================================

        try {
          await syncOfflineQueue();

          console.log(
            "🔄 Synchronisation hors ligne effectuée après connexion."
          );
        } catch (syncError) {
          console.error(
            "⚠️ Erreur lors de la synchronisation hors ligne :",
            syncError
          );
        }

        // ======================================================
        // NOTIFICATION DE CONNEXION
        // ======================================================

        try {
          await fetch(
            `${API_URL}/api/notify/connect`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                email: dataUser.email,
              }),
            }
          );
        } catch (notificationError) {
          // La notification ne doit jamais empêcher
          // une connexion réussie.
          console.error(
            "Erreur notification connexion :",
            notificationError
          );
        }

        // ======================================================
        // REDIRECTION SELON LE RÔLE
        // ======================================================

        if (
          dataUser.enseignant &&
          dataUser.enseignant_actif &&
          !dataUser.teacher_profile_validated
        ) {
          navigate("/enseignant/profil");
        } else if (
          dataUser.enseignant &&
          dataUser.enseignant_actif
        ) {
          navigate("/enseignant");
        } else if (dataUser.is_admin) {
          navigate("/liste-inscrits");
        } else {
          navigate("/page2");
        }
      } else {
        throw new Error(
          "Réponse invalide du serveur"
        );
      }
    } catch (err: any) {
      // ========================================================
      // ERREUR RÉSEAU
      // ========================================================

      if (!navigator.onLine) {
        setIsOffline(true);

        setErreurLocal(
          "Connexion Internet perdue. Veuillez vérifier votre connexion puis réessayer."
        );
      } else {
        setErreurLocal(
          err?.message ||
            "Erreur lors de la connexion."
        );
      }
    } finally {
      setLoading(false);
    }
  };


  // ============================================================
  // CONNEXION SÉCURISÉE PAR QR CODE
  // ============================================================

  const stopQrCamera = () => {
    scannerControlsRef.current?.stop();
    scannerControlsRef.current = null;
  };

  useEffect(() => {
    if (!qrScanning || !videoRef.current) return;

    let active = true;
    qrConsumedRef.current = false;
    const reader = new BrowserQRCodeReader();

    reader.decodeFromVideoDevice(
      undefined,
      videoRef.current,
      async (result) => {
        if (!active || !result || qrConsumedRef.current) return;

        qrConsumedRef.current = true;
        setQrScanning(false);
        setQrStatus("Code détecté. Vérification sécurisée...");
        stopQrCamera();

        try {
          const response = await fetch(
            `${API_URL}/api/auth/qr-login/consume`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                token: result.getText(),
                device_label: navigator.userAgent.slice(0, 180),
              }),
            }
          );

          const data = await response.json().catch(() => null);

          if (!response.ok) {
            throw new Error(data?.detail || "QR CODE invalide ou expiré.");
          }

          if (data?.status !== "pending_approval" || !data?.poll_secret) {
            throw new Error("Réponse QR invalide du serveur.");
          }

          setQrStatus(
            "Demande envoyée. Confirmez la connexion depuis votre appareil titulaire."
          );
          setQrPollSecret(data.poll_secret);
        } catch (err: any) {
          setQrStatus(err?.message || "Impossible de vérifier le QR CODE.");
          setShowQrScanner(true);
        }
      }
    ).then((controls) => {
      if (active) {
        scannerControlsRef.current = controls;
      } else {
        controls.stop();
      }
    }).catch((err) => {
      if (!active) return;
      setQrScanning(false);
      setQrStatus(
        "Caméra inaccessible. Vérifiez les autorisations du navigateur."
      );
      console.error("Erreur scanner QR :", err);
    });

    return () => {
      active = false;
      stopQrCamera();
    };
  }, [qrScanning, API_URL]);

  // Vérification périodique de l'approbation
  useEffect(() => {
    if (!qrPollSecret) return;

    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    const pollResult = async () => {
      if (!active) return;

      try {
        const response = await fetch(
          `${API_URL}/api/auth/qr-login/result`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ poll_secret: qrPollSecret }),
          }
        );

        const data = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(data?.detail || "Erreur de vérification QR.");
        }

        if (!active) return;

        if (data?.status === "approved" && data?.access_token && data?.user) {
          const userEmail =
            typeof data.user.email === "string"
              ? data.user.email.toLowerCase()
              : "";

          const dataUser = {
            ...data.user,
            is_admin:
              Boolean(data.user.is_admin) ||
              ADMINS.some((e) => e.toLowerCase() === userEmail),
          };

          setQrPollSecret("");
          setQrStatus("Connexion autorisée. Ouverture de votre espace...");

          loginWithPassword(data.access_token, dataUser);
          setUser(dataUser);

          syncOfflineQueue().catch((err) =>
            console.error("Synchronisation QR :", err)
          );

          fetch(`${API_URL}/api/notify/connect`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: dataUser.email }),
          }).catch(() => {});

          if (
            dataUser.enseignant &&
            dataUser.enseignant_actif &&
            !dataUser.teacher_profile_validated
          ) {
            navigate("/enseignant/profil");
          } else if (dataUser.enseignant && dataUser.enseignant_actif) {
            navigate("/enseignant");
          } else if (dataUser.is_admin) {
            navigate("/liste-inscrits");
          } else {
            navigate("/page2");
          }
          return;
        }

        if (data?.status === "rejected") {
          setQrPollSecret("");
          setQrStatus("La demande de connexion a été refusée.");
          return;
        }

        if (data?.status === "expired") {
          setQrPollSecret("");
          setQrStatus("La demande a expiré. Veuillez recommencer.");
          return;
        }
      } catch (err) {
        if (!active) return;
        console.error("Vérification QR :", err);
        setQrStatus("Connexion au serveur interrompue. Nouvelle tentative...");
      }

      if (active) timer = setTimeout(pollResult, 1800);
    };

    pollResult();

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [qrPollSecret, API_URL, loginWithPassword, setUser, navigate]);

  useEffect(() => {
    return () => stopQrCamera();
  }, []);

  // ============================================================
  // AFFICHAGE
  // ============================================================

  return (
    <div className="min-h-screen flex flex-col bg-transparent">

      {/* ======================================================
          INSTALLATION PWA
      ====================================================== */}

      <InstallPWA />

      {/* ======================================================
          INDICATEUR HORS LIGNE
      ====================================================== */}

      {isOffline && (
        <motion.div
          initial={{
            opacity: 0,
            y: -20,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          className="
            fixed
            top-3
            left-1/2
            -translate-x-1/2
            z-50
            flex
            items-center
            gap-2
            px-4
            py-2
            rounded-full
            bg-gray-900
            text-gray-200
            text-xs
            sm:text-sm
            shadow-lg
            pointer-events-none
          "
        >
          <WifiOff className="w-4 h-4" />
          Mode hors ligne
        </motion.div>
      )}

      {/* ======================================================
          CONTENU PRINCIPAL
      ====================================================== */}

      <main className="flex-grow flex items-center justify-center px-4 py-10">

        <motion.form
          onSubmit={handleSubmit}
          initial={{
            opacity: 0,
            y: 25,
            scale: 0.98,
          }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1,
          }}
          transition={{
            duration: 0.5,
            ease: "easeOut",
          }}
          className="
            bg-white
            dark:bg-gray-900
            p-6
            sm:p-8
            rounded-2xl
            shadow-lg
            w-full
            max-w-md
            space-y-6
          "
          aria-label="Formulaire de connexion"
        >

          {/* ==================================================
              TITRE
          ================================================== */}

          <motion.h2
            initial={{
              opacity: 0,
              y: -10,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              delay: 0.15,
              duration: 0.4,
            }}
            className="
              text-3xl
              font-extrabold
              text-center
              text-blue-700
              dark:text-white
              tracking-tight
            "
          >
            Connexion à CODE
          </motion.h2>

          {/* ==================================================
              EMAIL
          ================================================== */}


          {/* CONNEXION PAR QR CODE */}
          <section className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-4 dark:border-emerald-900 dark:from-emerald-950/40 dark:to-gray-900">
            <button
              type="button"
              disabled={Boolean(qrPollSecret)}
              onClick={() => {
                setQrStatus("");
                setShowQrScanner((value) => !value);
                setQrScanning(false);
              }}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-emerald-700 px-4 py-3 font-bold text-white shadow-md transition hover:bg-emerald-800 disabled:opacity-60"
            >
              <QrCode size={21} />
              Se connecter avec QR CODE
            </button>

            {showQrScanner && (
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-slate-800 dark:text-white">
                    Scanner un QR CODE CODE
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQrScanning(false);
                      setShowQrScanner(false);
                      setQrStatus("");
                      setQrPollSecret("");
                      stopQrCamera();
                    }}
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
                    aria-label="Fermer le scanner"
                  >
                    <X size={19} />
                  </button>
                </div>

                <div className="overflow-hidden rounded-xl bg-black">
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="aspect-video w-full object-cover"
                  />
                </div>

                {!qrScanning && !qrPollSecret && (
                  <button
                    type="button"
                    onClick={() => {
                      setQrStatus("Initialisation de la caméra...");
                      setQrScanning(true);
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-600 px-4 py-3 font-bold text-emerald-700 transition hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-950"
                  >
                    <Camera size={19} />
                    Activer la caméra
                  </button>
                )}

                {qrPollSecret && (
                  <div className="rounded-xl bg-emerald-100 p-3 text-center text-sm font-semibold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
                    <ShieldCheck className="mx-auto mb-2" size={25} />
                    En attente de l'autorisation sur votre appareil titulaire...
                  </div>
                )}

                {qrStatus && (
                  <p role="status" className="text-center text-sm font-medium text-slate-700 dark:text-slate-200">
                    {qrStatus}
                  </p>
                )}
              </div>
            )}
          </section>

          <div>
            <label
              htmlFor="email"
              className="
                block
                text-sm
                font-semibold
                text-gray-700
                dark:text-gray-300
              "
            >
              Adresse Email
            </label>

            <input
              id="email"
              type="email"
              placeholder="nom@exemple.com"
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
              required
              autoFocus
              autoComplete="email"
              className="
                mt-1
                w-full
                px-4
                py-2
                rounded-lg
                border
                border-gray-300
                dark:border-gray-700
                focus:outline-none
                focus:ring-2
                focus:ring-blue-500
                dark:bg-gray-800
                dark:text-white
                transition
              "
            />
          </div>

          {/* ==================================================
              MOT DE PASSE
          ================================================== */}

          <div className="relative">

            <label
              htmlFor="password"
              className="
                block
                text-sm
                font-semibold
                text-gray-700
                dark:text-gray-300
              "
            >
              Mot de passe
            </label>

            <input
              id="password"
              type={
                showPassword
                  ? "text"
                  : "password"
              }
              placeholder="Mot de passe"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              required
              autoComplete="current-password"
              className="
                mt-1
                w-full
                px-4
                py-2
                rounded-lg
                border
                border-gray-300
                dark:border-gray-700
                focus:outline-none
                focus:ring-2
                focus:ring-blue-500
                dark:bg-gray-800
                dark:text-white
                pr-10
                transition
              "
            />

            <button
              type="button"
              aria-label={
                showPassword
                  ? "Masquer le mot de passe"
                  : "Afficher le mot de passe"
              }
              aria-pressed={showPassword}
              onClick={() =>
                setShowPassword(
                  !showPassword
                )
              }
              className="
                absolute
                right-3
                top-1/2
                transform
                -translate-y-1/2
                w-6
                h-6
                text-gray-700
                dark:text-gray-300
                hover:text-blue-600
                dark:hover:text-blue-400
                transition
              "
            >
              <div className="relative w-full h-full">

                {showPassword ? (
                  <EyeOff size={20} />
                ) : (
                  <Eye size={20} />
                )}

                <motion.div
                  className="
                    absolute
                    top-0
                    left-0
                    w-full
                    h-full
                    bg-gray-900
                    dark:bg-gray-200
                    origin-top
                    rounded
                    pointer-events-none
                  "
                  animate={{
                    scaleY:
                      isTyping || blink
                        ? [0, 1, 0]
                        : 0,
                  }}
                  transition={{
                    duration: 0.2,
                  }}
                />

              </div>
            </button>

          </div>

          {/* ==================================================
              ERREUR
          ================================================== */}

          {(erreur || erreurLocal) && (
            <motion.p
              initial={{
                opacity: 0,
                y: -5,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              className="
                text-sm
                text-red-600
                dark:text-red-400
                text-center
                leading-relaxed
              "
              role="alert"
            >
              {erreurLocal || erreur}
            </motion.p>
          )}

          {/* ==================================================
              CONNEXION
          ================================================== */}

          <motion.button
            type="submit"
            disabled={loading}
            whileTap={
              !loading
                ? { scale: 0.98 }
                : undefined
            }
            className="
              mt-4
              w-full
              py-3
              rounded-lg
              bg-blue-600
              hover:bg-blue-700
              active:bg-blue-800
              text-white
              font-semibold
              transition
              disabled:opacity-50
              disabled:cursor-not-allowed
              shadow-sm
              hover:shadow-md
            "
          >
            {loading
              ? "Connexion en cours..."
              : "Se connecter"}
          </motion.button>

          {/* ==================================================
              ACTIVATION
          ================================================== */}

          <Link
            to="/activation"
            className="
              block
              w-full
              text-center
              py-3
              rounded-lg
              border
              border-blue-600
              text-blue-600
              hover:bg-blue-50
              dark:hover:bg-blue-950
              font-semibold
              transition
            "
          >
            📚 Activer mon document CODE
          </Link>

          {/* ==================================================
              PROJETS
          ================================================== */}

          <button
            type="button"
            onClick={() =>
              navigate("/projets")
            }
            className="
              block
              w-full
              text-center
              py-3
              rounded-lg
              border
              border-purple-600
              text-purple-600
              hover:bg-purple-50
              dark:hover:bg-purple-950
              font-semibold
              transition
            "
          >
            💡 Découvrir les projets et idées
          </button>

        </motion.form>

      </main>

      {/* ======================================================
          PIED DE PAGE
      ====================================================== */}

      <footer
        className="
          py-6
          bg-transparent
          border-t
          border-gray-200
          dark:border-gray-700
        "
      >
        <div className="max-w-md mx-auto text-center px-4">

          <p className="text-gray-700 dark:text-gray-300 mb-3">
            Pas encore de compte ?
          </p>

          <Link
            to="/inscription"
            className="
              inline-block
              px-8
              py-3
              bg-green-600
              hover:bg-green-700
              active:bg-green-800
              text-white
              font-semibold
              rounded-lg
              transition
              shadow-sm
              hover:shadow-md
            "
          >
            S’inscrire
          </Link>

        </div>
      </footer>

    </div>
  );
};

export default Login;