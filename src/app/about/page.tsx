import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getStoreSettings } from "@/lib/db";

async function AboutContent() {
  await connection();
  const settings = getStoreSettings();

  return (
    <div className="theme-canvas pt-32 pb-24">
      <section className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 pb-16 border-b theme-border">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
          <div className="lg:col-span-8 space-y-5">
            <p className="text-[11px] uppercase tracking-[0.32em] theme-gold">
              SNAG Worldwide Manifesto &middot; Issue 01
            </p>
            <h1 className="font-display text-6xl sm:text-7xl lg:text-[6.5rem] font-extrabold uppercase tracking-[-0.02em] leading-[0.86]">
              MORE THAN WHAT YOU WEAR.
            </h1>
          </div>
          <div className="lg:col-span-4 space-y-3">
            <p className="font-serif-editorial italic text-xl theme-ink-soft">
              &ldquo;Built in the shadows between fine art framing and street
              permanence.&rdquo;
            </p>
            <p className="font-script-brand text-3xl theme-gold">
              Snag Worldwide
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 border theme-border bg-[#0D0D0D] overflow-hidden">
          <div className="aspect-[4/5]">
            <img
              src={settings.aboutImageUrl}
              alt="SNAG Worldwide Atelier Editorial"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-6 space-y-8">
          <div className="space-y-4">
            <span className="text-[11px] uppercase tracking-[0.26em] theme-gold">
              01 / Identity &amp; Philosophy
            </span>
            <h2 className="font-display text-4xl sm:text-5xl font-bold uppercase leading-[0.95]">
              Engineered for Individuality Without Permission.
            </h2>
            <p className="text-base theme-ink-soft leading-relaxed">
              SNAG WORLDWIDE was founded on a simple rejection of disposable
              hype. Rather than chasing seasonal noise, we treat every graphic
              tee and structured cap like a framed artifact — pairing deep
              obsidian canvases with antique gold accents, classical contrast,
              and modern boxy silhouettes.
            </p>
            <p className="text-base theme-ink-muted leading-relaxed">
              From oversized 300gsm jerseys to embroidered 6-panel headwear,
              each capsule is produced in disciplined quantities so what you
              wear retains permanence long after the drop closes.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 border-t theme-border pt-8">
            <div className="space-y-1.5">
              <p className="font-display text-3xl font-bold theme-gold">
                300GSM
              </p>
              <p className="text-xs uppercase tracking-[0.16em] theme-ink-muted">
                Heavyweight Cotton Standard
              </p>
            </div>
            <div className="space-y-1.5">
              <p className="font-display text-3xl font-bold theme-gold">
                SMALL BATCH
              </p>
              <p className="text-xs uppercase tracking-[0.16em] theme-ink-muted">
                Numbered Drop Discipline
              </p>
            </div>
            <div className="space-y-1.5">
              <p className="font-display text-3xl font-bold theme-gold">
                MANILA
              </p>
              <p className="text-xs uppercase tracking-[0.16em] theme-ink-muted">
                Independent Creative House
              </p>
            </div>
          </div>

          <div className="pt-2">
            <Link
              href="/shop"
              className="inline-flex items-center gap-3 px-8 py-4 bg-[#C5A15A] text-[#080808] text-xs font-bold uppercase tracking-[0.22em] hover:bg-[#D4B475] transition-colors"
            >
              Explore The Collection <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t theme-border theme-surface-2 py-20 px-5 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-[1440px] grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              num: "I.",
              title: "Dark & Light Duality",
              copy: "Deep black garments and gallery off-white canvases anchored by restrained antique gold detailing and signature Snag Worldwide script.",
            },
            {
              num: "II.",
              title: "Architectural Cuts",
              copy: "Drop-shoulder proportions, structured crowns, and high-density collars built to drape cleanly on every frame.",
            },
            {
              num: "III.",
              title: "Direct Community",
              copy: "No inflated middlemen. Direct drops, transparent Philippine payment channels, and verified dispatch from our studio.",
            },
          ].map((pillar) => (
            <div
              key={pillar.num}
              className="border theme-border theme-surface p-8 space-y-4"
            >
              <span className="font-serif-editorial italic text-3xl theme-gold">
                {pillar.num}
              </span>
              <h3 className="font-display text-3xl font-bold uppercase">
                {pillar.title}
              </h3>
              <p className="text-sm theme-ink-muted leading-relaxed">
                {pillar.copy}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function AboutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen theme-canvas pt-36 text-center text-xs uppercase tracking-[0.28em] theme-gold">
          Loading Editorial...
        </div>
      }
    >
      <AboutContent />
    </Suspense>
  );
}
