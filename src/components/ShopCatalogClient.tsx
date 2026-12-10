"use client";

import { SlidersHorizontal } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import type { Product } from "@/lib/types";
import { ProductCard } from "./ProductCard";

type FilterTab =
  | "all"
  | "t-shirts"
  | "caps"
  | "new-arrivals"
  | "best-sellers"
  | "limited-drops";

const TABS: { key: FilterTab; label: string }[] = [
  { key: "all", label: "All Products" },
  { key: "t-shirts", label: "T-Shirts" },
  { key: "caps", label: "Caps" },
  { key: "new-arrivals", label: "New Arrivals" },
  { key: "best-sellers", label: "Best Sellers" },
  { key: "limited-drops", label: "Limited Drops" },
];

export function ShopCatalogClient({ products }: { products: Product[] }) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialTab = (() => {
    const cat = searchParams.get("category");
    const col = searchParams.get("collection");
    if (cat === "t-shirts" || cat === "caps") return cat;
    if (
      col === "new-arrivals" ||
      col === "best-sellers" ||
      col === "limited-drops"
    ) {
      return col;
    }
    return "all";
  })();

  const [activeTab, setActiveTab] = useState<FilterTab>(initialTab);
  const [sortBy, setSortBy] = useState<
    "featured" | "price-asc" | "price-desc" | "newest"
  >("featured");
  const [inStockOnly, setInStockOnly] = useState(false);

  function selectTab(tab: FilterTab) {
    setActiveTab(tab);
    if (tab === "all") {
      router.replace("/shop", { scroll: false });
    } else if (tab === "t-shirts" || tab === "caps") {
      router.replace(`/shop?category=${tab}`, { scroll: false });
    } else {
      router.replace(`/shop?collection=${tab}`, { scroll: false });
    }
  }

  const filtered = useMemo(() => {
    let list = [...products];

    if (activeTab === "t-shirts" || activeTab === "caps") {
      list = list.filter((p) => p.category === activeTab);
    } else if (activeTab !== "all") {
      list = list.filter((p) => p.collections.includes(activeTab));
    }

    if (inStockOnly) {
      list = list.filter((p) => p.stock > 0);
    }

    if (sortBy === "price-asc") {
      list.sort((a, b) => a.pricePhp - b.pricePhp);
    } else if (sortBy === "price-desc") {
      list.sort((a, b) => b.pricePhp - a.pricePhp);
    } else if (sortBy === "newest") {
      list.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } else {
      list.sort((a, b) => a.featuredOrder - b.featuredOrder);
    }

    return list;
  }, [products, activeTab, inStockOnly, sortBy]);

  return (
    <div className="space-y-10">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-y theme-border py-5">
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => selectTab(tab.key)}
                className={`px-4 py-2 text-[11px] uppercase tracking-[0.2em] border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#C5A15A] text-[#080808] border-[#C5A15A] font-bold"
                    : "theme-surface theme-ink-soft theme-border-strong hover:border-[#C5A15A]/60"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-2 text-xs theme-ink-muted cursor-pointer select-none">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="accent-[#C5A15A]"
            />
            <span className="uppercase tracking-[0.15em] text-[11px]">
              In Stock Only
            </span>
          </label>

          <div className="flex items-center gap-2 border theme-border-strong theme-surface px-3 py-2">
            <SlidersHorizontal size={14} className="theme-gold" />
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as
                    | "featured"
                    | "price-asc"
                    | "price-desc"
                    | "newest"
                )
              }
              aria-label="Sort products"
              className="bg-transparent text-[11px] uppercase tracking-[0.18em] theme-ink focus:outline-none cursor-pointer"
            >
              <option value="featured" className="theme-canvas">
                Sort: Featured
              </option>
              <option value="price-asc" className="theme-canvas">
                Price: Low to High
              </option>
              <option value="price-desc" className="theme-canvas">
                Price: High to Low
              </option>
              <option value="newest" className="theme-canvas">
                Newest Drops
              </option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs uppercase tracking-[0.2em] theme-ink-muted">
        <span>Showing {filtered.length} Pieces</span>
        <span>Philippine Peso (PHP)</span>
      </div>

      {filtered.length === 0 ? (
        <div className="border theme-border theme-surface py-20 text-center space-y-4">
          <p className="font-display text-3xl uppercase">
            No Pieces Match This Filter
          </p>
          <button
            type="button"
            onClick={() => {
              selectTab("all");
              setInStockOnly(false);
            }}
            className="px-6 py-3 border border-[#C5A15A] theme-gold text-xs uppercase tracking-[0.2em] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
