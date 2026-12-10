import type { GoogleFormPrefillEntries, PaymentMethodCode } from "./types";

export function formatPhp(amount: number): string {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-PH", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function paymentMethodLabel(code: PaymentMethodCode): string {
  switch (code) {
    case "gcash":
      return "GCash";
    case "maya":
      return "Maya";
    case "bank_transfer":
      return "Bank Transfer";
    case "cod":
      return "Cash on Delivery";
  }
}

export function buildPrefilledGoogleFormUrl(
  baseUrl: string,
  entries: GoogleFormPrefillEntries,
  values: {
    orderRef: string;
    fullName: string;
    email: string;
    paymentMethod: string;
    amountPaid: number;
  }
): string {
  const trimmed = baseUrl.trim();
  if (!trimmed) return "";

  try {
    const url = new URL(trimmed);
    const params = url.searchParams;
    if (entries.orderRef.trim()) {
      params.set(normalizeEntryKey(entries.orderRef), values.orderRef);
    }
    if (entries.fullName.trim()) {
      params.set(normalizeEntryKey(entries.fullName), values.fullName);
    }
    if (entries.email.trim()) {
      params.set(normalizeEntryKey(entries.email), values.email);
    }
    if (entries.paymentMethod.trim()) {
      params.set(normalizeEntryKey(entries.paymentMethod), values.paymentMethod);
    }
    if (entries.amountPaid.trim()) {
      params.set(normalizeEntryKey(entries.amountPaid), String(values.amountPaid));
    }
    return url.toString();
  } catch {
    return trimmed;
  }
}

function normalizeEntryKey(raw: string): string {
  const clean = raw.trim();
  return clean.startsWith("entry.") ? clean : `entry.${clean}`;
}

export function getGoogleFormEmbedUrl(prefilledUrl: string): string | null {
  if (!prefilledUrl) return null;
  try {
    const u = new URL(prefilledUrl);
    if (!u.hostname.includes("docs.google.com")) return null;
    u.searchParams.set("embedded", "true");
    return u.toString();
  } catch {
    return null;
  }
}
