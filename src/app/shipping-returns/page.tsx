export default function ShippingReturnsPage() {
  return (
    <div className="min-h-screen theme-canvas pt-32 pb-24 px-5 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="border-b theme-border pb-6">
          <p className="text-[11px] uppercase tracking-[0.28em] theme-gold mb-2">
            Client Care
          </p>
          <h1 className="font-display text-5xl font-extrabold uppercase">
            Shipping &amp; Returns
          </h1>
        </div>
        <div className="space-y-6 text-sm theme-ink-soft leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-display text-2xl uppercase theme-ink">
              Order Processing &amp; Payment Verification
            </h2>
            <p>
              Orders paid via GCash, Maya, or Bank Transfer QR code enter our
              verification queue once your payment receipt is submitted.
              Dispatch begins within 24 hours after payment is manually
              confirmed by our team.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-display text-2xl uppercase theme-ink">
              Philippine Delivery Timelines
            </h2>
            <p>
              Metro Manila deliveries arrive within 1–3 business days after
              dispatch. Provincial Luzon, Visayas, and Mindanao shipments arrive
              within 3–7 business days.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-display text-2xl uppercase theme-ink">
              Exchanges &amp; Returns
            </h2>
            <p>
              Unworn, unwashed garments with original tags may be exchanged for
              a different size (subject to availability) or returned if
              defective within 7 days of delivery. Contact support with your
              Order Reference Number.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
