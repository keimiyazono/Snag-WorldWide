"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { formatPhp } from "@/lib/format";
import type { Product } from "@/lib/types";
import { useCart } from "./CartProvider";

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();

  const isSoldOut = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= 5;
  const defaultSize = product.sizes[0] || "One Size";
  const defaultColor = product.colors[0]?.name || "Obsidian Black";

  function handleQuickAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (isSoldOut) return;
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        category: product.category,
        pricePhp: product.pricePhp,
        image: product.images.front,
        size: defaultSize,
        color: defaultColor,
        quantity: 1,
        maxStock: product.stock,
      },
      true
    );
  }

  return (
    <article className="group flex flex-col border theme-border theme-surface hover:border-[#C5A15A]/60 transition-colors duration-300">
      <Link
        href={`/product/${product.slug}`}
        className="relative aspect-[4/5] w-full overflow-hidden bg-[#121212] block"
      >
        <img
          src={product.images.front}
          alt={`${product.name} front view`}
          className="absolute inset-0 w-full h-full object-cover transition-all duration-700 group-hover:scale-[1.03] group-hover:opacity-0"
        />
        <img
          src={product.images.back || product.images.model || product.images.front}
          alt={`${product.name} alternate view`}
          className="absolute inset-0 w-full h-full object-cover opacity-0 transition-all duration-700 group-hover:opacity-100 group-hover:scale-[1.03]"
        />

        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
          <div className="flex flex-wrap gap-1.5">
            {product.collections.includes("limited-drops") && (
              <span className="px-2.5 py-1 bg-[#080808]/90 border border-[#C5A15A]/50 text-[#C5A15A] text-[10px] font-semibold uppercase tracking-[0.18em]">
                Limited Drop
              </span>
            )}
            {product.isPlaceholder && (
              <span className="px-2.5 py-1 bg-[#080808]/85 border border-[#333333] text-[#9A968E] text-[9px] uppercase tracking-[0.16em]">
                Sample Slot
              </span>
            )}
          </div>

          {isSoldOut ? (
            <span className="px-2.5 py-1 bg-red-950/90 border border-red-800/60 text-red-200 text-[10px] uppercase tracking-[0.16em]">
              Sold Out
            </span>
          ) : isLowStock ? (
            <span className="px-2.5 py-1 bg-[#080808]/90 border border-[#C5A15A]/40 text-[#C5A15A] text-[10px] uppercase tracking-[0.16em]">
              {product.stock} Left
            </span>
          ) : null}
        </div>

        <div className="absolute inset-x-3 bottom-3 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
          <button
            type="button"
            disabled={isSoldOut}
            onClick={handleQuickAdd}
            className="w-full py-3 bg-[#080808]/95 border border-[#C5A15A]/70 text-[#F5F3EE] hover:bg-[#C5A15A] hover:text-[#080808] text-[11px] font-bold uppercase tracking-[0.2em] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Plus size={14} />
            {isSoldOut ? "Sold Out" : `Quick Add (${defaultSize})`}
          </button>
        </div>
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.2em] theme-ink-muted mb-1">
            <span>{product.category === "caps" ? "Headwear" : "Apparel"}</span>
            <span>{isSoldOut ? "Unavailable" : "In Stock"}</span>
          </div>
          <Link
            href={`/product/${product.slug}`}
            className="font-display text-xl font-bold uppercase tracking-[0.04em] theme-ink hover:text-[#C5A15A] transition-colors block leading-tight"
          >
            {product.name}
          </Link>
        </div>

        <div className="flex items-center justify-between pt-2 border-t theme-border">
          <span className="text-sm font-semibold theme-ink">
            {formatPhp(product.pricePhp)}
          </span>

          <div className="flex items-center gap-1.5" aria-label="Available colors">
            {product.colors.map((c) => (
              <span
                key={c.name}
                title={c.name}
                className="w-3.5 h-3.5 border theme-border-strong"
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
