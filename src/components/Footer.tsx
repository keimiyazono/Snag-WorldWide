"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { BrandMark } from "./BrandMark";

export function Footer() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<{
    type: "idle" | "loading" | "success" | "error";
    message?: string;
  }>({ type: "idle" });

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus({ type: "loading" });
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({
          type: "error",
          message: data.error || "Subscription failed.",
        });
        return;
      }
      setStatus({ type: "success", message: data.message });
      setEmail("");
    } catch {
      setStatus({
        type: "error",
        message: "Network error. Please try again.",
      });
    }
  }

  return (
    <footer className="theme-footer border-t theme-border theme-ink">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-5">
            <BrandMark showScript />
            <p className="text-sm theme-ink-muted leading-relaxed max-w-sm">
              Independent luxury streetwear engineered for those who move
              without permission. Heavyweight silhouettes, gilded artistry,
              limited numbered runs.
            </p>
            <div className="flex items-center gap-6 pt-2 text-[11px] uppercase tracking-[0.2em] theme-ink-muted">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#C5A15A] transition-colors"
              >
                Instagram
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#C5A15A] transition-colors"
              >
                Facebook
              </a>
              <a
                href="https://tiktok.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#C5A15A] transition-colors"
              >
                TikTok
              </a>
            </div>
          </div>

          {/* Shop Links */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] theme-gold">
              Shop
            </h3>
            <ul className="space-y-2.5 text-sm theme-ink-muted">
              <li>
                <Link href="/shop" className="hover:opacity-75 transition-opacity">
                  All Products
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=t-shirts"
                  className="hover:opacity-75 transition-opacity"
                >
                  Graphic T-Shirts
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=caps"
                  className="hover:opacity-75 transition-opacity"
                >
                  Streetwear Caps
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?collection=new-arrivals"
                  className="hover:opacity-75 transition-opacity"
                >
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?collection=limited-drops"
                  className="hover:opacity-75 transition-opacity"
                >
                  Limited Drops
                </Link>
              </li>
            </ul>
          </div>

          {/* Support Links */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] theme-gold">
              Client Care &amp; Legal
            </h3>
            <ul className="space-y-2.5 text-sm theme-ink-muted">
              <li>
                <Link
                  href="/track"
                  className="hover:opacity-75 transition-opacity"
                >
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link
                  href="/shipping-returns"
                  className="hover:opacity-75 transition-opacity"
                >
                  Shipping &amp; Returns
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="hover:opacity-75 transition-opacity"
                >
                  About the Brand
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy-policy"
                  className="hover:opacity-75 transition-opacity"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="hover:opacity-75 transition-opacity"
                >
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link
                  href="/admin"
                  className="hover:text-[#C5A15A] transition-colors"
                >
                  Store Owner Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Footer Newsletter */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] theme-gold">
              Private List
            </h3>
            <p className="text-sm theme-ink-muted">
              First access to numbered capsules and restocks.
            </p>
            <form onSubmit={handleSubscribe} className="space-y-2">
              <div className="flex border theme-border-strong theme-surface focus-within:border-[#C5A15A] transition-colors">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm theme-ink placeholder:opacity-50 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={status.type === "loading"}
                  className="px-4 bg-[#C5A15A] text-[#080808] hover:bg-[#D4B475] transition-colors flex items-center justify-center cursor-pointer disabled:opacity-50"
                  aria-label="Subscribe"
                >
                  <ArrowRight size={16} />
                </button>
              </div>
              {status.message && (
                <p
                  className={`text-xs ${
                    status.type === "error" ? "text-red-500" : "theme-gold"
                  }`}
                >
                  {status.message}
                </p>
              )}
            </form>
          </div>
        </div>

        <div className="mt-14 pt-6 border-t theme-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs theme-ink-muted">
          <p>&copy; 2026 SNAG WORLDWIDE. All Rights Reserved.</p>
          <p className="tracking-[0.16em] uppercase">
            Philippine Streetwear Atelier &middot; GCash / Maya / Bank QR Ready
          </p>
        </div>
      </div>
    </footer>
  );
}
