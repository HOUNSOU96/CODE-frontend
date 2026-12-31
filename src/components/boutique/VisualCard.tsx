import React, { useRef, useState } from "react";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import {
  Download,
  Loader2,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import QRCode from "qrcode";
import CarteQRCode, { cardVerificationUrl } from "@/components/boutique/CarteQRCode";

export type Card = {
  id: number;
  card_number?: string;
  status: string;
  business_name?: string;
  business_id?: number;
  profession?: string;
  requested_at?: string;
  validated_at?: string;
};

const statusLabel: Record<string, string> = {
  pending: "En attente",
  active: "Active",
  approved: "Approuvée",
  rejected: "Rejetée",
  blocked: "Bloquée",
};

const statusColor: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  active: "bg-emerald-100 text-emerald-800",
  approved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
  blocked: "bg-red-100 text-red-800",
};

const VisualCard: React.FC<{
  card: Card;
  holderName: string;
  kind: "personnelle" | "client" | "professionnelle";
}> = ({ card, holderName, kind }) => {
  const [flipped, setFlipped] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [previewMarkup, setPreviewMarkup] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState("");

  const openCardPreview = (
    side: "front" | "back",
    ref: React.RefObject<HTMLDivElement>
  ) => {
    if (!ref.current) return;

    const clone = ref.current.cloneNode(true) as HTMLDivElement;
    clone.style.width = "100%";
    clone.style.height = "100%";
    clone.style.aspectRatio = "85.6 / 54";
    clone.style.maxWidth = "100%";
    clone.style.boxSizing = "border-box";
    clone.style.overflow = "hidden";
    clone.style.borderRadius = "20px";
    clone.style.boxShadow = "none";
    clone.style.position = "relative";
    clone.style.transform = "none";
    clone.style.backfaceVisibility = "visible";
    clone.style.webkitBackfaceVisibility = "visible";
    clone.style.display = "block";

    setPreviewTitle(side === "front" ? "Recto de la carte" : "Verso de la carte");
    setPreviewMarkup(clone.outerHTML);
  };

  const frontExportRef = useRef<HTMLDivElement>(null);
  const backExportRef = useRef<HTMLDivElement>(null);
  const frontPreviewRef = useRef<HTMLDivElement>(null);
  const backPreviewRef = useRef<HTMLDivElement>(null);

  const label = statusLabel[card.status] || card.status;
  const color = statusColor[card.status] || "bg-slate-100 text-slate-700";

  const downloadCard = async () => {
    if (!frontExportRef.current || !backExportRef.current || exporting) return;

    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    // Préouvrir un onglet pendant le clic utilisateur pour les mobiles.
    const mobileWindow = isMobile ? window.open("about:blank", "_blank") : null;

    setExporting(true);

    try {
      await document.fonts.ready;

      // Générer explicitement le QR PNG avant toute capture.
      if (card.card_number) {
        const qrType = kind === "personnelle"
          ? "personal"
          : kind === "client"
            ? "customer"
            : "business";

        const qrDataUrl = await QRCode.toDataURL(
          cardVerificationUrl(qrType, card.card_number),
          {
            width: 760,
            margin: 3,
            errorCorrectionLevel: "H",
            color: {
              dark: "#000000",
              light: "#FFFFFF",
            },
          }
        );

        const qrContainer = backExportRef.current.querySelector(
          "[data-card-qr]"
        ) as HTMLDivElement | null;

        if (!qrContainer) {
          throw new Error("Emplacement QR introuvable dans le verso.");
        }

        qrContainer.replaceChildren();

        const qrImage = document.createElement("img");
        qrImage.src = qrDataUrl;
        qrImage.alt = "QR code de vérification CODE";
        qrImage.width = 230;
        qrImage.height = 230;
        qrImage.style.cssText =
          "display:block;width:230px;height:230px;object-fit:fill";
        qrContainer.appendChild(qrImage);

        await qrImage.decode();

        if (!qrImage.naturalWidth) {
          throw new Error("QR code PNG invalide.");
        }
      }

      // Attendre la génération et le chargement de toutes les images.
      const waitForExportImages = async (root: HTMLElement) => {
        const deadline = Date.now() + 15000;

        const qrContainers = Array.from(
          root.querySelectorAll("[data-card-qr]")
        );

        while (qrContainers.some((container) => {
          const image = container.querySelector("img") as HTMLImageElement | null;
          return !image || !image.complete || image.naturalWidth === 0;
        })) {
          if (Date.now() > deadline) {
            throw new Error("Le QR code n'a pas terminé sa génération.");
          }
          await new Promise(resolve => setTimeout(resolve, 100));
        }

        const images = Array.from(root.querySelectorAll("img"));

        await Promise.all(images.map(async (image) => {
          if (!image.complete) {
            await new Promise<void>((resolve, reject) => {
              image.onload = () => resolve();
              image.onerror = () => reject(
                new Error("Une image de la carte n'a pas pu être chargée.")
              );
            });
          }

          if (!image.naturalWidth) {
            throw new Error("Image vide dans la carte exportée.");
          }

          if (image.decode) await image.decode();
        }));
      };

      await waitForExportImages(frontExportRef.current);
      await waitForExportImages(backExportRef.current);

      const options = {
        scale: 3,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
        onclone: (clonedDocument: Document) => {
          const exportRoot = clonedDocument.querySelector(
            "[data-card-export-root]"
          ) as HTMLElement | null;

          if (exportRoot) {
            exportRoot.style.position = "fixed";
            exportRoot.style.left = "0";
            exportRoot.style.top = "0";
            exportRoot.style.opacity = "1";
            exportRoot.style.zIndex = "999999";
            exportRoot.style.pointerEvents = "none";
          }
        },
      };

      const frontCanvas = await html2canvas(frontExportRef.current, options);
      const backCanvas = await html2canvas(backExportRef.current, options);

      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: [85.6, 54],
        compress: true,
      });

      pdf.addImage(
        frontCanvas.toDataURL("image/png"),
        "PNG", 0, 0, 85.6, 54
      );

      pdf.addPage([85.6, 54], "landscape");

      pdf.addImage(
        backCanvas.toDataURL("image/png"),
        "PNG", 0, 0, 85.6, 54
      );

      const safeName = (holderName || "Titulaire")
        .normalize("NFD")
        .replace(/[\\u0300-\\u036f]/g, "")
        .replace(/[^a-zA-Z0-9_-]/g, "_");

      const typeName = kind === "personnelle"
        ? "personnelle"
        : kind === "client"
          ? "client"
          : "professionnelle";

      const number = card.card_number || "sans-numero";

      const fileName = `CODE-Carte-${typeName}-${safeName}-${number}.pdf`;

      if (isMobile) {
        // Produire un véritable fichier PDF Blob.
        const pdfBlob = pdf.output("blob");
        const pdfUrl = URL.createObjectURL(pdfBlob);

        if (mobileWindow && !mobileWindow.closed) {
          // Android/iOS : ouvrir le PDF dans un nouvel onglet.
          mobileWindow.location.href = pdfUrl;
        } else {
          // Repli si le navigateur bloque les fenêtres.
          const link = document.createElement("a");
          link.href = pdfUrl;
          link.download = fileName;
          link.target = "_blank";
          link.rel = "noopener";
          document.body.appendChild(link);
          link.click();
          link.remove();
        }

        // Laisser le temps au lecteur PDF de charger le fichier.
        window.setTimeout(() => URL.revokeObjectURL(pdfUrl), 120000);
      } else {
        // Ordinateurs : téléchargement classique.
        pdf.save(fileName);
      }
    } catch (error) {
      if (mobileWindow && !mobileWindow.closed) {
        mobileWindow.close();
      }

      console.error("Erreur téléchargement carte :", error);
      window.alert(
        "Impossible de télécharger la carte. Veuillez réessayer."
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="mx-auto mb-6 w-full max-w-[560px] px-1 sm:px-0">
      <div
        className="relative aspect-[85.6/54] w-full"
        style={{ perspective: "1200px" }}
      >
        <div
          className="absolute inset-0 transition-transform duration-700"
          style={{
            transformStyle: "preserve-3d",
            transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
          }}
        >
          {/* RECTO */}
          <div
            ref={frontPreviewRef}
            className="absolute inset-0 cursor-zoom-in overflow-hidden rounded-2xl bg-white shadow-xl"
            style={{ backfaceVisibility: "hidden" }}
            role="button"
            tabIndex={0}
            aria-label="Agrandir le recto de la carte"
            onClick={() => openCardPreview("front", frontPreviewRef)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openCardPreview("front", frontPreviewRef);
              }
            }}
          >
            <img
              src="/images/recto.png"
              alt="Carte CODE"
              className="h-full w-full object-fill"
            />
            <div className="absolute bottom-2 left-3 rounded-lg bg-black/60 px-3 py-1 text-xs font-bold text-white">
              {card.card_number || "NUMÉRO EN ATTENTE"}
            </div>
          </div>

          {/* VERSO PREMIUM */}
          <div
            ref={backPreviewRef}
            className="absolute inset-0 cursor-zoom-in overflow-hidden rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-[#071525] via-[#102c3a] to-[#064e3b] p-3 text-white shadow-2xl sm:p-4"
            style={{
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
            }}
            role="button"
            tabIndex={0}
            aria-label="Agrandir le verso de la carte"
            onClick={() => openCardPreview("back", backPreviewRef)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openCardPreview("back", backPreviewRef);
              }
            }}
          >
            {/* Décoration de fond */}
            <div className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full border border-emerald-300/10" />
            <div className="pointer-events-none absolute -right-6 -top-10 h-28 w-28 rounded-full border border-emerald-300/10" />
            <div className="pointer-events-none absolute -bottom-16 -left-10 h-36 w-36 rounded-full bg-emerald-400/5 blur-2xl" />

            <div className="relative z-10 flex h-full flex-col justify-between">
              {/* En-tête */}
              <div className="flex items-center justify-between border-b border-white/15 pb-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-300/30 bg-emerald-400/10">
                    <ShieldCheck size={19} className="text-emerald-300" />
                  </div>
                  <div>
                    <p className="text-sm font-black tracking-[0.22em] text-white">
                      CODE
                    </p>
                    <p className="text-[8px] font-medium tracking-[0.18em] text-emerald-200/70">
                      IDENTITÉ NUMÉRIQUE
                    </p>
                  </div>
                </div>

                <span className="rounded-full border border-emerald-300/25 bg-emerald-300/10 px-2.5 py-1 text-[8px] font-bold uppercase tracking-wider text-emerald-200 sm:text-[9px]">
                  {kind === "personnelle"
                    ? "Carte personnelle"
                    : kind === "client"
                      ? "Carte client"
                      : "Carte professionnelle"}
                </span>
              </div>

              {/* Informations du titulaire */}
              <div className="relative z-10 min-w-0 py-2">
                <p className="text-[8px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                  Titulaire de la carte
                </p>
                <p className="mt-1 truncate text-base font-extrabold tracking-wide text-white sm:text-lg">
                  {holderName || "Titulaire CODE"}
                </p>

                {(kind === "client" || kind === "professionnelle") && (
                  <div className="mt-2">
                    <p className="text-[8px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                      {kind === "client" ? "Entreprise associée" : "Entreprise"}
                    </p>
                    <p className="mt-0.5 truncate text-xs font-semibold text-emerald-200 sm:text-sm">
                      {card.business_name || "Entreprise"}
                    </p>
                    {kind === "professionnelle" && card.profession && (
                      <p className="mt-0.5 truncate text-[10px] text-slate-300">
                        {card.profession}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Pied de carte et QR code */}
              <div className="flex items-end justify-between gap-2 border-t border-white/15 pt-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[8px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Numéro de carte
                  </p>
                  <p className="mt-1 truncate text-xs font-black tracking-wider text-white sm:text-sm">
                    {card.card_number || "En attente d'attribution"}
                  </p>

                  <span className={`mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-[8px] font-bold ${color}`}>
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    {label}
                  </span>

                  <p className="mt-1.5 text-[7px] font-medium tracking-wide text-slate-400">
                    CARTE OFFICIELLE • CODE
                  </p>
                </div>

                {card.card_number && (
                  <div className="shrink-0 rounded-xl bg-white p-1 shadow-lg shadow-black/20">
                    <CarteQRCode
                      cardNumber={card.card_number}
                      cardType={
                        kind === "personnelle"
                          ? "personal"
                          : kind === "client"
                            ? "customer"
                            : "business"
                      }
                      size={64}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ZONE D'EXPORTATION : RECTO ET VERSO */}
      <div
        aria-hidden="true"
        data-card-export-root
        style={{
          position: "fixed",
          left: 0,
          top: 0,
          width: "1200px",
          zIndex: -1,
          opacity: 0,
          pointerEvents: "none",
        }}
      >
        {/* RECTO */}
        <div
          ref={frontExportRef}
          style={{
            position: "relative",
            width: "1200px",
            height: "757px",
            overflow: "hidden",
            background: "#ffffff",
          }}
        >
          <img
            src="/images/recto.png"
            crossOrigin="anonymous"
            alt=""
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "fill",
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: "24px",
              left: "35px",
              padding: "12px 24px",
              borderRadius: "12px",
              background: "rgba(0,0,0,0.72)",
              color: "#ffffff",
              fontSize: "30px",
              fontWeight: 800,
            }}
          >
            {card.card_number || "NUMÉRO EN ATTENTE"}
          </div>
        </div>

        {/* VERSO */}
        <div
          ref={backExportRef}
          style={{
            position: "relative",
            width: "1200px",
            height: "757px",
            overflow: "hidden",
            boxSizing: "border-box",
            padding: "42px",
            background: "linear-gradient(135deg,#071525,#102c3a,#064e3b)",
            color: "#ffffff",
            fontFamily: "Arial,sans-serif",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            border: "3px solid #10b981",
            borderRadius: "32px",
          }}
        >
          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "2px solid rgba(255,255,255,0.2)",
            paddingBottom: "25px",
          }}>
            <div>
              <div style={{
                fontSize: "48px",
                fontWeight: 900,
                letterSpacing: "12px",
              }}>
                CODE
              </div>
              <div style={{
                fontSize: "17px",
                color: "#a7f3d0",
                letterSpacing: "5px",
              }}>
                IDENTITÉ NUMÉRIQUE
              </div>
            </div>

            <div style={{
              padding: "15px 24px",
              border: "1px solid #6ee7b7",
              borderRadius: "20px",
              color: "#a7f3d0",
              fontSize: "22px",
              fontWeight: 800,
            }}>
              {kind === "personnelle"
                ? "CARTE PERSONNELLE"
                : kind === "client"
                  ? "CARTE CLIENT"
                  : "CARTE PROFESSIONNELLE"}
            </div>
          </div>

          <div>
            <div style={{
              fontSize: "17px",
              color: "#94a3b8",
              letterSpacing: "4px",
            }}>
              TITULAIRE DE LA CARTE
            </div>

            <div style={{
              marginTop: "15px",
              fontSize: "42px",
              fontWeight: 900,
            }}>
              {holderName || "Titulaire CODE"}
            </div>

            {(kind === "client" || kind === "professionnelle") && (
              <div style={{ marginTop: "20px" }}>
                <div style={{
                  fontSize: "17px",
                  color: "#94a3b8",
                }}>
                  {kind === "client"
                    ? "ENTREPRISE ASSOCIÉE"
                    : "ENTREPRISE"}
                </div>
                <div style={{
                  marginTop: "8px",
                  fontSize: "28px",
                  fontWeight: 700,
                  color: "#a7f3d0",
                }}>
                  {card.business_name || "Entreprise"}
                </div>
                {kind === "professionnelle" && card.profession && (
                  <div style={{
                    marginTop: "8px",
                    fontSize: "21px",
                    color: "#cbd5e1",
                  }}>
                    {card.profession}
                  </div>
                )}
              </div>
            )}
          </div>

          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            borderTop: "2px solid rgba(255,255,255,0.2)",
            paddingTop: "18px",
          }}>
            <div>
              <div style={{
                fontSize: "17px",
                color: "#94a3b8",
              }}>
                NUMÉRO DE CARTE
              </div>
              <div style={{
                marginTop: "10px",
                fontSize: "28px",
                fontWeight: 900,
              }}>
                {card.card_number || "En attente d'attribution"}
              </div>
              <div style={{
                marginTop: "15px",
                fontSize: "17px",
                color: "#a7f3d0",
              }}>
                STATUT : {label.toUpperCase()}
              </div>
              <div style={{
                marginTop: "12px",
                fontSize: "15px",
                color: "#94a3b8",
                letterSpacing: "3px",
              }}>
                CARTE OFFICIELLE • CODE
              </div>
            </div>

            {card.card_number && (
              <div style={{
                background: "#ffffff",
                width: "230px",
                height: "230px",
                padding: "0",
                borderRadius: "15px",
                overflow: "hidden",
                flexShrink: 0,
              }}>
                <div
                  data-card-qr
                  style={{
                    width: "230px",
                    height: "230px",
                    flexShrink: 0,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ACTIONS DE LA CARTE */}
      <button
        type="button"
        onClick={() => setFlipped((value) => !value)}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-700/30 bg-white px-4 py-2 text-sm font-bold text-emerald-800 transition hover:bg-emerald-50 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-slate-800"
      >
        <RefreshCw size={16} />
        {flipped ? "Voir le recto" : "Voir le verso"}
      </button>

      <button
        type="button"
        onClick={downloadCard}
        disabled={exporting}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-extrabold text-white shadow-lg transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
      >
        {exporting ? (
          <>
            <Loader2 size={19} className="animate-spin" />
            Préparation du PDF...
          </>
        ) : (
          <>
            <Download size={19} />
            Télécharger ma carte (PDF)
          </>
        )}
      </button>

      <p className="mt-2 text-center text-xs text-slate-500">
        PDF haute résolution • Recto et verso
      </p>

      {previewMarkup && (
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center overflow-y-auto bg-black/85 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={previewTitle}
          onClick={() => setPreviewMarkup(null)}
        >
          <div
            className="relative mx-auto w-full"
            style={{
              maxWidth: "min(100%, 560px, calc((100dvh - 150px) * 1.585185))",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between text-white">
              <p className="font-bold">{previewTitle}</p>
              <button
                type="button"
                onClick={() => setPreviewMarkup(null)}
                className="rounded-full bg-white/15 p-2 transition hover:bg-white/30"
                aria-label="Fermer l'aperçu"
              >
                <X size={24} />
              </button>
            </div>

            <div
              className="aspect-[85.6/54] w-full overflow-hidden rounded-2xl bg-white shadow-2xl"
              dangerouslySetInnerHTML={{ __html: previewMarkup }}
            />
            <p className="mt-3 text-center text-sm text-white/70">
              Cliquez en dehors de la carte pour fermer.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default VisualCard;
