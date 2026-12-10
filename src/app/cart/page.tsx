"use client";

import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/components/CartProvider";
import { formatPhp } from "@/lib/format";

export default function CartPage() {
  const { items, subtotalPhp, updateQuantity, removeItem, hydrated } =
    useCart();
  const [shippingFee, setShippingFee] = useState(180);
  const [freeThreshold, setFreeThreshold] = useState(5000);

  useEffect(() => {
    fetch("/api/storefront")
      .then((r) => r.json())
      .then((d) => {
        if (d?.settings) {
          setShippingFee(Number(d.settings.shippingFeePhp ?? 180));
          setFreeThreshold(Number(d.settings.freeShippingThresholdPhp ?? 5000));
        }
      })
      .catch(() => {});
  }, []);

  const estimatedShipping =
    items.length === 0 ? 0 : subtotalPhp >= freeThreshold ? 0 : shippingFee;

  return (
    <div className="min-h-screen theme-canvas pt-32 pb-24 px-5 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[1280px]">
        <div className="border-b theme-border pb-8 mb-10">
          <p className="text-[11px] uppercase tracking-[0.28em] theme-gold mb-2">
            Order Bag
          </p>
          <h1 className="font-display text-5xl sm:text-6xl font-extrabold uppercase tracking-[-0.01em]">
            Shopping Cart
          </h1>
        </div>

        {!hydrated ? (
          <p className="text-xs uppercase tracking-[0.24em] theme-ink-muted py-12">
            Restoring bag...
          </p>
        ) : items.length === 0 ? (
          <div className="border theme-border theme-surface py-20 text-center space-y-5">
            <ShoppingBag size={32} className="mx-auto theme-gold" />
            <h2 className="font-display text-3xl uppercase">
              Your Shopping Bag Is Empty
            </h2>
            <p className="text-sm theme-ink-muted max-w-md mx-auto">
              Add heavyweight graphic tees or structured headwear to begin
              checkout.
            </p>
            <Link
              href="/shop"
              className="inline-block px-8 py-4 bg-[#C5A15A] text-[#080808] text-xs font-bold uppercase tracking-[0.22em] hover:bg-[#D4B475] transition-colors"
            >
              Shop Collection
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-8 divide-y theme-border border-y theme-border">
              {items.map((item) => (
                <div
                  key={`${item.productId}-${item.size}-${item.color}`}
                  className="py-6 flex gap-5 sm:gap-6 items-center"
                >
                  <Link
                    href={`/product/${item.slug}`}
                    className="w-24 h-30 theme-surface-2 border theme-border shrink-0 overflow-hidden"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <Link
                          href={`/product/${item.slug}`}
                          className="font-display text-2xl font-bold uppercase hover:text-[#C5A15A] transition-colors"
                        >
                          {item.name}
                        </Link>
                        <p className="text-xs uppercase tracking-[0.16em] theme-ink-muted mt-1">
                          Size: {item.size} &middot; Color: {item.color}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          removeItem(item.productId, item.size, item.color)
                        }
                        className="theme-ink-muted hover:text-red-500 cursor-pointer p-1"
                        aria-label="Remove item"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-2">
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
                          className="p-2 theme-ink-muted hover:opacity-75 cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={13} />
                        </button>
                        <span className="px-4 text-xs font-semibold">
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
                          className="p-2 theme-ink-muted hover:opacity-75 cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      <p className="text-base font-semibold theme-ink">
                        {formatPhp(item.pricePhp * item.quantity)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <aside className="lg:col-span-4 border theme-border theme-surface p-6 sm:p-8 h-fit space-y-6">
              <h2 className="font-display text-3xl font-bold uppercase tracking-wide border-b theme-border pb-4">
                Order Summary
              </h2>

              <div className="space-y-3 text-sm">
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
                <div className="flex justify-between pt-4 border-t theme-border text-base font-semibold">
                  <span className="font-display text-xl uppercase tracking-wider">
                    Total
                  </span>
                  <span className="theme-gold text-lg">
                    {formatPhp(subtotalPhp + estimatedShipping)}
                  </span>
                </div>
              </div>

              <Link
                href="/checkout"
                className="w-full py-4 bg-[#C5A15A] text-[#080808] text-xs font-bold uppercase tracking-[0.22em] hover:bg-[#D4B475] transition-colors flex items-center justify-center gap-2"
              >
                Proceed to Checkout <ArrowRight size={15} />
              </Link>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
