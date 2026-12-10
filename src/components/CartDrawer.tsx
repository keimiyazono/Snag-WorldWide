"use client";

import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPhp } from "@/lib/format";
import { useCart } from "./CartProvider";

export function CartDrawer() {
  const {
    items,
    subtotalPhp,
    totalQuantity,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeItem,
  } = useCart();

  const [shippingFee, setShippingFee] = useState(180);
  const [freeThreshold, setFreeThreshold] = useState(5000);

  useEffect(() => {
    if (!isCartOpen) return;
    fetch("/api/storefront")
      .then((r) => r.json())
      .then((data) => {
        if (data?.settings) {
          setShippingFee(Number(data.settings.shippingFeePhp ?? 180));
          setFreeThreshold(
            Number(data.settings.freeShippingThresholdPhp ?? 5000)
          );
        }
      })
      .catch(() => {});
  }, [isCartOpen]);

  const estimatedShipping =
    items.length === 0 ? 0 : subtotalPhp >= freeThreshold ? 0 : shippingFee;

  return (
    <div
      className={`fixed inset-0 z-50 transition-opacity duration-300 ${
        isCartOpen
          ? "opacity-100 pointer-events-auto"
          : "opacity-0 pointer-events-none"
      }`}
      aria-hidden={!isCartOpen}
    >
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-xs"
        onClick={closeCart}
      />

      <aside
        className={`absolute top-0 right-0 h-full w-full max-w-md theme-canvas border-l theme-border flex flex-col transition-transform duration-400 ease-out ${
          isCartOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="px-6 py-5 border-b theme-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ShoppingBag size={18} className="theme-gold" />
            <h2 className="font-display text-2xl font-bold uppercase tracking-[0.12em]">
              Shopping Bag
            </h2>
            <span className="text-xs theme-ink-muted tracking-[0.15em]">
              ({totalQuantity})
            </span>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="p-1.5 theme-ink-muted hover:opacity-75 transition-colors cursor-pointer"
            aria-label="Close bag"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <div className="w-14 h-14 border theme-border flex items-center justify-center mb-4">
                <ShoppingBag size={22} className="theme-gold" />
              </div>
              <p className="font-display text-2xl uppercase tracking-wider mb-2">
                Your Bag Is Empty
              </p>
              <p className="text-sm theme-ink-muted max-w-xs mb-6">
                Explore limited drops, heavyweight graphic tees, and structured
                headwear.
              </p>
              <Link
                href="/shop"
                onClick={closeCart}
                className="px-7 py-3 bg-[#C5A15A] text-[#080808] text-xs font-bold uppercase tracking-[0.2em] hover:bg-[#D4B475] transition-colors"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={`${item.productId}-${item.size}-${item.color}`}
                className="flex gap-4 pb-5 border-b theme-border"
              >
                <Link
                  href={`/product/${item.slug}`}
                  onClick={closeCart}
                  className="w-20 h-24 theme-surface-2 border theme-border shrink-0 overflow-hidden"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={closeCart}
                        className="text-sm font-medium theme-ink hover:text-[#C5A15A] transition-colors truncate"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          removeItem(item.productId, item.size, item.color)
                        }
                        className="theme-ink-muted hover:text-red-500 transition-colors cursor-pointer"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <p className="text-xs theme-ink-muted mt-1">
                      {item.size} &middot; {item.color}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border theme-border-strong theme-surface-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(
                            item.productId,
                            item.size,
                            item.color,
                            item.quantity - 1
                          )
                        }
                        className="p-1.5 theme-ink-muted hover:opacity-75 cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="px-3 text-xs font-medium">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(
                            item.productId,
                            item.size,
                            item.color,
                            item.quantity + 1
                          )
                        }
                        className="p-1.5 theme-ink-muted hover:opacity-75 cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    <span className="text-sm font-semibold theme-ink">
                      {formatPhp(item.pricePhp * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="px-6 py-5 border-t theme-border theme-surface space-y-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between theme-ink-muted">
                <span>Subtotal</span>
                <span className="theme-ink">{formatPhp(subtotalPhp)}</span>
              </div>
              <div className="flex justify-between theme-ink-muted">
                <span>Shipping Estimate</span>
                <span className="theme-ink">
                  {estimatedShipping === 0
                    ? "Complimentary"
                    : formatPhp(estimatedShipping)}
                </span>
              </div>
              {subtotalPhp < freeThreshold && (
                <p className="text-[11px] theme-gold">
                  Add {formatPhp(freeThreshold - subtotalPhp)} more for
                  complimentary shipping.
                </p>
              )}
              <div className="flex justify-between pt-2 border-t theme-border text-base font-semibold">
                <span className="uppercase tracking-[0.12em] font-display text-lg">
                  Estimated Total
                </span>
                <span className="theme-gold">
                  {formatPhp(subtotalPhp + estimatedShipping)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/cart"
                onClick={closeCart}
                className="py-3.5 border theme-border-strong text-center text-xs font-semibold uppercase tracking-[0.18em] theme-ink hover:border-[#C5A15A] transition-colors"
              >
                View Bag
              </Link>
              <Link
                href="/checkout"
                onClick={closeCart}
                className="py-3.5 bg-[#C5A15A] text-[#080808] text-center text-xs font-bold uppercase tracking-[0.18em] hover:bg-[#D4B475] transition-colors flex items-center justify-center gap-2"
              >
                Checkout <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
