import { ArrowDownRight, ArrowRight } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { NewsletterSection } from "@/components/NewsletterSection";
import { ProductCard } from "@/components/ProductCard";
import { getStoreSettings, listProducts } from "@/lib/db";
import { formatPhp } from "@/lib/format";

async function HomeContent() {
  await connection();
  const products = listProducts();
  const settings = getStoreSettings();

  const featuredTee =
    products.find((p) => p.category === "t-shirts") || products[0];
  const featuredCap =
    products.find((p) => p.category === "caps") || products[1];
  const limitedDrop =
    products.find((p) => p.collections.includes("limited-drops")) || products[0];
  const newArrival =
    products.find(
      (p) =>
        p.collections.includes("new-arrivals") &&
        p.id !== featuredTee?.id &&
        p.id !== featuredCap?.id
    ) || products[2];

  const bestSellers = products
    .filter((p) => p.collections.includes("best-sellers"))
    .slice(0, 4);

  return (
    <div className="theme-canvas">
      {/* A. HERO SECTION (Always dramatic high-contrast campaign backdrop) */}
      <section className="relative min-h-screen flex items-end pb-16 sm:pb-24 pt-28 overflow-hidden bg-[#080808] text-white border-b theme-border">
        <img
          src={settings.heroImageUrl}
          alt="SNAG Worldwide Campaign Editorial"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/55 to-[#080808]/40" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#080808]/95 via-[#080808]/55 to-transparent" />

        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="max-w-3xl space-y-6">
            <div className="animate-hero-up inline-flex items-center gap-3 border border-[#C5A15A]/45 bg-[#080808]/80 px-4 py-1.5">
              <span className="w-1.5 h-1.5 bg-[#C5A15A]" />
              <span className="text-[11px] uppercase tracking-[0.28em] text-[#C5A15A]">
                SNAG Worldwide &middot; Capsule 01
              </span>
            </div>

            <h1 className="animate-hero-up-delay-1 font-display text-[3.75rem] sm:text-[5.5rem] lg:text-[7.25rem] font-extrabold uppercase tracking-[-0.02em] leading-[0.86] text-white">
              NOT MADE
              <br />
              <span className="text-[#F5F3EE]">TO FIT IN.</span>
            </h1>

            <p className="animate-hero-up-delay-2 text-base sm:text-lg text-[#C9C4BA] max-w-xl leading-relaxed">
              Built for those who move differently. Defined by individuality.
              Worn without permission.
            </p>

            <div className="animate-hero-up-delay-3 flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/shop"
                className="px-8 py-4 bg-[#C5A15A] text-[#080808] text-xs font-bold uppercase tracking-[0.24em] hover:bg-[#D4B475] transition-colors inline-flex items-center gap-3"
              >
                Shop Now <ArrowRight size={15} />
              </Link>
              <a
                href="#featured-collection"
                className="px-8 py-4 border border-[#F5F3EE]/35 bg-[#080808]/60 text-white text-xs font-semibold uppercase tracking-[0.24em] hover:border-[#C5A15A] hover:text-[#C5A15A] transition-colors inline-flex items-center gap-3"
              >
                Explore Collection <ArrowDownRight size={15} />
              </a>
            </div>
          </div>
        </div>

        <div className="hidden lg:block absolute bottom-10 right-12 z-10 text-right">
          <p className="font-script-brand text-3xl text-[#C5A15A]/85">
            Snag Worldwide
          </p>
          <p className="text-[10px] uppercase tracking-[0.3em] text-[#9A968E] mt-1">
            Scroll to Enter Atelier
          </p>
        </div>
      </section>

      {/* B. FEATURED COLLECTION — ASYMMETRIC EDITORIAL LAYOUT */}
      <section
        id="featured-collection"
        className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 py-24 sm:py-32"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14 border-b theme-border pb-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] theme-gold mb-3">
              Curated Editorial Selection
            </p>
            <h2 className="font-display text-5xl sm:text-6xl font-extrabold uppercase tracking-[-0.01em] leading-[0.9]">
              Featured Collection
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-xs uppercase tracking-[0.22em] theme-ink hover:text-[#C5A15A] transition-colors inline-flex items-center gap-2"
          >
            View Full Archive <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {featuredTee && (
            <Link
              href={`/product/${featuredTee.slug}`}
              className="group lg:col-span-7 relative border theme-border bg-[#0F0F0F] text-white overflow-hidden min-h-[520px] sm:min-h-[660px] flex flex-col justify-end"
            >
              <img
                src={featuredTee.images.front}
                alt={featuredTee.name}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/35 to-transparent" />
              <div className="relative z-10 p-7 sm:p-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-2">
                  <span className="inline-block px-3 py-1 border border-[#C5A15A]/60 bg-[#080808]/85 text-[#C5A15A] text-[10px] uppercase tracking-[0.24em]">
                    Featured Graphic Tee
                  </span>
                  <h3 className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-[0.02em]">
                    {featuredTee.name}
                  </h3>
                  <p className="text-sm text-[#B8B2A6] max-w-md">
                    {featuredTee.subtitle ||
                      "Heavyweight 300gsm silhouette with studio-grade print space."}
                  </p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <p className="text-lg font-semibold text-[#C5A15A]">
                    {formatPhp(featuredTee.pricePhp)}
                  </p>
                  <span className="text-[11px] uppercase tracking-[0.2em] text-white inline-flex items-center gap-1.5 mt-1 group-hover:text-[#C5A15A] transition-colors">
                    Inspect Piece <ArrowRight size={13} />
                  </span>
                </div>
              </div>
            </Link>
          )}

          <div className="lg:col-span-5 flex flex-col gap-6">
            {featuredCap && (
              <Link
                href={`/product/${featuredCap.slug}`}
                className="group relative border theme-border bg-[#0F0F0F] text-white overflow-hidden min-h-[320px] flex-1 flex flex-col justify-end"
              >
                <img
                  src={featuredCap.images.front}
                  alt={featuredCap.name}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/30 to-transparent" />
                <div className="relative z-10 p-6 sm:p-8 flex items-end justify-between gap-4">
                  <div>
                    <span className="text-[10px] uppercase tracking-[0.24em] text-[#C5A15A]">
                      Featured Headwear
                    </span>
                    <h3 className="font-display text-3xl font-bold uppercase mt-1">
                      {featuredCap.name}
                    </h3>
                  </div>
                  <span className="text-sm font-semibold text-[#F5F3EE]">
                    {formatPhp(featuredCap.pricePhp)}
                  </span>
                </div>
              </Link>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {newArrival && (
                <Link
                  href="/shop?collection=new-arrivals"
                  className="group border theme-border theme-surface p-6 flex flex-col justify-between min-h-[210px] hover:border-[#C5A15A]/60 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-[0.24em] theme-gold">
                      01 / New Arrivals
                    </span>
                    <ArrowDownRight
                      size={16}
                      className="theme-ink-muted group-hover:text-[#C5A15A] transition-colors"
                    />
                  </div>
                  <div>
                    <h4 className="font-display text-2xl font-bold uppercase theme-ink">
                      Fresh Capsule
                    </h4>
                    <p className="text-xs theme-ink-muted mt-1">
                      Latest boxy cuts &amp; structured headwear releases.
                    </p>
                  </div>
                </Link>
              )}

              {limitedDrop && (
                <Link
                  href="/shop?collection=limited-drops"
                  className="group border border-[#C5A15A]/45 theme-gold-soft p-6 flex flex-col justify-between min-h-[210px] hover:border-[#C5A15A] transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-[0.24em] theme-gold">
                      02 / Limited Drops
                    </span>
                    <ArrowDownRight size={16} className="theme-gold" />
                  </div>
                  <div>
                    <h4 className="font-display text-2xl font-bold uppercase theme-ink">
                      Numbered Editions
                    </h4>
                    <p className="text-xs theme-ink-muted mt-1">
                      Small-batch runs. Never restocked once archived.
                    </p>
                  </div>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* C. BRAND STATEMENT SECTION */}
      <section className="relative border-y theme-border theme-surface py-28 sm:py-36 px-5 sm:px-8 lg:px-12 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 50%, rgba(197,161,90,0.14), transparent 50%), radial-gradient(circle at 80% 50%, rgba(197,161,90,0.1), transparent 50%)",
          }}
        />
        <div className="relative mx-auto max-w-6xl text-center space-y-8">
          <div className="inline-block border-y border-[#C5A15A]/45 py-2 px-6">
            <span className="text-[11px] uppercase tracking-[0.34em] theme-gold">
              Manifesto &middot; SNAG Worldwide
            </span>
          </div>
          <h2 className="font-display text-5xl sm:text-7xl lg:text-8xl font-extrabold uppercase tracking-[-0.02em] leading-[0.88] theme-ink">
            WE DON&apos;T FOLLOW THE CULTURE.{" "}
            <span className="theme-gold">WE CREATE OUR OWN.</span>
          </h2>
          <p className="font-serif-editorial italic text-xl sm:text-2xl theme-ink-soft max-w-2xl mx-auto">
            Intricate gold artistry, uncompromised heavyweight cotton, and quiet
            confidence stamped across every seam.
          </p>
          <p className="font-script-brand text-4xl theme-gold pt-2">
            Snag Worldwide
          </p>
        </div>
      </section>

      {/* D. BEST SELLERS */}
      <section className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 py-24 sm:py-32">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] theme-gold mb-2">
              Most Requested Pieces
            </p>
            <h2 className="font-display text-4xl sm:text-6xl font-extrabold uppercase tracking-[-0.01em]">
              Best Sellers
            </h2>
          </div>
          <Link
            href="/shop?collection=best-sellers"
            className="text-xs uppercase tracking-[0.22em] theme-ink hover:text-[#C5A15A] transition-colors inline-flex items-center gap-2"
          >
            Shop Best Sellers <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {bestSellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* E. CAMPAIGN EDITORIAL SECTION */}
      <section className="border-t theme-border theme-surface-2 py-24 sm:py-32">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-6">
              <p className="text-[11px] uppercase tracking-[0.28em] theme-gold">
                Autumn / Night Archive Campaign
              </p>
              <h2 className="font-display text-5xl sm:text-6xl font-extrabold uppercase tracking-[-0.01em] leading-[0.9]">
                CRAFTED FOR THE AFTER HOURS.
              </h2>
              <p className="text-sm sm:text-base theme-ink-muted leading-relaxed">
                Every SNAG Worldwide release bridges brutalist street presence
                with gallery detailing — high-contrast black bases, gilded focal
                framing, and tailored oversized proportions engineered to hold
                their shape season after season.
              </p>
              <div className="pt-2 flex flex-wrap gap-4">
                <Link
                  href="/about"
                  className="px-7 py-3.5 border border-[#C5A15A] theme-gold text-xs font-bold uppercase tracking-[0.22em] hover:bg-[#C5A15A] hover:text-[#080808] transition-colors"
                >
                  Read Our Story
                </Link>
                <Link
                  href="/shop"
                  className="px-7 py-3.5 theme-surface border theme-border-strong theme-ink text-xs font-semibold uppercase tracking-[0.22em] hover:border-[#C5A15A] transition-colors"
                >
                  Shop Collection
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="border theme-border theme-surface overflow-hidden">
                <div className="aspect-[4/5] overflow-hidden bg-[#0C0C0C]">
                  <img
                    src={settings.campaignImage1Url}
                    alt="Campaign Editorial Look 01"
                    className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-700"
                  />
                </div>
                <div className="p-4 border-t theme-border flex items-center justify-between text-[10px] uppercase tracking-[0.22em] theme-ink-muted">
                  <span>Look 01 / Boxy Silhouette</span>
                  <span className="theme-gold">Capsule 01</span>
                </div>
              </div>

              <div className="border theme-border theme-surface overflow-hidden sm:mt-10">
                <div className="aspect-[4/5] overflow-hidden bg-[#0C0C0C]">
                  <img
                    src={settings.campaignImage2Url}
                    alt="Campaign Editorial Look 02"
                    className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-700"
                  />
                </div>
                <div className="p-4 border-t theme-border flex items-center justify-between text-[10px] uppercase tracking-[0.22em] theme-ink-muted">
                  <span>Look 02 / Structured Crown</span>
                  <span className="theme-gold">Headwear</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* F. NEWSLETTER SECTION */}
      <NewsletterSection />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen theme-canvas flex items-center justify-center text-xs uppercase tracking-[0.3em] theme-gold">
          Loading SNAG Worldwide...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
