import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Store,
  MapPin,
  BriefcaseBusiness,
  Package,
  RefreshCw,
  ArrowLeft,
} from "lucide-react";
import api from "@/utils/axios";
import VitrineMusicPlayer from "@/components/boutique/VitrineMusicPlayer";

type Business = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  profession?: string | null;
  city?: string | null;
  country?: string | null;
  logo_url?: string | null;
};

type ProductImage = {
  id: number;
  url: string;
  position: number;
};

type Product = {
  id: number;
  name: string;
  description?: string;
  public_price?: number | null;
  currency?: string | null;
  commercial_terms?: string | null;
  images?: ProductImage[];
};

const VitrineEntreprise: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();

  const [business, setBusiness] = useState<Business | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadPublicBusiness = async () => {
      if (!slug) {
        setError("Adresse de vitrine invalide.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const businessResponse = await api.get(
          `/api/boutique/businesses/slug/${encodeURIComponent(slug)}`
        );

        const businessData = businessResponse.data as Business;

        if (!businessData?.id) {
          throw new Error("Entreprise introuvable.");
        }

        const productsResponse = await api.get(
          `/api/boutique/products/business/${businessData.id}`
        );

        if (!cancelled) {
          setBusiness(businessData);
          setProducts(
            Array.isArray(productsResponse.data)
              ? productsResponse.data
              : []
          );
        }
      } catch {
        if (!cancelled) {
          setError(
            "Cette entreprise est introuvable ou sa vitrine n'est pas disponible."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadPublicBusiness();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <RefreshCw className="mx-auto mb-4 animate-spin text-emerald-700" size={42} />
          <p className="text-slate-600 dark:text-slate-300">
            Chargement de la vitrine CODE...
          </p>
        </div>
      </main>
    );
  }

  if (error || !business) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
        <section className="w-full max-w-lg rounded-3xl bg-white p-8 text-center shadow-xl dark:bg-slate-900">
          <Store className="mx-auto mb-4 text-red-600" size={48} />
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            Vitrine indisponible
          </h1>
          <p className="mt-3 text-slate-600 dark:text-slate-300">
            {error || "Entreprise introuvable."}
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 font-bold text-white"
          >
            <ArrowLeft size={18} />
            Retour à CODE
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link to="/" className="text-2xl font-black tracking-wider text-emerald-700">
            CODE
          </Link>

          <Link
            to="/"
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold dark:border-slate-700"
          >
            Accueil
          </Link>
        </div>
      </header>

      <section className="bg-gradient-to-br from-emerald-950 via-emerald-800 to-slate-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 py-12 text-center sm:flex-row sm:text-left">
          {business.logo_url ? (
            <img
              src={business.logo_url}
              alt={`Logo ${business.name}`}
              className="h-28 w-28 rounded-2xl border border-white/20 bg-white object-contain p-2"
            />
          ) : (
            <div className="flex h-28 w-28 items-center justify-center rounded-2xl bg-white/10">
              <Store size={48} />
            </div>
          )}

          <div className="min-w-0">
            <p className="text-sm font-bold uppercase tracking-widest text-emerald-200">
              Vitrine professionnelle CODE
            </p>

            <h1 className="mt-2 text-3xl font-black sm:text-4xl">
              {business.name}
            </h1>

            {business.profession && (
              <p className="mt-2 flex items-center justify-center gap-2 text-emerald-100 sm:justify-start">
                <BriefcaseBusiness size={18} />
                {business.profession}
              </p>
            )}

            {(business.city || business.country) && (
              <p className="mt-2 flex items-center justify-center gap-2 text-sm text-emerald-100 sm:justify-start">
                <MapPin size={17} />
                {[business.city, business.country].filter(Boolean).join(", ")}
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-10">
        {business && (
          <VitrineMusicPlayer businessId={business.id} />
        )}

        {business.description && (
          <section className="mb-10 rounded-2xl bg-white p-6 shadow-sm dark:bg-slate-900">
            <h2 className="text-xl font-black">À propos</h2>
            <p className="mt-3 whitespace-pre-line leading-7 text-slate-600 dark:text-slate-300">
              {business.description}
            </p>
          </section>
        )}

        <section>
          <div className="mb-6 flex items-center gap-3">
            <Package className="text-emerald-700" size={28} />
            <div>
              <h2 className="text-2xl font-black">Nos produits</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Produits validés et publiés sur CODE
              </p>
            </div>
          </div>

          {products.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
              <Package className="mx-auto mb-3 text-slate-400" size={42} />
              <p className="font-semibold text-slate-600 dark:text-slate-300">
                Aucun produit publié pour le moment.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="overflow-hidden rounded-2xl bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg dark:bg-slate-900"
                >
                  {product.images?.[0]?.url ? (
                    <img
                      src={product.images[0].url}
                      alt={product.name}
                      className="h-56 w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-56 items-center justify-center bg-slate-100 dark:bg-slate-800">
                      <Package size={48} className="text-slate-400" />
                    </div>
                  )}

                  <div className="p-5">
                    <h3 className="text-lg font-black">
                      {product.name}
                    </h3>

                    {product.description && (
                      <p className="mt-2 line-clamp-4 whitespace-pre-line text-sm leading-6 text-slate-600 dark:text-slate-300">
                        {product.description}
                      </p>
                    )}

                    {product.public_price !== null &&
                      product.public_price !== undefined && (
                        <p className="mt-4 text-lg font-black text-emerald-700 dark:text-emerald-400">
                          {product.public_price.toLocaleString("fr-FR")}{" "}
                          {product.currency || ""}
                        </p>
                      )}

                    {product.commercial_terms && (
                      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                        {product.commercial_terms}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="mt-14 border-t border-slate-200 py-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
          Vitrine publique — Écosystème CODE
        </footer>
      </div>
    </main>
  );
};

export default VitrineEntreprise;
