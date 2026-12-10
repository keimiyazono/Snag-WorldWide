"use client";

import {
  Check,
  ChevronRight,
  Minus,
  Plus,
  Ruler,
  ShieldCheck,
  Truck,
  X,
  ZoomIn,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPhp } from "@/lib/format";
import type { Product, ProductReview, ProductReviewStats } from "@/lib/types";
import { useCart } from "./CartProvider";
import { ProductCard } from "./ProductCard";
import { ProductReviewsSection } from "./ProductReviewsSection";

export function ProductDetailClient({
  product,
  relatedProducts,
  shippingFeePhp,
  freeThresholdPhp,
  initialReviews,
  initialReviewStats,
}: {
  product: Product;
  relatedProducts: Product[];
  shippingFeePhp: number;
  freeThresholdPhp: number;
  initialReviews: ProductReview[];
  initialReviewStats: ProductReviewStats;
}) {
  const router = useRouter();
  const { addItem } = useCart();

  const gallery = [
    { key: "Front", url: product.images.front },
    { key: "Back", url: product.images.back },
    { key: "Detail", url: product.images.detail },
    { key: "Model", url: product.images.model },
  ].filter((g) => Boolean(g.url));

  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState(
    product.sizes[0] || "One Size"
  );
  const [selectedColor, setSelectedColor] = useState(
    product.colors[0]?.name || "Obsidian Black"
  );
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<"details" | "size" | "shipping">(
    "details"
  );
  const [zoomOpen, setZoomOpen] = useState(false);

  const isSoldOut = product.stock <= 0;
  const currentImage = gallery[activeIndex]?.url || product.images.front;

  function handleAddToCart(buyNow = false) {
    if (isSoldOut) return;
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        category: product.category,
        pricePhp: product.pricePhp,
        image: product.images.front,
        size: selectedSize,
        color: selectedColor,
        quantity,
        maxStock: product.stock,
      },
      !buyNow
    );
    if (buyNow) {
      router.push("/checkout");
    }
  }

  return (
    <div className="space-y-24">
      <nav className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] theme-ink-muted">
        <Link href="/" className="hover:opacity-75">
          Home
        </Link>
        <ChevronRight size={13} />
        <Link href="/shop" className="hover:opacity-75">
          Shop
        </Link>
        <ChevronRight size={13} />
        <Link
          href={`/shop?category=${product.category}`}
          className="hover:opacity-75"
        >
          {product.category === "caps" ? "Caps" : "T-Shirts"}
        </Link>
        <ChevronRight size={13} />
        <span className="theme-gold truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        {/* Left Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div
            className="relative aspect-[4/5] w-full bg-[#101010] border theme-border overflow-hidden group cursor-zoom-in"
            onClick={() => setZoomOpen(true)}
          >
            <img
              src={currentImage}
              alt={`${product.name} - ${gallery[activeIndex]?.key || "View"}`}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <div className="absolute bottom-4 right-4 px-3 py-1.5 bg-[#080808]/85 border border-[#2E2E2E] text-[10px] uppercase tracking-[0.2em] text-[#F5F3EE] inline-flex items-center gap-1.5">
              <ZoomIn size={13} className="text-[#C5A15A]" />
              {gallery[activeIndex]?.key || "Front"} View
            </div>
            {product.isPlaceholder && (
              <div className="absolute top-4 left-4 px-3 py-1 bg-[#080808]/90 border border-[#C5A15A]/45 text-[10px] uppercase tracking-[0.18em] text-[#C5A15A]">
                Studio Placeholder — Replace Photos in Admin
              </div>
            )}
          </div>

          <div className="grid grid-cols-4 gap-3">
            {gallery.map((item, idx) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`relative aspect-[4/5] border overflow-hidden cursor-pointer transition-all bg-[#101010] ${
                  activeIndex === idx
                    ? "border-[#C5A15A]"
                    : "theme-border opacity-65 hover:opacity-100"
                }`}
              >
                <img
                  src={item.url}
                  alt={item.key}
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-0 inset-x-0 bg-[#080808]/85 py-1 text-[9px] uppercase tracking-[0.2em] text-center text-[#F5F3EE]">
                  {item.key}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Right Purchase Column */}
        <div className="lg:col-span-5 space-y-8">
          <div className="space-y-3 border-b theme-border pb-6">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.24em]">
              <span className="theme-gold">
                {product.category === "caps"
                  ? "Structured Headwear"
                  : "Heavyweight Streetwear"}
              </span>
              <span
                className={
                  isSoldOut
                    ? "text-red-500"
                    : product.stock <= 5
                      ? "theme-gold"
                      : "text-emerald-500"
                }
              >
                {isSoldOut
                  ? "Sold Out"
                  : `${product.stock} Units Available`}
              </span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-[0.01em] leading-[0.92]">
              {product.name}
            </h1>

            {product.subtitle && (
              <p className="text-xs uppercase tracking-[0.18em] theme-ink-muted">
                {product.subtitle}
              </p>
            )}

            <p className="text-2xl font-semibold theme-ink pt-2">
              {formatPhp(product.pricePhp)}
            </p>
          </div>

          <p className="text-sm theme-ink-soft leading-relaxed">
            {product.description}
          </p>

          {/* Color Selection */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs uppercase tracking-[0.2em]">
              <span className="theme-ink-muted">Color</span>
              <span className="theme-ink font-medium">{selectedColor}</span>
            </div>
            <div className="flex flex-wrap gap-3">
              {product.colors.map((color) => {
                const active = selectedColor === color.name;
                return (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() => setSelectedColor(color.name)}
                    className={`px-3.5 py-2 border flex items-center gap-2.5 text-xs cursor-pointer transition-colors ${
                      active
                        ? "border-[#C5A15A] theme-gold-soft theme-ink"
                        : "theme-border-strong theme-surface theme-ink-muted hover:border-[#C5A15A]/50"
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 border border-[#555]"
                      style={{ backgroundColor: color.hex }}
                    />
                    <span>{color.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Size Selection */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs uppercase tracking-[0.2em]">
              <span className="theme-ink-muted">Select Size</span>
              <button
                type="button"
                onClick={() => setActiveTab("size")}
                className="theme-gold hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Ruler size={12} /> Size Guide
              </button>
            </div>
            <div className="grid grid-cols-5 gap-2.5">
              {product.sizes.map((size) => {
                const active = selectedSize === size;
                const spanFull = size.length > 5;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`${
                      spanFull ? "col-span-5" : ""
                    } py-3 border text-xs font-semibold uppercase tracking-[0.16em] cursor-pointer transition-colors ${
                      active
                        ? "bg-[#C5A15A] text-[#080808] border-[#C5A15A]"
                        : "theme-surface theme-ink theme-border-strong hover:border-[#C5A15A]/60"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-4">
              <div className="flex items-center border theme-border-strong theme-surface h-13">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-4 h-full theme-ink-muted hover:opacity-75 cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus size={14} />
                </button>
                <span className="px-4 text-sm font-semibold">{quantity}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))
                  }
                  className="px-4 h-full theme-ink-muted hover:opacity-75 cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus size={14} />
                </button>
              </div>

              <button
                type="button"
                disabled={isSoldOut}
                onClick={() => handleAddToCart(false)}
                className="flex-1 h-13 bg-[#C5A15A] text-[#080808] text-xs font-bold uppercase tracking-[0.24em] hover:bg-[#D4B475] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isSoldOut ? "Sold Out" : "Add to Cart"}
              </button>
            </div>

            <button
              type="button"
              disabled={isSoldOut}
              onClick={() => handleAddToCart(true)}
              className="w-full h-13 border theme-border-strong theme-surface theme-ink text-xs font-bold uppercase tracking-[0.24em] hover:border-[#C5A15A] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Buy Now — Express Checkout
            </button>
          </div>

          {/* Guarantees */}
          <div className="grid grid-cols-2 gap-3 pt-2 text-xs theme-ink-muted">
            <div className="border theme-border theme-surface p-3.5 flex items-start gap-2.5">
              <Truck size={16} className="theme-gold shrink-0 mt-0.5" />
              <span>
                Flat {formatPhp(shippingFeePhp)} PH shipping. Free over{" "}
                {formatPhp(freeThresholdPhp)}.
              </span>
            </div>
            <div className="border theme-border theme-surface p-3.5 flex items-start gap-2.5">
              <ShieldCheck size={16} className="theme-gold shrink-0 mt-0.5" />
              <span>
                Verified manual QR payments via GCash, Maya &amp; Bank Transfer.
              </span>
            </div>
          </div>

          {/* Info Tabs */}
          <div className="border theme-border theme-surface">
            <div className="grid grid-cols-3 border-b theme-border">
              {(
                [
                  { id: "details", label: "Details" },
                  { id: "size", label: "Size Guide" },
                  { id: "shipping", label: "Shipping" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`py-3.5 text-[11px] uppercase tracking-[0.18em] cursor-pointer transition-colors ${
                    activeTab === t.id
                      ? "theme-surface-2 theme-gold font-semibold border-b border-[#C5A15A]"
                      : "theme-ink-muted hover:opacity-75"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="p-5 text-sm theme-ink-soft">
              {activeTab === "details" && (
                <ul className="space-y-2.5">
                  {product.details.map((d) => (
                    <li key={d} className="flex items-start gap-2.5">
                      <Check size={14} className="theme-gold shrink-0 mt-1" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              )}

              {activeTab === "size" &&
                (product.category === "caps" ? (
                  <div className="space-y-2 text-xs leading-relaxed">
                    <p className="theme-ink font-semibold uppercase tracking-wider">
                      Headwear Fit Specification
                    </p>
                    <p>
                      Crown Circumference: 55cm – 61cm (Adjustable rear strap
                      with antique hardware clasp).
                    </p>
                    <p>Visor Length: 7cm pre-curved brim.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="border-b theme-border theme-gold uppercase tracking-wider">
                          <th className="py-2">Size</th>
                          <th className="py-2">Chest (in)</th>
                          <th className="py-2">Length (in)</th>
                          <th className="py-2">Shoulder (in)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y theme-border">
                        {[
                          ["S", "21.5", "27.5", "20.0"],
                          ["M", "22.5", "28.5", "21.0"],
                          ["L", "23.5", "29.5", "22.0"],
                          ["XL", "24.5", "30.5", "23.0"],
                          ["XXL", "25.5", "31.5", "24.0"],
                        ].map((row) => (
                          <tr key={row[0]}>
                            <td className="py-2 font-semibold theme-ink">
                              {row[0]}
                            </td>
                            <td className="py-2">{row[1]}</td>
                            <td className="py-2">{row[2]}</td>
                            <td className="py-2">{row[3]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}

              {activeTab === "shipping" && (
                <div className="space-y-2.5 text-xs leading-relaxed">
                  <p>
                    <strong className="theme-ink">Metro Manila:</strong> 1–3
                    business days after payment verification.
                  </p>
                  <p>
                    <strong className="theme-ink">Provincial PH:</strong> 3–7
                    business days via tracked courier.
                  </p>
                  <p>
                    Orders paid via QR transfer enter queue once your payment
                    receipt is verified by our team.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews & Optional Star Ratings */}
      <ProductReviewsSection
        productSlug={product.slug}
        initialReviews={initialReviews}
        initialStats={initialReviewStats}
      />

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="border-t theme-border pt-16 space-y-8">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.25em] theme-gold">
                Complete The Uniform
              </p>
              <h2 className="font-display text-4xl font-extrabold uppercase mt-1">
                Related Pieces
              </h2>
            </div>
            <Link
              href="/shop"
              className="text-xs uppercase tracking-[0.2em] theme-ink-muted hover:opacity-75"
            >
              View All
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((rp) => (
              <ProductCard key={rp.id} product={rp} />
            ))}
          </div>
        </section>
      )}

      {/* Lightbox Zoom Modal */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-6"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            className="absolute top-6 right-6 p-2 text-white hover:text-[#C5A15A] cursor-pointer"
            aria-label="Close zoom"
          >
            <X size={28} />
          </button>
          <img
            src={currentImage}
            alt={product.name}
            className="max-h-[90vh] max-w-full object-contain border border-[#262626]"
          />
        </div>
      )}
    </div>
  );
}
