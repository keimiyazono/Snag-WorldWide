import { connection } from "next/server";
import { Suspense } from "react";
import { ShopCatalogClient } from "@/components/ShopCatalogClient";
import { listProducts } from "@/lib/db";

async function ShopContent() {
  await connection();
  const products = listProducts();
  return <ShopCatalogClient products={products} />;
}

export default function ShopPage() {
  return (
    <div className="min-h-screen theme-canvas pt-32 pb-24 px-5 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-10 space-y-3">
          <p className="text-[11px] uppercase tracking-[0.3em] theme-gold">
            SNAG Worldwide Archive
          </p>
          <h1 className="font-display text-5xl sm:text-7xl font-extrabold uppercase tracking-[-0.01em] leading-[0.88]">
            Shop Collection
          </h1>
          <p className="text-sm theme-ink-muted max-w-xl">
            Heavyweight graphic T-shirts, oversized silhouettes, and structured
            caps. Starter slots are structured for immediate replacement with
            your studio photography inside the Owner Admin Portal.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="py-20 text-xs uppercase tracking-[0.24em] theme-ink-muted">
              Loading collection...
            </div>
          }
        >
          <ShopContent />
        </Suspense>
      </div>
    </div>
  );
}
