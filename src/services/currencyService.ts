import { useEffect, useState } from "react";

type Rate = {
  rate: number;
  date: string;
};

type RateCache = {
  savedAt: number;
  rates: Record<string, Rate>;
};

const CACHE_KEY = "code_currency_rates_v1";
const API_URL = "https://api.frankfurter.dev/v2/rates";
const CACHE_FRESH_MS = 6 * 60 * 60 * 1000;
const CACHE_MAX_AGE_MS = 72 * 60 * 60 * 1000;

const CURRENCIES = [
  "XOF", "XAF", "EUR", "GBP", "CAD", "CHF", "CNY",
  "JPY", "NGN", "GHS", "MAD", "ZAR", "KES", "AED",
  "INR", "BRL", "AUD",
];

let rates: Record<string, Rate> = {};
let savedAt = 0;
let request: Promise<void> | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

function isValidRate(rate: Rate) {
  return (
    Number.isFinite(rate.rate) &&
    rate.rate > 0 &&
    /^\d{4}-\d{2}-\d{2}$/.test(rate.date) &&
    rate.date <= todayUTC()
  );
}

function loadCache() {
  if (typeof window === "undefined") return;

  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return;

    const cache = JSON.parse(raw) as RateCache;
    if (
      !cache ||
      typeof cache.savedAt !== "number" ||
      !cache.rates ||
      Date.now() - cache.savedAt > CACHE_MAX_AGE_MS
    ) {
      return;
    }

    rates = Object.fromEntries(
      Object.entries(cache.rates).filter(([, value]) => isValidRate(value))
    );
    savedAt = cache.savedAt;
  } catch {
    rates = {};
    savedAt = 0;
  }
}

loadCache();

async function refreshRates() {
  if (request) return request;

  if (savedAt && Date.now() - savedAt < CACHE_FRESH_MS) return;

  request = (async () => {
    const url = new URL(API_URL);
    url.searchParams.set("base", "USD");
    url.searchParams.set("quotes", CURRENCIES.join(","));

    const response = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      throw new Error(`Frankfurter HTTP ${response.status}`);
    }

    const data: unknown = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("Réponse de taux invalide.");
    }

    const updated: Record<string, Rate> = { ...rates };
    const receivedValid = new Set<string>();

    for (const item of data) {
      if (
        item &&
        typeof item.quote === "string" &&
        typeof item.rate === "number" &&
        typeof item.date === "string"
      ) {
        const candidate = {
          rate: item.rate,
          date: item.date,
        };

        if (isValidRate(candidate)) {
          updated[item.quote] = candidate;
          receivedValid.add(item.quote);
        }
      }
    }

    if (Object.keys(updated).length > 0) {
      rates = updated;
      // Une réponse partielle ne doit pas bloquer les nouvelles tentatives.
      savedAt = receivedValid.size === CURRENCIES.length
        ? Date.now()
        : Date.now() - CACHE_FRESH_MS + 5 * 60 * 1000;

      try {
        localStorage.setItem(
          CACHE_KEY,
          JSON.stringify({ savedAt, rates } satisfies RateCache)
        );
      } catch {
        // Le service reste utilisable même si le stockage local est indisponible.
      }

      notify();
    }
  })()
    .catch((error) => {
      console.warn("Taux monétaires indisponibles :", error);
    })
    .finally(() => {
      request = null;
    });

  return request;
}

function normalizeCurrency(value?: string) {
  const currency = (value || "XOF").trim().toUpperCase();

  if (currency === "CODE" || currency === "C̸") return "USD";
  if (currency === "FCFA") return "XOF";

  return currency;
}

function nativeFormat(value: number, currency: string) {
  if (currency === "USD") {
    return `${value.toLocaleString("fr-FR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} C̸`;
  }

  if (currency === "XOF" || currency === "XAF") {
    return `${value.toLocaleString("fr-FR", {
      maximumFractionDigits: 2,
    })} FCFA`;
  }

  try {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toLocaleString("fr-FR")} ${currency}`;
  }
}

export function formatMoney(
  value: unknown,
  sourceCurrency = "CODE",
  preferredCurrency = "XOF"
): string {
  const amount = Number(value);

  if (!Number.isFinite(amount)) return "—";

  const source = normalizeCurrency(sourceCurrency);
  const target = normalizeCurrency(preferredCurrency);

  if (source === target) {
    return nativeFormat(amount, source);
  }

  const sourceRate = source === "USD" ? 1 : rates[source]?.rate;
  const targetRate = target === "USD" ? 1 : rates[target]?.rate;

  if (!sourceRate || !targetRate) {
    return `${nativeFormat(amount, source)} (conversion indisponible)`;
  }

  const converted = (amount / sourceRate) * targetRate;

  return nativeFormat(converted, target);
}

export function useCurrency(preferredCurrency = "XOF") {
  const [, setVersion] = useState(0);

  useEffect(() => {
    const update = () => setVersion((value) => value + 1);

    listeners.add(update);
    void refreshRates();

    return () => {
      listeners.delete(update);
    };
  }, []);

  return {
    formatMoney: (value: unknown, sourceCurrency = "CODE") =>
      formatMoney(value, sourceCurrency, preferredCurrency),
    refreshRates,
  };
}
