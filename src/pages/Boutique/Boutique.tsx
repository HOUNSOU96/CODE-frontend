import React, { useCallback, useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import {
  Store, Search, Wallet, CreditCard, Building2, Package, Download, Loader2,
  RefreshCw, Plus, MapPin, Phone, Mail, ArrowLeft,
  ShoppingBag, Clock, CheckCircle2, XCircle, Upload, ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import boutiqueApi from "@/services/boutiqueService";
import { useCurrency } from "@/services/currencyService";
import "./boutique-premium.css";
import MusicModule from "./MusicModule";
import CarteQRCode from "@/components/boutique/CarteQRCode";

type Profession = {
  id: number;
  name: string;
  profession: string;
  description?: string | null;
  is_active?: boolean;
  family_id: number;
  family_name?: string | null;
  family_is_active?: boolean;
  business_count: number;
};

type ProfessionFamily = {
  id: number;
  name: string;
  description?: string | null;
  is_active: boolean;
  sort_order: number;
  profession_count: number;
};
type Business = {
  id: number; name: string; slug: string; description?: string;
  profession: string; address?: string; city?: string; country?: string;
  telephone?: string; email?: string; logo_url?: string;
  status: string; is_active: boolean;
  accept_connection_fees?: boolean;
};
type Product = {
  id: number; name: string; description: string;
  proposed_price?: number; public_price?: number;
  currency?: string; images?: { id: number; url: string }[];
};
type WalletData = {
  balance: string; currency: string; symbol: string; status: string;
};
type Card = {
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

  const frontExportRef = useRef<HTMLDivElement>(null);
  const backExportRef = useRef<HTMLDivElement>(null);

  const label = statusLabel[card.status] || card.status;
  const color = statusColor[card.status] || "bg-slate-100 text-slate-700";

  const downloadCard = async () => {
    if (!frontExportRef.current || !backExportRef.current || exporting) return;

    setExporting(true);

    try {
      await document.fonts.ready;

      const options = {
        scale: 3,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
      };

      const frontCanvas = await html2canvas(frontExportRef.current, options);
      const backCanvas = await html2canvas(backExportRef.current, options);

      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: [85.6, 42.8],
        compress: true,
      });

      pdf.addImage(
        frontCanvas.toDataURL("image/png"),
        "PNG", 0, 0, 85.6, 42.8
      );

      pdf.addPage([85.6, 42.8], "landscape");

      pdf.addImage(
        backCanvas.toDataURL("image/png"),
        "PNG", 0, 0, 85.6, 42.8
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

      pdf.save(`CODE-Carte-${typeName}-${safeName}-${number}.pdf`);
    } catch (error) {
      console.error("Erreur téléchargement carte :", error);
      window.alert(
        "Impossible de télécharger la carte. Veuillez réessayer."
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="mx-auto mb-6 w-full max-w-[440px]">
      <div
        className="relative aspect-[2/1] w-full"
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
            className="absolute inset-0 overflow-hidden rounded-2xl bg-white shadow-xl"
            style={{ backfaceVisibility: "hidden" }}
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
            className="absolute inset-0 overflow-hidden rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-[#071525] via-[#102c3a] to-[#064e3b] p-3 text-white shadow-2xl sm:p-4"
            style={{
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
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
        style={{
          position: "fixed",
          left: "-12000px",
          top: 0,
          width: "1200px",
          zIndex: -1,
          pointerEvents: "none",
        }}
      >
        {/* RECTO */}
        <div
          ref={frontExportRef}
          style={{
            position: "relative",
            width: "1200px",
            height: "600px",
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
            height: "600px",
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
                padding: "10px",
                borderRadius: "15px",
              }}>
                <CarteQRCode
                  cardNumber={card.card_number}
                  cardType={
                    kind === "personnelle"
                      ? "personal"
                      : kind === "client"
                        ? "customer"
                        : "business"
                  }
                  size={190}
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
    </div>
  );
};

const Boutique: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { formatMoney } = useCurrency(user?.preferred_currency || "XOF");
  const isAdmin = user?.is_admin === true;

  const [tab, setTab] = useState("catalogue");
  const [adminQueues, setAdminQueues] = useState<Record<string, any[]>>({});
  const [adminLoading, setAdminLoading] = useState(false);
  const [professions, setProfessions] = useState<Profession[]>([]);
  const [professionFamilies, setProfessionFamilies] = useState<ProfessionFamily[]>([]);
  const [adminProfessions, setAdminProfessions] = useState<Profession[]>([]);
  const [adminProfessionFamilies, setAdminProfessionFamilies] = useState<ProfessionFamily[]>([]);
  const [adminProfessionLoading, setAdminProfessionLoading] = useState(false);
  const [adminFamilyLoading, setAdminFamilyLoading] = useState(false);
  const [adminProfessionSaving, setAdminProfessionSaving] = useState(false);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [myBusinesses, setMyBusinesses] = useState<Business[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [walletPinStatus, setWalletPinStatus] = useState<any>(null);
  const [walletPin, setWalletPin] = useState("");
  const [walletPinConfirmation, setWalletPinConfirmation] = useState("");
  const [walletUnlocked, setWalletUnlocked] = useState(false);
  const [walletPinLoading, setWalletPinLoading] = useState(false);

  const [personalCards, setPersonalCards] = useState<Card[]>([]);
  const [customerCards, setCustomerCards] = useState<Card[]>([]);
  const [businessCards, setBusinessCards] = useState<Card[]>([]);
  const [businessCardLoadErrors, setBusinessCardLoadErrors] = useState<number[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [recharges, setRecharges] = useState<any[]>([]);
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [selectedProfession, setSelectedProfession] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [businessForm, setBusinessForm] = useState({
    name: "", profession_id: "", description: "", address: "",
    city: "", country: "Bénin", telephone: "", email: "",
  });
  const [rechargeForm, setRechargeForm] = useState({
    requested_amount: "", payment_method: "Mobile Money",
    payment_reference: "", notes: "",
  });
  const [productForm, setProductForm] = useState({
    name: "", description: "", proposed_price: "",
  });
  const [productImages, setProductImages] = useState<FileList | null>(null);
  const [stampFile, setStampFile] = useState<File | null>(null);
  const [stampInputKey, setStampInputKey] = useState(0);

  // Mise en relation indépendante des cartes personnelles et clients.
  const [connectionPrice, setConnectionPrice] = useState<string | null>(null);
  const [contactRequests, setContactRequests] = useState<any[]>([]);
  const [businessContactRequests, setBusinessContactRequests] = useState<any[]>([]);
  const [contactDetails, setContactDetails] = useState<Record<number, any>>({});

  const notify = (text: string) => {
    setMessage(text);
    setError("");
  };

  const fail = (err: any) => {
    setError(
      err?.response?.data?.detail ||
      err?.response?.data?.message ||
      "Une erreur est survenue. Réessayez."
    );
    setMessage("");
  };

  const loadCatalogue = useCallback(async () => {
    const [p, f, b] = await Promise.all([
      boutiqueApi.professions(),
      boutiqueApi.professionFamilies(),
      boutiqueApi.businesses(selectedProfession || undefined),
    ]);

    setProfessions(p.data || []);
    setProfessionFamilies(f.data || []);
    setBusinesses(b.data || []);
  }, [selectedProfession]);

  const loadAccount = useCallback(async () => {
    const results = await Promise.allSettled([
      boutiqueApi.walletStatus(),
      boutiqueApi.personalCard(),
      boutiqueApi.customerCards(),
      boutiqueApi.rechargeRequests(),
      boutiqueApi.myBusinesses(),
    ]);

    if (results[0].status === "fulfilled") {
      setWalletPinStatus(results[0].value.data);
    }
    if (results[1].status === "fulfilled") setPersonalCards(results[1].value.data || []);
    if (results[2].status === "fulfilled") setCustomerCards(results[2].value.data?.cards || []);
    if (results[3].status === "fulfilled") setRecharges(results[3].value.data || []);
    if (results[4].status === "fulfilled") {
      const ownedBusinesses: Business[] = results[4].value.data || [];
      setMyBusinesses(ownedBusinesses);

      const eligibleBusinesses = ownedBusinesses.filter(
        (business) => business.status === "approved" && business.is_active
      );

      const cardResults = await Promise.allSettled(
        eligibleBusinesses.map(async (business) => {
          const response = await boutiqueApi.businessCard(business.id);
          return {
            ...response.data,
            business_id: business.id,
            business_name: business.name,
            profession: business.profession,
          } as Card;
        })
      );

      const loadedCards: Card[] = [];
      const failedBusinessIds: number[] = [];

      cardResults.forEach((result, index) => {
        if (result.status === "fulfilled") {
          loadedCards.push(result.value);
          return;
        }

        const business = eligibleBusinesses[index];
        const httpStatus = (result.reason as any)?.response?.status;

        // Une réponse 404 signifie qu'aucune carte n'a encore été créée.
        if (httpStatus !== 404) {
          failedBusinessIds.push(business.id);
          console.error(
            "Chargement de la carte professionnelle impossible :",
            business.name,
            result.reason
          );
        }
      });

      setBusinessCards(loadedCards);
      setBusinessCardLoadErrors(failedBusinessIds);
    } else {
      setMyBusinesses([]);
      setBusinessCards([]);
      setBusinessCardLoadErrors([]);
    }
  }, []);

  const lockWallet = () => {
    setWalletUnlocked(false);
    setWallet(null);
    setTransactions([]);
    setWalletPin("");
    setWalletPinConfirmation("");
  };

  const handleWalletPinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!/^\d{6,8}$/.test(walletPin)) {
      setError("Le PIN doit contenir entre 6 et 8 chiffres.");
      return;
    }

    if (!walletPinStatus?.has_pin && walletPin !== walletPinConfirmation) {
      setError("Les deux codes PIN ne correspondent pas.");
      return;
    }

    setWalletPinLoading(true);
    setError("");

    try {
      if (!walletPinStatus?.has_pin) {
        await boutiqueApi.setWalletPin(walletPin, walletPinConfirmation);
        setWalletPinStatus((current: any) => ({ ...current, has_pin: true }));
      }

      const response = await boutiqueApi.consultWallet(walletPin);
      setWallet(response.data);
      setTransactions(response.data.transactions || []);
      setWalletUnlocked(true);
      setWalletPin("");
      setWalletPinConfirmation("");
      notify("Portefeuille déverrouillé.");
    } catch (err: any) {
      fail(err);
      setWalletPin("");
    } finally {
      setWalletPinLoading(false);
    }
  };

  const loadAdmin = useCallback(async () => {
    if (!isAdmin) return;

    setAdminLoading(true);

    const requests = [
      ["personalCards", boutiqueApi.adminPersonalCards()],
      ["recharges", boutiqueApi.adminRecharges()],
      ["businesses", boutiqueApi.adminBusinesses()],
      ["businessCards", boutiqueApi.adminBusinessCards()],
      ["products", boutiqueApi.adminProducts()],
      ["customerCards", boutiqueApi.adminCustomerCards()],
    ] as const;

    try {
      const results = await Promise.allSettled(
        requests.map(([, request]) => request)
      );

      const queues: Record<string, any[]> = {};

      results.forEach((result, index) => {
        const key = requests[index][0];

        if (result.status === "fulfilled") {
          const data = result.value.data;
          queues[key] = Array.isArray(data)
            ? data
            : Array.isArray(data?.cards)
              ? data.cards
              : [];
        } else {
          console.error("Chargement administration :", key, result.reason);
          queues[key] = [];
        }
      });

      setAdminQueues(queues);
    } finally {
      setAdminLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (tab !== "wallet") {
      lockWallet();
    }
  }, [tab]);

  const loadAdminProfessionFamilies = useCallback(async () => {
    setAdminFamilyLoading(true);

    try {
      const response = await boutiqueApi.adminProfessionFamilies();
      setAdminProfessionFamilies(response.data || []);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
        "Impossible de charger les familles de métiers."
      );
    } finally {
      setAdminFamilyLoading(false);
    }
  }, []);

  const createAdminProfessionFamily = async () => {
    const name = window.prompt("Nom de la nouvelle famille de métiers :");
    if (name === null) return;

    const cleanName = name.trim();
    if (!cleanName || cleanName.length > 150) {
      setError("Le nom de la famille doit contenir entre 1 et 150 caractères.");
      return;
    }

    const description = window.prompt("Description de la famille (facultative) :", "");
    if (description === null) return;

    const orderInput = window.prompt("Ordre d'affichage (nombre entier) :", "0");
    if (orderInput === null) return;

    const sortOrder = Number(orderInput);
    if (!Number.isInteger(sortOrder)) {
      setError("L'ordre d'affichage doit être un nombre entier.");
      return;
    }

    setAdminProfessionSaving(true);
    try {
      await boutiqueApi.adminCreateProfessionFamily({
        name: cleanName,
        description: description.trim(),
        sort_order: sortOrder,
      });

      notify("Famille de métiers créée.");
      await Promise.all([
        loadAdminProfessionFamilies(),
        loadCatalogue(),
      ]);
    } catch (err) {
      fail(err);
    } finally {
      setAdminProfessionSaving(false);
    }
  };

  const editAdminProfessionFamily = async (family: ProfessionFamily) => {
    const name = window.prompt("Modifier le nom de la famille :", family.name);
    if (name === null) return;

    const cleanName = name.trim();
    if (!cleanName || cleanName.length > 150) {
      setError("Le nom de la famille doit contenir entre 1 et 150 caractères.");
      return;
    }

    const description = window.prompt(
      "Modifier la description :",
      family.description || ""
    );
    if (description === null) return;

    const orderInput = window.prompt(
      "Modifier l'ordre d'affichage :",
      String(family.sort_order ?? 0)
    );
    if (orderInput === null) return;

    const sortOrder = Number(orderInput);
    if (!Number.isInteger(sortOrder)) {
      setError("L'ordre d'affichage doit être un nombre entier.");
      return;
    }

    setAdminProfessionSaving(true);
    try {
      await boutiqueApi.adminUpdateProfessionFamily(family.id, {
        name: cleanName,
        description: description.trim(),
        sort_order: sortOrder,
      });

      notify("Famille modifiée.");
      await Promise.all([
        loadAdminProfessionFamilies(),
        loadCatalogue(),
      ]);
    } catch (err) {
      fail(err);
    } finally {
      setAdminProfessionSaving(false);
    }
  };

  const toggleAdminProfessionFamily = async (family: ProfessionFamily) => {
    const active = family.is_active === true;

    const confirmed = window.confirm(
      active
        ? `Désactiver la famille « ${family.name} » ? Ses métiers ne seront plus proposés publiquement.`
        : `Réactiver la famille « ${family.name} » ?`
    );

    if (!confirmed) return;

    setAdminProfessionSaving(true);
    try {
      await boutiqueApi.adminUpdateProfessionFamily(family.id, {
        is_active: !active,
      });

      notify(active ? "Famille désactivée." : "Famille réactivée.");
      await Promise.all([
        loadAdminProfessionFamilies(),
        loadAdminProfessions(),
        loadCatalogue(),
      ]);
    } catch (err) {
      fail(err);
    } finally {
      setAdminProfessionSaving(false);
    }
  };

  const loadAdminProfessions = useCallback(async () => {
    setAdminProfessionLoading(true);

    try {
      const response = await boutiqueApi.adminProfessions();
      setAdminProfessions(response.data || []);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
        "Impossible de charger le catalogue officiel des métiers."
      );
    } finally {
      setAdminProfessionLoading(false);
    }
  }, []);

  const createAdminProfession = async () => {
    const name = window.prompt("Nom du nouveau métier :");
    if (name === null) return;

    const cleanName = name.trim();

    if (!cleanName) {
      setError("Le nom du métier est obligatoire.");
      return;
    }

    if (cleanName.length > 150) {
      setError("Le nom du métier ne doit pas dépasser 150 caractères.");
      return;
    }

    const description = window.prompt(
      "Description du métier (facultative) :",
      ""
    );

    if (description === null) return;

    const activeFamilies = adminProfessionFamilies.filter(
      (family) => family.is_active
    );

    if (activeFamilies.length === 0) {
      setError("Créez d'abord une famille de métiers active.");
      return;
    }

    const familyChoices = activeFamilies
      .map((family) => `${family.id} - ${family.name}`)
      .join("\n");

    const familyInput = window.prompt(
      `Indiquez l'identifiant de la famille :\n${familyChoices}`
    );

    if (familyInput === null) return;

    const familyId = Number(familyInput.trim());
    const selectedFamily = activeFamilies.find(
      (family) => family.id === familyId
    );

    if (!selectedFamily) {
      setError("Famille invalide ou inactive.");
      return;
    }

    setAdminProfessionSaving(true);

    try {
      await boutiqueApi.adminCreateProfession({
        name: cleanName,
        description: description.trim(),
        family_id: familyId,
      });

      notify("Métier ajouté au catalogue officiel.");

      await Promise.all([
        loadAdminProfessions(),
        loadCatalogue(),
      ]);
    } catch (err) {
      fail(err);
    } finally {
      setAdminProfessionSaving(false);
    }
  };

  const editAdminProfession = async (profession: Profession) => {
    const name = window.prompt(
      "Modifier le nom du métier :",
      profession.name
    );

    if (name === null) return;

    const cleanName = name.trim();

    if (!cleanName || cleanName.length > 150) {
      setError("Le nom du métier doit contenir entre 1 et 150 caractères.");
      return;
    }

    const description = window.prompt(
      "Modifier la description :",
      profession.description || ""
    );

    if (description === null) return;

    const activeFamilies = adminProfessionFamilies.filter(
      (family) => family.is_active
    );

    if (activeFamilies.length === 0) {
      setError("Aucune famille active n'est disponible.");
      return;
    }

    const familyChoices = activeFamilies
      .map((family) => `${family.id} - ${family.name}`)
      .join("\n");

    const familyInput = window.prompt(
      `Identifiant de la nouvelle famille :\n${familyChoices}`,
      String(profession.family_id)
    );

    if (familyInput === null) return;

    const familyId = Number(familyInput.trim());
    const selectedFamily = activeFamilies.find(
      (family) => family.id === familyId
    );

    if (!selectedFamily) {
      setError("Famille invalide ou inactive.");
      return;
    }

    setAdminProfessionSaving(true);

    try {
      await boutiqueApi.adminUpdateProfession(profession.id, {
        name: cleanName,
        description: description.trim(),
        family_id: familyId,
      });

      notify("Métier modifié avec succès.");

      await Promise.all([
        loadAdminProfessions(),
        loadCatalogue(),
      ]);
    } catch (err) {
      fail(err);
    } finally {
      setAdminProfessionSaving(false);
    }
  };

  const toggleAdminProfession = async (profession: Profession) => {
    const active = profession.is_active === true;

    const confirmed = window.confirm(
      active
        ? `Désactiver le métier « ${profession.name} » ? Les nouvelles entreprises ne pourront plus le choisir.`
        : `Réactiver le métier « ${profession.name} » ?`
    );

    if (!confirmed) return;

    setAdminProfessionSaving(true);

    try {
      await boutiqueApi.adminUpdateProfession(profession.id, {
        is_active: !active,
      });

      notify(
        active
          ? "Métier désactivé."
          : "Métier réactivé."
      );

      await Promise.all([
        loadAdminProfessions(),
        loadCatalogue(),
      ]);
    } catch (err) {
      fail(err);
    } finally {
      setAdminProfessionSaving(false);
    }
  };

  useEffect(() => {
    if (tab === "admin" && isAdmin) {
      loadAdmin();
      loadAdminProfessions();
      loadAdminProfessionFamilies();
    }
  }, [
    tab,
    isAdmin,
    loadAdmin,
    loadAdminProfessions,
    loadAdminProfessionFamilies,
  ]);

  const processAdminAction = async (
    category: string,
    item: any,
    decision: "approve" | "reject"
  ) => {
    const id = Number(item.id);

    if (!id) {
      setError("Identifiant de demande invalide.");
      return;
    }

    try {
      let request: Promise<any>;

      if (decision === "reject") {
        if (category === "businessCards") {
          request = boutiqueApi.adminRejectBusinessCard(id);
        } else if (category === "customerCards") {
          request = boutiqueApi.adminRejectCustomerCard(id);
        } else {
          const reason = window.prompt("Indiquez le motif du rejet :");
          if (reason === null) return;

          const cleanReason = reason.trim();

          if (!cleanReason) {
            setError("Le motif du rejet est obligatoire.");
            return;
          }

          if (category === "products") {
            request = boutiqueApi.adminRejectProduct(id, cleanReason);
          } else if (category === "recharges") {
            request = boutiqueApi.adminRejectRecharge(id, cleanReason);
          } else if (category === "personalCards") {
            request = boutiqueApi.adminRejectPersonalCard(id, cleanReason);
          } else {
            request = boutiqueApi.adminRejectBusiness(id, cleanReason);
          }
        }
      } else {
        if (category === "products") {
          const price = window.prompt(
            "Prix public du produit :",
            String(item.proposed_price || "")
          );

          if (price === null) return;

          const amount = Number(price);

          if (!Number.isFinite(amount) || amount <= 0) {
            setError("Le prix public doit être supérieur à zéro.");
            return;
          }

          const currency = window.prompt(
            "Devise : FCFA ou CODE",
            item.currency || "FCFA"
          );

          if (currency === null) return;

          const normalizedCurrency = currency.trim().toUpperCase();

          if (!["FCFA", "CODE"].includes(normalizedCurrency)) {
            setError("Devise non autorisée.");
            return;
          }

          const terms = window.prompt("Conditions commerciales :", "");

          if (terms === null) return;

          request = boutiqueApi.adminApproveProduct(id, {
            public_price: amount,
            currency: normalizedCurrency,
            commercial_terms: terms,
          });

        } else if (category === "recharges") {
          const amount = window.prompt(
            "Montant réellement reçu et à créditer :",
            String(item.requested_amount || "")
          );

          if (amount === null) return;

          const approvedAmount = Number(amount);

          if (
            !Number.isFinite(approvedAmount) ||
            approvedAmount <= 0 ||
            approvedAmount > Number(item.requested_amount)
          ) {
            setError("Montant invalide ou supérieur au montant demandé.");
            return;
          }

          const notes = window.prompt("Observations facultatives :", "");

          if (notes === null) return;

          request = boutiqueApi.adminApproveRecharge(id, {
            approved_amount: approvedAmount,
            notes,
          });

        } else if (category === "personalCards") {
          request = boutiqueApi.adminApprovePersonalCard(id);
        } else if (category === "businesses") {
          request = boutiqueApi.adminApproveBusiness(id);
        } else if (category === "businessCards") {
          request = boutiqueApi.adminApproveBusinessCard(id);
        } else {
          request = boutiqueApi.adminApproveCustomerCard(id);
        }
      }

      setLoading(true);
      const response = await request;

      notify(response.data?.message || "Opération effectuée avec succès.");

      await Promise.all([
        loadAdmin(),
        loadAccount(),
        loadCatalogue(),
      ]);

    } catch (err) {
      fail(err);
    } finally {
      setLoading(false);
    }
  };

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([loadCatalogue(), loadAccount()]);
    } catch (err) {
      fail(err);
    } finally {
      setLoading(false);
    }
  }, [loadCatalogue, loadAccount]);

  useEffect(() => { refresh(); }, [refresh]);

  const loadContactData = async (business: Business) => {
    try {
      const [priceResult, requestsResult] = await Promise.all([
        boutiqueApi.connectionPrice(),
        boutiqueApi.myContactRequests(),
      ]);

      setConnectionPrice(priceResult.data?.amount ?? null);

      const mine = (requestsResult.data || []).filter(
        (request: any) => request.business_id === business.id
      );
      setContactRequests(mine);

      const paid = mine.filter((request: any) => request.status === "paid");
      const detailsResults = await Promise.all(
        paid.map(async (request: any) => {
          try {
            const response = await boutiqueApi.contactDetails(request.id);
            return [request.id, response.data] as const;
          } catch {
            return null;
          }
        })
      );

      const details: Record<number, any> = {};
      detailsResults.forEach((entry) => {
        if (entry) details[entry[0]] = entry[1];
      });
      setContactDetails(details);

      const isMine = myBusinesses.some((item) => item.id === business.id);
      if (isMine) {
        const businessResult = await boutiqueApi.businessContactRequests(business.id);
        setBusinessContactRequests(businessResult.data || []);
      } else {
        setBusinessContactRequests([]);
      }
    } catch (err) {
      fail(err);
    }
  };

  const requestBusinessContact = async (payer: "client" | "business") => {
    if (!selectedBusiness) return;
    setLoading(true);
    try {
      const response = await boutiqueApi.requestContact(selectedBusiness.id, payer);
      notify(response.data?.message || "Demande de mise en relation enregistrée.");
      await loadContactData(selectedBusiness);
      await loadAccount();
    } catch (err) {
      fail(err);
    } finally {
      setLoading(false);
    }
  };

  const decideBusinessContact = async (
    requestId: number,
    decision: "approve" | "reject"
  ) => {
    if (!selectedBusiness) return;
    setLoading(true);
    try {
      const response = await boutiqueApi.decideContactRequest(requestId, decision);
      notify(response.data?.message || "Décision enregistrée.");
      await loadContactData(selectedBusiness);
      await loadAccount();
    } catch (err) {
      fail(err);
    } finally {
      setLoading(false);
    }
  };

  const updateBusinessFeeCoverage = async (enabled: boolean) => {
    if (!selectedBusiness) return;
    setLoading(true);
    try {
      const response = await boutiqueApi.setBusinessFeeCoverage(
        selectedBusiness.id,
        enabled
      );
      setSelectedBusiness((previous) =>
        previous ? { ...previous, accept_connection_fees: enabled } : previous
      );
      setMyBusinesses((previous) =>
        previous.map((business) =>
          business.id === selectedBusiness.id
            ? { ...business, accept_connection_fees: enabled }
            : business
        )
      );
      notify(response.data?.message || "Préférence enregistrée.");
    } catch (err) {
      fail(err);
    } finally {
      setLoading(false);
    }
  };

  const openBusiness = async (business: Business) => {
    setTab("catalogue");
    setSelectedBusiness(business);
    setProducts([]);
    try {
      const isMine = myBusinesses.some((item) => item.id === business.id);
      const response = isMine
        ? await boutiqueApi.myProducts(business.id)
        : await boutiqueApi.products(business.id);
      setProducts(response.data || []);
      await loadContactData(business);
    } catch (err) {
      fail(err);
    }
  };

  const action = async (fn: () => Promise<any>, success: string): Promise<boolean> => {
    setLoading(true);
    try {
      const response = await fn();
      notify(response.data?.message || success);
      await refresh();
      return true;
    } catch (err) {
      fail(err);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const submitBusiness = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stampFile) {
      setError("Le cachet officiel de l'entreprise est obligatoire.");
      return;
    }

    if (stampFile.size > 5 * 1024 * 1024) {
      setError("Le cachet ne doit pas dépasser 5 Mo.");
      return;
    }

    if (!businessForm.profession_id) {
      setError("Veuillez sélectionner un métier dans le catalogue officiel.");
      return;
    }

    const selectedProfessionId = Number(businessForm.profession_id);

    const selectedProfessionExists = professions.some(
      (profession) => profession.id === selectedProfessionId
    );

    if (!selectedProfessionExists) {
      setError("Le métier sélectionné n'est plus disponible. Actualisez la liste.");
      return;
    }

    const data = new FormData();

    data.append("name", businessForm.name.trim());
    data.append("profession_id", String(selectedProfessionId));
    data.append("description", businessForm.description);
    data.append("address", businessForm.address);
    data.append("city", businessForm.city);
    data.append("country", businessForm.country);
    data.append("telephone", businessForm.telephone);
    data.append("email", businessForm.email);
    data.append("stamp", stampFile);

    const success = await action(
      () => boutiqueApi.createBusiness(data),
      "Demande d'inscription envoyée."
    );

    if (success) {
      setBusinessForm({
        name: "", profession_id: "", description: "", address: "",
        city: "", country: "Bénin", telephone: "", email: "",
      });
      setStampFile(null);
      setStampInputKey((value) => value + 1);
    }
  };

  const submitRecharge = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await action(() => boutiqueApi.requestRecharge({
      requested_amount: Number(rechargeForm.requested_amount),
      payment_method: rechargeForm.payment_method,
      payment_reference: rechargeForm.payment_reference,
      notes: rechargeForm.notes,
    }), "Demande de recharge envoyée.");
    if (success) {
      setRechargeForm({
        requested_amount: "", payment_method: "Mobile Money",
        payment_reference: "", notes: "",
      });
    }
  };

  const submitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBusiness || !productImages?.length) {
      setError("Sélectionnez au moins une photo du produit.");
      return;
    }
    const data = new FormData();
    data.append("name", productForm.name);
    data.append("description", productForm.description);
    if (productForm.proposed_price) data.append("proposed_price", productForm.proposed_price);
    Array.from(productImages).slice(0, 6).forEach((file) => data.append("images", file));
    const success = await action(
      () => boutiqueApi.createProduct(selectedBusiness.id, data),
      "Produit soumis pour validation."
    );
    if (success) {
      setProductForm({ name: "", description: "", proposed_price: "" });
      setProductImages(null);
      try {
        const response = await boutiqueApi.myProducts(selectedBusiness.id);
        setProducts(response.data || []);
      } catch (err) {
        fail(err);
      }
    }
  };

  const ownedBusiness = selectedBusiness &&
    myBusinesses.some((b) => b.id === selectedBusiness.id);

  const filteredBusinesses = businesses.filter((b) =>
    `${b.name} ${b.city || ""} ${b.profession}`.toLowerCase()
      .includes(search.toLowerCase())
  );

  const tabs = [
    ["catalogue", "Catalogue", Store],
    ["wallet", "Portefeuille", Wallet],
    ["cards", "Mes cartes", CreditCard],
    ["businesses", "Mes entreprises", Building2],
    ["register", "Inscrire une entreprise", Plus],
  ] as const;

  const visibleTabs = isAdmin
    ? [...tabs, ["admin", "Administration", ShieldCheck] as const]
    : tabs;

  const adminCategories = [
    ["personalCards", "Cartes personnelles"],
    ["recharges", "Recharges"],
    ["businesses", "Inscriptions d'entreprises"],
    ["businessCards", "Cartes d'entreprises"],
    ["products", "Produits à valider"],
    ["customerCards", "Cartes clients"],
  ] as const;

  const adminTotal = adminCategories.reduce(
    (total, [key]) => total + (adminQueues[key]?.length || 0),
    0
  );

  return (
    <main className="boutique-premium min-h-screen px-3 py-6 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <header className="mb-7 overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-800 via-teal-700 to-cyan-800 p-6 text-white shadow-lg sm:p-9">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="mb-3 flex items-center gap-2 text-emerald-100">
                <Store size={22} />
                <span className="text-sm font-semibold uppercase tracking-widest">CODE</span>
              </div>
              <h1 className="text-3xl font-black sm:text-4xl">Boutique CODE</h1>
              <p className="mt-2 max-w-xl text-sm text-emerald-50 sm:text-base">
                Découvrez les métiers, les entreprises et leurs produits.
                Développez votre activité au sein de l'écosystème CODE.
              </p>
            </div>
            <button onClick={refresh} className="rounded-xl bg-white/15 p-3 hover:bg-white/25" title="Actualiser">
              <RefreshCw className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </header>

        {message && <div className="mb-4 rounded-xl bg-emerald-100 p-3 text-sm text-emerald-900">{message}</div>}
        {error && <div className="mb-4 rounded-xl bg-red-100 p-3 text-sm text-red-800">{error}</div>}

        <nav className="mb-6 flex gap-2 overflow-x-auto pb-2">
          {visibleTabs.map(([id, label, Icon]) => (
            <button key={id} onClick={() => { setTab(id); setSelectedBusiness(null); }}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                tab === id ? "bg-emerald-700 text-white shadow" :
                "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-emerald-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700"
              }`}>
              <Icon size={17} /> {label}
            </button>
          ))}
        </nav>

        {tab === "admin" && isAdmin && (
          <section>
            <div className="mb-6 rounded-2xl bg-gradient-to-r from-slate-900 to-emerald-900 p-6 text-white shadow-lg">
              <div className="flex items-center gap-3">
                <ShieldCheck size={34} />
                <div>
                  <h2 className="text-2xl font-black">Administration Boutique</h2>
                  <p className="text-sm text-emerald-100">
                    Gestion et validation des demandes.
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <p className="text-sm text-emerald-100">
                  Total des demandes en attente
                </p>
                <p className="text-4xl font-black">{adminTotal}</p>
              </div>

              <button
                onClick={loadAdmin}
                disabled={adminLoading}
                className="mt-4 rounded-xl bg-white/15 px-4 py-2 text-sm font-bold hover:bg-white/25 disabled:opacity-50"
              >
                <span className="flex items-center gap-2">
                  <RefreshCw size={16} className={adminLoading ? "animate-spin" : ""} />
                  Actualiser les demandes
                </span>
              </button>
            </div>

            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {adminCategories.map(([key, label]) => (
                <div key={key} className="rounded-xl bg-white p-4 shadow-sm dark:bg-slate-900">
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="mt-2 text-3xl font-black text-emerald-700">
                    {adminQueues[key]?.length || 0}
                  </p>
                </div>
              ))}
            </div>

            {adminLoading && (
              <p className="mb-4 text-center text-sm text-slate-500">
                Chargement des demandes...
              </p>
            )}

            <div className="space-y-6">
              {adminCategories.map(([key, label]) => {
                const items = adminQueues[key] || [];

                return (
                  <div key={key} className="rounded-2xl bg-white p-5 shadow-sm dark:bg-slate-900">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h3 className="text-lg font-black">{label}</h3>
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                        {items.length} en attente
                      </span>
                    </div>

                    {items.length === 0 ? (
                      <p className="py-4 text-sm text-slate-500">
                        Aucune demande en attente.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {items.map((item) => (
                          <article
                            key={item.id}
                            className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                          >
                            <div className="grid gap-2 text-sm sm:grid-cols-2">
                              {Object.entries(item)
                                .filter(([field, value]) =>
                                  value !== null &&
                                  value !== undefined &&
                                  typeof value !== "object" &&
                                  !["id", "images"].includes(field)
                                )
                                .slice(0, 12)
                                .map(([field, value]) => (
                                  <div key={field} className="min-w-0">
                                    <span className="text-xs text-slate-500">
                                      {field.replaceAll("_", " ")}
                                    </span>
                                    <p className="break-words font-semibold">
                                      {String(value)}
                                    </p>
                                  </div>
                                ))}
                            </div>

                            {key === "products" && item.images?.length > 0 && (
                              <div className="mt-3 flex flex-wrap gap-2">
                                {item.images.map((img: any, index: number) => (
                                  <img
                                    key={img.id || index}
                                    src={img.url}
                                    alt={item.name || "Produit"}
                                    className="h-20 w-20 rounded-lg object-cover"
                                  />
                                ))}
                              </div>
                            )}

                            <div className="mt-4 flex flex-wrap gap-2">
                              <button
                                disabled={loading}
                                onClick={() => {
                                  if (window.confirm("Confirmer cette approbation ?")) {
                                    processAdminAction(key, item, "approve");
                                  }
                                }}
                                className="flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                              >
                                <CheckCircle2 size={16} />
                                Approuver
                              </button>

                              <button
                                disabled={loading}
                                onClick={() => processAdminAction(key, item, "reject")}
                                className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50"
                              >
                                <XCircle size={16} />
                                Rejeter
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {tab === "admin" && isAdmin && (
          <section className="mb-8 rounded-2xl border border-cyan-200 bg-white p-5 shadow-sm dark:border-cyan-900 dark:bg-slate-900">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black">Familles de métiers</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Organisez les métiers par grandes catégories.
                  Une famille inactive ne sera plus proposée publiquement.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={loadAdminProfessionFamilies}
                  disabled={adminFamilyLoading || adminProfessionSaving}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  <RefreshCw
                    size={16}
                    className={adminFamilyLoading ? "animate-spin" : ""}
                  />
                  Actualiser
                </button>

                <button
                  type="button"
                  onClick={createAdminProfessionFamily}
                  disabled={adminProfessionSaving}
                  className="flex items-center gap-2 rounded-xl bg-cyan-700 px-4 py-2 text-sm font-bold text-white hover:bg-cyan-800 disabled:opacity-50"
                >
                  <Plus size={16} />
                  Ajouter une famille
                </button>
              </div>
            </div>

            {adminFamilyLoading ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Chargement des familles...
              </p>
            ) : adminProfessionFamilies.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
                <p className="font-semibold">Aucune famille enregistrée.</p>
                <p className="mt-1 text-sm text-slate-500">
                  Créez une famille avant d'ajouter des métiers.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {adminProfessionFamilies.map((family) => {
                  const active = family.is_active === true;

                  return (
                    <article
                      key={family.id}
                      className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold">{family.name}</h3>
                          <span className={`rounded-full px-2 py-1 text-xs font-bold ${
                            active
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-600"
                          }`}>
                            {active ? "Active" : "Inactive"}
                          </span>
                        </div>

                        {family.description && (
                          <p className="mt-1 text-sm text-slate-500">
                            {family.description}
                          </p>
                        )}

                        <p className="mt-2 text-xs font-semibold text-slate-500">
                          Ordre : {family.sort_order} · {family.profession_count || 0} métier(s)
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => editAdminProfessionFamily(family)}
                          disabled={adminProfessionSaving}
                          className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:hover:bg-slate-800"
                        >
                          Modifier
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleAdminProfessionFamily(family)}
                          disabled={adminProfessionSaving}
                          className={`rounded-lg px-3 py-2 text-sm font-bold text-white disabled:opacity-50 ${
                            active
                              ? "bg-amber-600 hover:bg-amber-700"
                              : "bg-emerald-700 hover:bg-emerald-800"
                          }`}
                        >
                          {active ? "Désactiver" : "Réactiver"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {tab === "admin" && isAdmin && (
          <section className="mb-8 rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm dark:border-emerald-900 dark:bg-slate-900">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black">
                  Catalogue officiel des métiers
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Seuls les métiers actifs sont proposés lors de l'inscription
                  des entreprises.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => Promise.all([
                    loadAdminProfessionFamilies(),
                    loadAdminProfessions(),
                  ])}
                  disabled={adminProfessionLoading || adminFamilyLoading || adminProfessionSaving}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  <RefreshCw
                    size={16}
                    className={adminProfessionLoading ? "animate-spin" : ""}
                  />
                  Actualiser
                </button>

                <button
                  type="button"
                  onClick={createAdminProfession}
                  disabled={adminProfessionSaving}
                  className="flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  <Plus size={16} />
                  Ajouter un métier
                </button>
              </div>
            </div>

            {adminProfessionLoading ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Chargement du catalogue...
              </p>
            ) : adminProfessions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
                <p className="font-semibold">
                  Aucun métier enregistré.
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Ajoutez les premiers métiers pour permettre aux entreprises
                  de s'inscrire.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {adminProfessions.map((profession) => {
                  const active = profession.is_active === true;

                  return (
                    <article
                      key={profession.id}
                      className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold">
                            {profession.name}
                          </h3>

                          <span className={`rounded-full px-2 py-1 text-xs font-bold ${
                            active
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-600"
                          }`}>
                            {active ? "Actif" : "Inactif"}
                          </span>
                        </div>

                        {profession.description && (
                          <p className="mt-1 text-sm text-slate-500">
                            {profession.description}
                          </p>
                        )}

                        <p className="mt-2 text-xs font-semibold text-cyan-700 dark:text-cyan-400">
                          Famille : {profession.family_name || "Non renseignée"}
                        </p>
                        <p className="mt-1 text-xs font-semibold text-slate-500">
                          {profession.business_count || 0} entreprise(s) associée(s)
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => editAdminProfession(profession)}
                          disabled={adminProfessionSaving}
                          className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:hover:bg-slate-800"
                        >
                          Modifier
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleAdminProfession(profession)}
                          disabled={adminProfessionSaving}
                          className={`rounded-lg px-3 py-2 text-sm font-bold text-white disabled:opacity-50 ${
                            active
                              ? "bg-amber-600 hover:bg-amber-700"
                              : "bg-emerald-700 hover:bg-emerald-800"
                          }`}
                        >
                          {active ? "Désactiver" : "Réactiver"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {adminProfessionSaving && (
              <p className="mt-3 text-center text-xs text-slate-500">
                Enregistrement en cours...
              </p>
            )}
          </section>
        )}

        {tab === "admin" && isAdmin && <MusicModule isAdmin preferredCurrency={user?.preferred_currency || "XOF"} />}

        {tab === "catalogue" && !selectedBusiness && (
          <section>
            <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl bg-white p-4 shadow-sm dark:bg-slate-900">
                <p className="text-sm text-slate-500">Métiers disponibles</p>
                <p className="mt-1 text-3xl font-black">{professions.length}</p>
              </div>
              <div className="rounded-2xl bg-white p-4 shadow-sm dark:bg-slate-900">
                <p className="text-sm text-slate-500">Entreprises visibles</p>
                <p className="mt-1 text-3xl font-black">{businesses.length}</p>
              </div>
            </div>

            <div className="mb-5">
              <h2 className="mb-3 text-xl font-bold">Explorer les métiers</h2>
              <div className="flex gap-2 overflow-x-auto pb-2">
                <button onClick={() => setSelectedProfession("")}
                  className={`shrink-0 rounded-full px-4 py-2 text-sm ${!selectedProfession ? "bg-emerald-700 text-white" : "bg-white dark:bg-slate-900"}`}>
                  Tous les métiers
                </button>
                {professionFamilies.map((family) => {
                  const familyProfessions = professions.filter(
                    (profession) => profession.family_id === family.id
                  );

                  if (familyProfessions.length === 0) return null;

                  return (
                    <div key={family.id} className="flex shrink-0 flex-col gap-2">
                      <span className="text-xs font-black uppercase tracking-wide text-slate-500">
                        {family.name}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {familyProfessions.map((p) => (
                          <button
                            key={p.id}
                            onClick={() => setSelectedProfession(p.profession)}
                            className={`shrink-0 rounded-full px-4 py-2 text-sm ${
                              selectedProfession === p.profession
                                ? "bg-emerald-700 text-white"
                                : "bg-white dark:bg-slate-900"
                            }`}
                          >
                            {p.profession} ({p.business_count})
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mb-5 flex items-center gap-2 rounded-xl bg-white px-4 py-3 shadow-sm dark:bg-slate-900">
              <Search className="text-slate-400" size={20} />
              <input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher une entreprise ou une ville..."
                className="w-full border-0 bg-transparent outline-none focus:ring-0" />
            </div>

            {filteredBusinesses.length === 0 ? (
              <div className="rounded-2xl bg-white p-10 text-center text-slate-500 dark:bg-slate-900">
                Aucune entreprise disponible dans cette catégorie pour le moment.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredBusinesses.map((b) => (
                  <button key={b.id} onClick={() => openBusiness(b)}
                    className="overflow-hidden rounded-2xl bg-white text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg dark:bg-slate-900">
                    <div className="flex h-36 items-center justify-center bg-gradient-to-br from-emerald-100 to-cyan-100 dark:from-emerald-950 dark:to-cyan-950">
                      {b.logo_url ? <img src={b.logo_url} alt={b.name} className="h-full w-full object-cover" /> :
                        <Store size={48} className="text-emerald-700" />}
                    </div>
                    <div className="p-5">
                      <span className="text-xs font-bold uppercase text-emerald-700">{b.profession}</span>
                      <h3 className="mt-1 text-lg font-bold">{b.name}</h3>
                      <p className="mt-2 line-clamp-2 text-sm text-slate-500">{b.description || "Découvrez cette entreprise et ses produits."}</p>
                      <p className="mt-4 flex items-center gap-1 text-xs text-slate-500"><MapPin size={14} /> {b.city || b.country || "Bénin"}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "catalogue" && selectedBusiness && (
          <section>
            <button onClick={() => setSelectedBusiness(null)} className="mb-5 flex items-center gap-2 text-sm font-semibold text-emerald-700">
              <ArrowLeft size={18} /> Retour au catalogue
            </button>
            <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm dark:bg-slate-900">
              <div className="flex flex-wrap items-start gap-5">
                {selectedBusiness.logo_url && <img src={selectedBusiness.logo_url} alt="" className="h-24 w-24 rounded-2xl object-cover" />}
                <div className="min-w-0 flex-1">
                  <span className="text-xs font-bold uppercase text-emerald-700">{selectedBusiness.profession}</span>
                  <h2 className="mt-1 text-2xl font-black">{selectedBusiness.name}</h2>
                  <p className="mt-2 text-sm text-slate-500">{selectedBusiness.description}</p>
                  <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-500">
                    {selectedBusiness.city && <span className="flex items-center gap-1"><MapPin size={15} />{selectedBusiness.city}</span>}
                    {selectedBusiness.telephone && <span className="flex items-center gap-1"><Phone size={15} />{selectedBusiness.telephone}</span>}
                    {selectedBusiness.email && <span className="flex items-center gap-1"><Mail size={15} />{selectedBusiness.email}</span>}
                  </div>
                </div>
                {!ownedBusiness && (
                  <button onClick={() => {
                    const walletActive = wallet?.status === "active";
                    const personalCardActive = personalCards.some(
                      (card) => card.status === "active"
                    );

                    if (!walletActive) {
                      setError("Vous devez disposer d'un portefeuille CODE actif.");
                      return;
                    }

                    if (!personalCardActive) {
                      setError("Votre carte personnelle doit être active avant de demander une carte client.");
                      return;
                    }

                    action(
                      () => boutiqueApi.requestCustomerCard(selectedBusiness.id),
                      "Demande de carte client envoyée."
                    );
                  }} className="rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white">
                    Demander une carte client
                  </button>
                )}
                {ownedBusiness && (
                  <button onClick={() => action(
                    () => boutiqueApi.requestBusinessCard(selectedBusiness.id),
                    "Demande de carte entreprise envoyée."
                  )} className="rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white">
                    Demander la carte entreprise
                  </button>
                )}
              </div>
            </div>

            {/* PARCOURS DE MISE EN RELATION CLIENT */}
            {!ownedBusiness && (
              <section className="mb-6 rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm dark:border-emerald-900 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black">Contacter cette entreprise</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Les coordonnées sont accessibles après validation du paiement.
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-3 py-2 text-sm font-bold text-emerald-800">
                    Tarif : {connectionPrice !== null ? formatMoney(connectionPrice, "CODE") : "Chargement..."}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <button
                    disabled={loading || connectionPrice === null}
                    onClick={() => requestBusinessContact("client")}
                    className="rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
                  >
                    Payer moi-même
                  </button>

                  {selectedBusiness.accept_connection_fees && (
                    <button
                      disabled={loading || connectionPrice === null}
                      onClick={() => requestBusinessContact("business")}
                      className="rounded-xl bg-sky-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
                    >
                      Demander la prise en charge par l'entreprise
                    </button>
                  )}
                </div>

                {contactRequests.length > 0 && (
                  <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-700">
                    <h4 className="mb-3 font-bold">Mes demandes de contact</h4>
                    <div className="space-y-3">
                      {contactRequests.map((request: any) => {
                        const details = contactDetails[request.id];
                        return (
                          <div key={request.id} className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm font-semibold">
                                {formatMoney(request.amount, "CODE")} — {request.payer === "client" ? "À ma charge" : "Prise en charge demandée"}
                              </span>
                              <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                                request.status === "paid" ? "bg-emerald-100 text-emerald-800" :
                                request.status === "pending" ? "bg-amber-100 text-amber-800" :
                                request.status === "rejected" ? "bg-red-100 text-red-800" :
                                "bg-slate-200 text-slate-700"
                              }`}>
                                {statusLabel[request.status] || (
                                  request.status === "expired" ? "Expirée" : request.status
                                )}
                              </span>
                            </div>

                            {request.status === "pending" && (
                              <p className="mt-2 text-xs text-slate-500">
                                {request.payer === "business"
                                  ? "En attente de la décision de l'entreprise."
                                  : "Demande en attente."}
                                {request.expires_at && ` Expiration : ${new Date(request.expires_at).toLocaleString("fr-FR")}`}
                              </p>
                            )}

                            {request.status === "paid" && details && (
                              <div className="mt-3 space-y-1 text-sm">
                                <p className="font-bold text-emerald-700">Coordonnées déverrouillées</p>
                                {details.address && <p>Adresse : {details.address}</p>}
                                {details.city && <p>Ville : {details.city}</p>}
                                {details.telephone && <p>Téléphone : {details.telephone}</p>}
                                {details.email && <p>E-mail : {details.email}</p>}
                              </div>
                            )}

                            {request.status === "paid" && !details && (
                              <button
                                onClick={async () => {
                                  try {
                                    const response = await boutiqueApi.contactDetails(request.id);
                                    setContactDetails((previous) => ({
                                      ...previous,
                                      [request.id]: response.data,
                                    }));
                                  } catch (err) {
                                    fail(err);
                                  }
                                }}
                                className="mt-3 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white"
                              >
                                Afficher les coordonnées
                              </button>
                            )}

                            {request.status === "paid" && (
                              <button
                                onClick={async () => {
                                  try {
                                    const response = await boutiqueApi.communicationOpen(request.id);
                                    const conversationId = response.data?.id;
                                    if (!conversationId) throw new Error("Conversation introuvable.");
                                    navigate(`/boutique/communication/${conversationId}`);
                                  } catch (err) {
                                    fail(err);
                                  }
                                }}
                                className="mt-3 ml-2 inline-flex items-center gap-2 rounded-lg bg-sky-700 px-3 py-2 text-xs font-bold text-white"
                              >
                                <span aria-hidden="true">💬</span> Ouvrir la conversation
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* PARAMÈTRES ET DEMANDES DE PRISE EN CHARGE DE L'ENTREPRISE */}
            {ownedBusiness && (
              <section className="mb-6 rounded-2xl border border-sky-200 bg-white p-5 shadow-sm dark:border-sky-900 dark:bg-slate-900">
                <h3 className="text-lg font-black">Mise en relation avec les clients</h3>
                <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
                  <input
                    type="checkbox"
                    checked={selectedBusiness.accept_connection_fees === true}
                    disabled={loading}
                    onChange={(event) => updateBusinessFeeCoverage(event.target.checked)}
                    className="mt-1 h-5 w-5 accent-emerald-700"
                  />
                  <span>
                    <strong className="block text-sm">
                      Accepter de prendre en charge les frais de mise en relation de mes clients
                    </strong>
                    <span className="mt-1 block text-xs text-slate-500">
                      Chaque demande nécessitera votre validation avant tout prélèvement sur le portefeuille de l'entreprise.
                    </span>
                  </span>
                </label>

                <div className="mt-5">
                  <h4 className="mb-3 font-bold">Demandes de prise en charge reçues</h4>
                  {businessContactRequests.length === 0 ? (
                    <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-800">
                      Aucune demande pour le moment.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {businessContactRequests.map((request: any) => (
                        <div key={request.id} className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="font-bold">{request.requester_name || "Client CODE"}</p>
                              <p className="text-sm text-slate-500">
                                Frais : {formatMoney(request.amount, "CODE")}
                              </p>
                            </div>
                            <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                              request.status === "pending" ? "bg-amber-100 text-amber-800" :
                              request.status === "paid" ? "bg-emerald-100 text-emerald-800" :
                              request.status === "rejected" ? "bg-red-100 text-red-800" :
                              "bg-slate-200 text-slate-700"
                            }`}>
                              {request.status === "expired" ? "Expirée" : statusLabel[request.status] || request.status}
                            </span>
                          </div>

                          {request.status === "pending" && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              <button
                                disabled={loading}
                                onClick={() => decideBusinessContact(request.id, "approve")}
                                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                              >
                                Accepter et payer
                              </button>
                              <button
                                disabled={loading}
                                onClick={() => decideBusinessContact(request.id, "reject")}
                                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                              >
                                Refuser
                              </button>
                            </div>
                          )}

                          {request.status === "paid" && (
                            <button
                              onClick={async () => {
                                try {
                                  const response = await boutiqueApi.communicationOpen(request.id);
                                  const conversationId = response.data?.id;
                                  if (!conversationId) throw new Error("Conversation introuvable.");
                                  navigate(`/boutique/communication/${conversationId}`);
                                } catch (err) {
                                  fail(err);
                                }
                              }}
                              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-sm font-bold text-white"
                            >
                              💬 Ouvrir la conversation
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {ownedBusiness && <MusicModule businessId={selectedBusiness.id} preferredCurrency={user?.preferred_currency || "XOF"} />}

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xl font-bold">Produits de l'entreprise</h3>
              {ownedBusiness && <span className="text-xs text-slate-500">Vous gérez cette entreprise</span>}
            </div>

            {ownedBusiness && (
              <form onSubmit={submitProduct} className="mb-6 grid gap-3 rounded-2xl bg-white p-5 shadow-sm dark:bg-slate-900">
                <h4 className="font-bold">Ajouter un produit</h4>
                <input required placeholder="Nom du produit" value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className="rounded-xl border-slate-200 bg-transparent dark:border-slate-700" />
                <textarea required placeholder="Description du produit" value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  className="rounded-xl border-slate-200 bg-transparent dark:border-slate-700" />
                <input type="number" min="1" step="0.01" placeholder="Prix proposé (facultatif)"
                  value={productForm.proposed_price}
                  onChange={(e) => setProductForm({ ...productForm, proposed_price: e.target.value })}
                  className="rounded-xl border-slate-200 bg-transparent dark:border-slate-700" />
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 p-4 text-sm dark:border-slate-700">
                  <Upload size={18} /> Photos (1 à 6 images)
                  <input required type="file" accept="image/jpeg,image/png,image/webp" multiple
                    onChange={(e) => setProductImages(e.target.files)} className="min-w-0 flex-1" />
                </label>
                <button disabled={loading} className="rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white disabled:opacity-50">
                  Soumettre le produit
                </button>
              </form>
            )}

            {products.length === 0 ? (
              <p className="rounded-xl bg-white p-8 text-center text-slate-500 dark:bg-slate-900">Aucun produit publié pour le moment.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((p) => (
                  <article key={p.id} className="overflow-hidden rounded-2xl bg-white shadow-sm dark:bg-slate-900">
                    {p.images?.[0] && <img src={p.images[0].url} alt={p.name} className="h-48 w-full object-cover" />}
                    <div className="p-4">
                      <h4 className="font-bold">{p.name}</h4>
                      <p className="mt-1 text-sm text-slate-500">{p.description}</p>
                      {(p.public_price || p.proposed_price) && <p className="mt-3 font-black text-emerald-700">{formatMoney(p.public_price ?? p.proposed_price, p.currency || "FCFA")}</p>}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "wallet" && (
          <section className="grid gap-5 lg:grid-cols-2">
            {walletUnlocked ? (
              <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-emerald-900 p-7 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <Wallet size={28} />
                  <button type="button" onClick={lockWallet}
                    className="rounded-lg bg-white/10 px-3 py-2 text-sm hover:bg-white/20">
                    Verrouiller
                  </button>
                </div>
                <p className="mt-5 text-sm text-emerald-100">Solde de votre portefeuille</p>
                <p className="mt-2 text-4xl font-black">{formatMoney(wallet?.balance, "CODE")}</p>
                <p className="mt-3 text-xs text-emerald-100">Statut : {statusLabel[wallet?.status || ""] || wallet?.status || "Indisponible"}</p>
              </div>
            ) : (
              <form onSubmit={handleWalletPinSubmit}
                className="rounded-2xl bg-white p-7 shadow-sm dark:bg-slate-900">
                <Wallet size={30} className="mb-4 text-emerald-700" />
                <h3 className="mb-2 text-lg font-bold">
                  {walletPinStatus?.has_pin ? "Déverrouiller mon portefeuille" : "Sécuriser mon portefeuille"}
                </h3>
                <p className="mb-5 text-sm text-slate-500">
                  {walletPinStatus?.has_pin
                    ? "Saisissez votre PIN pour consulter votre solde et vos transactions."
                    : "Créez un PIN personnel de 6 à 8 chiffres."}
                </p>
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]{6,8}"
                  maxLength={8}
                  required
                  autoComplete="new-password"
                  placeholder="Code PIN (6 à 8 chiffres)"
                  value={walletPin}
                  onChange={(e) => setWalletPin(e.target.value)}
                  className="mb-3 w-full rounded-xl border-slate-200 bg-transparent dark:border-slate-700"
                />
                {!walletPinStatus?.has_pin && (
                  <input
                    type="password"
                    inputMode="numeric"
                    pattern="[0-9]{6,8}"
                    maxLength={8}
                    required
                    autoComplete="new-password"
                    placeholder="Confirmer le code PIN"
                    value={walletPinConfirmation}
                    onChange={(e) => setWalletPinConfirmation(e.target.value)}
                    className="mb-4 w-full rounded-xl border-slate-200 bg-transparent dark:border-slate-700"
                  />
                )}
                <button disabled={walletPinLoading}
                  className="w-full rounded-xl bg-emerald-700 p-3 font-bold text-white disabled:opacity-50">
                  {walletPinLoading ? "Vérification..." :
                    walletPinStatus?.has_pin ? "Déverrouiller" : "Créer mon PIN"}
                </button>
              </form>
            )}

            <form onSubmit={submitRecharge} className="rounded-2xl bg-white p-6 shadow-sm dark:bg-slate-900">
              <h3 className="mb-4 text-lg font-bold">Demander une recharge</h3>
              <label className="mb-2 block text-sm">Montant demandé</label>
              <input required type="number" min="1" step="0.01"
                value={rechargeForm.requested_amount}
                onChange={(e) => setRechargeForm({ ...rechargeForm, requested_amount: e.target.value })}
                className="mb-3 w-full rounded-xl border-slate-200 bg-transparent dark:border-slate-700" />
              <label className="mb-2 block text-sm">Moyen de paiement</label>
              <select value={rechargeForm.payment_method}
                onChange={(e) => setRechargeForm({ ...rechargeForm, payment_method: e.target.value })}
                className="mb-3 w-full rounded-xl border-slate-200 bg-transparent dark:border-slate-700">
                <option>Mobile Money</option><option>MTN MoMo</option><option>Moov Money</option><option>Virement bancaire</option><option>Espèces</option>
              </select>
              <input placeholder="Référence de paiement (facultatif)"
                value={rechargeForm.payment_reference}
                onChange={(e) => setRechargeForm({ ...rechargeForm, payment_reference: e.target.value })}
                className="mb-3 w-full rounded-xl border-slate-200 bg-transparent dark:border-slate-700" />
              <textarea placeholder="Informations complémentaires (facultatif)"
                value={rechargeForm.notes}
                onChange={(e) => setRechargeForm({ ...rechargeForm, notes: e.target.value })}
                className="mb-4 w-full rounded-xl border-slate-200 bg-transparent dark:border-slate-700" />
              <button disabled={loading} className="w-full rounded-xl bg-emerald-700 p-3 font-bold text-white">Envoyer la demande</button>
            </form>

            {walletUnlocked && (
              <div className="rounded-2xl bg-white p-6 shadow-sm dark:bg-slate-900">
                <h3 className="mb-4 font-bold">Historique des transactions</h3>
                {transactions.length === 0 ? <p className="text-sm text-slate-500">Aucune transaction.</p> :
                  transactions.map((t) => (
                    <div key={t.id} className="flex justify-between gap-3 border-b border-slate-100 py-3 text-sm dark:border-slate-800">
                      <div><p className="font-semibold">{t.description || t.type}</p><p className="text-xs text-slate-500">{t.created_at ? new Date(t.created_at).toLocaleString("fr-FR") : ""}</p></div>
                      <strong>{formatMoney(t.amount, "CODE")}</strong>
                    </div>
                  ))}
              </div>
            )}
            <div className="rounded-2xl bg-white p-6 shadow-sm dark:bg-slate-900">
              <h3 className="mb-4 font-bold">Mes demandes de recharge</h3>
              {recharges.length === 0 ? <p className="text-sm text-slate-500">Aucune demande.</p> :
                recharges.map((r) => (
                  <div key={r.id} className="flex justify-between border-b border-slate-100 py-3 text-sm dark:border-slate-800">
                    <span>{formatMoney(r.requested_amount, "CODE")}</span>
                    <span className={`rounded-full px-3 py-1 text-xs ${statusColor[r.status] || "bg-slate-100"}`}>{statusLabel[r.status] || r.status}</span>
                  </div>
                ))}
            </div>
          </section>
        )}

        {tab === "cards" && (
          <section className="grid items-start gap-6 xl:grid-cols-2">
            <div className="rounded-2xl bg-white p-5 shadow-sm dark:bg-slate-900 sm:p-6">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black">Carte personnelle</h3>
                  <p className="text-xs text-slate-500">Votre carte CODE</p>
                </div>
                <CreditCard className="text-emerald-700" size={26} />
              </div>

              {personalCards.length === 0 ? (
                <div className="py-6 text-center">
                  <CreditCard className="mx-auto mb-3 text-slate-300" size={42} />
                  <p className="mb-4 text-sm text-slate-500">
                    Vous ne possédez pas encore de carte personnelle.
                  </p>
                  <button
                    onClick={() => action(
                      () => boutiqueApi.requestPersonalCard(),
                      "Demande de carte personnelle envoyée."
                    )}
                    className="rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white hover:bg-emerald-800"
                  >
                    Demander ma carte personnelle
                  </button>
                </div>
              ) : (
                personalCards.map((card) => (
                  <VisualCard
                    key={card.id}
                    card={card}
                    kind="personnelle"
                    holderName={`${user?.prenom || ""} ${user?.nom || ""}`.trim()}
                  />
                ))
              )}
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-sm dark:bg-slate-900 sm:p-6">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black">Mes cartes clients</h3>
                  <p className="text-xs text-slate-500">Vos cartes liées aux entreprises</p>
                </div>
                <ShoppingBag className="text-emerald-700" size={26} />
              </div>

              {customerCards.length === 0 ? (
                <div className="py-6 text-center">
                  <CreditCard className="mx-auto mb-3 text-slate-300" size={42} />
                  <p className="text-sm text-slate-500">
                    Vous n'avez pas encore de carte client.
                  </p>
                </div>
              ) : (
                customerCards.map((card) => (
                  <VisualCard
                    key={card.id}
                    card={card}
                    kind="client"
                    holderName={`${user?.prenom || ""} ${user?.nom || ""}`.trim()}
                  />
                ))
              )}
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-sm dark:bg-slate-900 sm:p-6">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black">Mes cartes professionnelles</h3>
                  <p className="text-xs text-slate-500">
                    Cartes officielles de vos entreprises CODE
                  </p>
                </div>
                <Building2 className="text-emerald-700" size={26} />
              </div>

              {myBusinesses.length === 0 ? (
                <div className="py-6 text-center">
                  <Building2 className="mx-auto mb-3 text-slate-300" size={42} />
                  <p className="text-sm text-slate-500">
                    Vous n'avez pas encore inscrit d'entreprise.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {myBusinesses.map((business) => {
                    const card = businessCards.find(
                      (item) => item.business_id === business.id
                    );
                    const cardLoadFailed = businessCardLoadErrors.includes(business.id);
                    const canRequestCard =
                      business.status === "approved" && business.is_active;

                    return (
                      <article
                        key={business.id}
                        className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                      >
                        <div className="mb-3">
                          <h4 className="font-bold">{business.name}</h4>
                          <p className="text-xs text-slate-500">{business.profession}</p>
                        </div>

                        {card ? (
                          <VisualCard
                            card={card}
                            kind="professionnelle"
                            holderName={business.name}
                          />
                        ) : cardLoadFailed ? (
                          <div className="py-4 text-center">
                            <p className="text-sm text-red-600">
                              Impossible de charger cette carte. Actualisez la Boutique pour réessayer.
                            </p>
                          </div>
                        ) : canRequestCard ? (
                          <div className="py-4 text-center">
                            <CreditCard className="mx-auto mb-3 text-slate-300" size={36} />
                            <p className="mb-4 text-sm text-slate-500">
                              Aucune carte professionnelle n'a encore été créée.
                            </p>
                            <button
                              type="button"
                              disabled={loading}
                              onClick={() => action(
                                () => boutiqueApi.requestBusinessCard(business.id),
                                "Demande de carte professionnelle enregistrée."
                              )}
                              className="rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                            >
                              Demander ma carte professionnelle
                            </button>
                          </div>
                        ) : (
                          <p className="py-4 text-center text-sm text-slate-500">
                            L'entreprise doit être approuvée et active avant de pouvoir demander une carte.
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {tab === "businesses" && (
          <section>
            <h2 className="mb-4 text-xl font-bold">Mes entreprises</h2>
            {myBusinesses.length === 0 ? (
              <div className="rounded-2xl bg-white p-8 text-center dark:bg-slate-900">
                <Building2 className="mx-auto mb-3 text-emerald-700" size={38} />
                <p className="text-slate-500">Vous n'avez pas encore inscrit d'entreprise.</p>
                <button onClick={() => setTab("register")} className="mt-4 rounded-xl bg-emerald-700 px-4 py-3 font-bold text-white">Inscrire mon entreprise</button>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {myBusinesses.map((b) => (
                  <article key={b.id} className="rounded-2xl bg-white p-5 shadow-sm dark:bg-slate-900">
                    <h3 className="text-lg font-bold">{b.name}</h3>
                    <p className="text-sm text-emerald-700">{b.profession}</p>
                    <p className="my-3 text-sm text-slate-500">{b.city || b.country}</p>
                    <span className={`rounded-full px-3 py-1 text-xs ${statusColor[b.status] || "bg-slate-100"}`}>{statusLabel[b.status] || b.status}</span>
                    {b.status === "approved" && (
                      <button onClick={() => openBusiness(b)} className="mt-4 block w-full rounded-xl bg-emerald-700 p-3 font-bold text-white">Gérer la vitrine et les produits</button>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "register" && (
          <form onSubmit={submitBusiness} className="mx-auto max-w-3xl rounded-2xl bg-white p-6 shadow-sm dark:bg-slate-900 sm:p-8">
            <h2 className="mb-2 text-2xl font-black">Inscrire une entreprise</h2>
            <p className="mb-6 text-sm text-slate-500">Votre demande sera examinée avant la publication de votre vitrine.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold">Nom de l'entreprise *
                <input required value={businessForm.name} onChange={(e) => setBusinessForm({ ...businessForm, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border-slate-200 bg-transparent dark:border-slate-700" />
              </label>
              <label className="text-sm font-semibold">Métier *
                <select
                  required
                  value={businessForm.profession_id}
                  onChange={(e) => setBusinessForm({
                    ...businessForm,
                    profession_id: e.target.value,
                  })}
                  disabled={professions.length === 0}
                  className="mt-1 w-full rounded-xl border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="">
                    {professions.length === 0
                      ? "Aucun métier disponible"
                      : "Sélectionnez un métier"}
                  </option>
                  {professionFamilies.map((family) => {
                    const familyProfessions = professions.filter(
                      (profession) => profession.family_id === family.id
                    );

                    if (familyProfessions.length === 0) return null;

                    return (
                      <optgroup key={family.id} label={family.name}>
                        {familyProfessions.map((profession) => (
                          <option key={profession.id} value={profession.id}>
                            {profession.name}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })}
                </select>
                {professions.length === 0 && (
                  <span className="mt-1 block text-xs font-normal text-amber-700">
                    Le catalogue ne contient actuellement aucun métier actif.
                  </span>
                )}
              </label>
              <label className="text-sm font-semibold sm:col-span-2">Description
                <textarea value={businessForm.description} onChange={(e) => setBusinessForm({ ...businessForm, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border-slate-200 bg-transparent dark:border-slate-700" />
              </label>
              <label className="text-sm font-semibold">Adresse
                <input value={businessForm.address} onChange={(e) => setBusinessForm({ ...businessForm, address: e.target.value })}
                  className="mt-1 w-full rounded-xl border-slate-200 bg-transparent dark:border-slate-700" />
              </label>
              <label className="text-sm font-semibold">Ville
                <input value={businessForm.city} onChange={(e) => setBusinessForm({ ...businessForm, city: e.target.value })}
                  className="mt-1 w-full rounded-xl border-slate-200 bg-transparent dark:border-slate-700" />
              </label>
              <label className="text-sm font-semibold">Téléphone
                <input value={businessForm.telephone} onChange={(e) => setBusinessForm({ ...businessForm, telephone: e.target.value })}
                  className="mt-1 w-full rounded-xl border-slate-200 bg-transparent dark:border-slate-700" />
              </label>
              <label className="text-sm font-semibold">E-mail
                <input type="email" value={businessForm.email} onChange={(e) => setBusinessForm({ ...businessForm, email: e.target.value })}
                  className="mt-1 w-full rounded-xl border-slate-200 bg-transparent dark:border-slate-700" />
              </label>
              <label className="text-sm font-semibold sm:col-span-2">
                Cachet officiel de l'entreprise *
                <input
                  key={stampInputKey}
                  type="file"
                  required
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setStampFile(e.target.files?.[0] || null)}
                  className="mt-2 w-full rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                />
                <span className="mt-1 block text-xs font-normal text-slate-500">
                  Image JPEG, PNG ou WEBP — 5 Mo maximum. Ce cachet figurera sur les reçus officiels de votre entreprise.
                </span>
              </label>
            </div>
            <button disabled={loading} className="mt-6 w-full rounded-xl bg-emerald-700 p-4 font-bold text-white disabled:opacity-50">Envoyer ma demande d'inscription</button>
          </form>
        )}

        {loading && <p className="mt-5 text-center text-sm text-slate-500">Chargement en cours...</p>}
        <footer className="mt-10 border-t border-slate-200 py-5 text-center text-xs text-slate-400 dark:border-slate-800">
          Boutique CODE — Un espace pour découvrir, entreprendre et échanger.
        </footer>
      </div>
    </main>
  );
};

export default Boutique;
