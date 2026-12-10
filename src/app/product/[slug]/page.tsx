import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import {
  getProductBySlug,
  getStoreSettings,
  listProductReviews,
  listProducts,
} from "@/lib/db";

async function ProductLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await connection();
  const product = getProductBySlug(slug);
  if (!product) {
    notFound();
  }
  const allProducts = listProducts();
  const related = allProducts
    .filter((p) => p.id !== product.id)
    .slice(0, 4);
  const settings = getStoreSettings();
  const reviewData = listProductReviews(product.id);

  return (
    <ProductDetailClient
      product={product}
      relatedProducts={related}
      shippingFeePhp={settings.shippingFeePhp}
      freeThresholdPhp={settings.freeShippingThresholdPhp}
      initialReviews={reviewData.reviews}
      initialReviewStats={reviewData.stats}
    />
  );
}

export default function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="min-h-screen theme-canvas pt-28 pb-24 px-5 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[1440px]">
        <Suspense
          fallback={
            <div className="py-24 text-xs uppercase tracking-[0.28em] theme-gold">
              Loading garment details...
            </div>
          }
        >
          <ProductLoader params={params} />
        </Suspense>
      </div>
    </div>
  );
}
