"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { formatPhp } from "@/lib/format";
import type { Product } from "@/lib/types";
import { useCart } from "./CartProvider";

export function SearchModal() {
  const { isSearchOpen, closeSearch } = useCart();
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    if (!isSearchOpen) return;
    fetch("/api/storefront")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.products)) {
          setProducts(data.products);
        }
      })
      .catch(() => {});
  }, [isSearchOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeSearch();
    };
    if (isSearchOpen) {
      window.addEventListener("keydown", onKeyDown);
    }
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSearchOpen, closeSearch]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }, [products, query]);

  if (!isSearchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 theme-canvas backdrop-blur-md flex flex-col opacity-98">
      <div className="mx-auto w-full max-w-4xl px-6 pt-10 pb-8 flex-1 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b theme-border-strong pb-4">
          <div className="flex items-center gap-4 flex-1">
            <Search size={22} className="theme-gold" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="SEARCH GRAPHIC TEES, CAPS, LIMITED DROPS..."
              className="w-full bg-transparent text-lg sm:text-2xl font-display uppercase tracking-[0.08em] theme-ink placeholder:opacity-45 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={closeSearch}
            className="p-2 theme-ink-muted hover:opacity-75 cursor-pointer"
            aria-label="Close search"
          >
            <X size={24} />
          </button>
        </div>

        <div className="mt-8 overflow-y-auto flex-1">
          <p className="text-[11px] uppercase tracking-[0.22em] theme-ink-muted mb-4">
            {query.trim() ? `Results (${filtered.length})` : "Featured Pieces"}
          </p>
          {filtered.length === 0 ? (
            <p className="text-sm theme-ink-muted py-12">
              No pieces matched &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
              {filtered.map((product) => (
                <Link
                  key={product.id}
                  href={`/product/${product.slug}`}
                  onClick={closeSearch}
                  className="group border theme-border theme-surface hover:border-[#C5A15A]/60 transition-colors p-3 flex gap-4 items-center"
                >
                  <img
                    src={product.images.front}
                    alt={product.name}
                    className="w-16 h-20 object-cover bg-[#171717] shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.2em] theme-gold">
                      {product.category === "caps" ? "Cap" : "T-Shirt"}
                    </p>
                    <p className="text-sm font-medium theme-ink group-hover:text-[#C5A15A] transition-colors truncate mt-0.5">
                      {product.name}
                    </p>
                    <p className="text-xs theme-ink-muted mt-1">
                      {formatPhp(product.pricePhp)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
