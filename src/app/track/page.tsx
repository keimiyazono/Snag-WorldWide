"use client";

import { ArrowRight, Search, Shield } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function TrackOrderPage() {
  const router = useRouter();
  const [orderRef, setOrderRef] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setChecking(true);

    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(orderRef.trim())}?email=${encodeURIComponent(email.trim())}`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No matching order found.");
        setChecking(false);
        return;
      }
      router.push(
        `/orders/${encodeURIComponent(data.order.orderRef)}?email=${encodeURIComponent(email.trim())}`
      );
    } catch {
      setError("Unable to verify order right now.");
      setChecking(false);
    }
  }

  return (
    <div className="min-h-screen theme-canvas pt-32 pb-24 px-5 sm:px-8">
      <div className="mx-auto max-w-xl space-y-10">
        <div className="space-y-3 border-b theme-border pb-6">
          <p className="text-[11px] uppercase tracking-[0.28em] theme-gold">
            SNAG Worldwide Client Portal
          </p>
          <h1 className="font-display text-5xl sm:text-6xl font-extrabold uppercase">
            Track Your Order
          </h1>
          <p className="text-sm theme-ink-muted">
            Enter your Order Reference Number and checkout email to view payment
            verification and fulfillment status.
          </p>
        </div>

        <form
          onSubmit={handleLookup}
          className="border theme-border theme-surface p-6 sm:p-8 space-y-5"
        >
          <div className="space-y-1.5">
            <label className="text-[11px] uppercase tracking-[0.18em] theme-ink-muted block">
              Order Reference Number
            </label>
            <input
              type="text"
              required
              value={orderRef}
              onChange={(e) => setOrderRef(e.target.value)}
              placeholder="SNAG-20261211-XXXX"
              className="w-full theme-input border px-4 py-3 text-sm font-mono focus:outline-none focus:border-[#C5A15A]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] uppercase tracking-[0.18em] theme-ink-muted block">
              Checkout Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              className="w-full theme-input border px-4 py-3 text-sm focus:outline-none focus:border-[#C5A15A]"
            />
          </div>

          {error && (
            <p className="text-xs text-red-500 border border-red-900/50 bg-red-950/20 p-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={checking}
            className="w-full py-4 bg-[#C5A15A] text-[#080808] text-xs font-bold uppercase tracking-[0.22em] hover:bg-[#D4B475] transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Search size={15} />
            {checking ? "Locating Order..." : "Check Order Status"}
          </button>
        </form>

        <div className="border theme-border theme-surface p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield size={18} className="theme-gold" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider theme-ink">
                Store Owner / Admin
              </p>
              <p className="text-xs theme-ink-muted">
                Verify payments, upload QR codes, and manage inventory.
              </p>
            </div>
          </div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] theme-gold hover:underline"
          >
            Open Admin <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </div>
  );
}
