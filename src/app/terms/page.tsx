export default function TermsPage() {
  return (
    <div className="min-h-screen theme-canvas pt-32 pb-24 px-5 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="border-b theme-border pb-6">
          <p className="text-[11px] uppercase tracking-[0.28em] theme-gold mb-2">
            Legal
          </p>
          <h1 className="font-display text-5xl font-extrabold uppercase">
            Terms &amp; Conditions
          </h1>
        </div>
        <div className="space-y-6 text-sm theme-ink-soft leading-relaxed">
          <p>
            All prices are listed in Philippine Pesos (PHP). Placing an order
            reserves inventory pending manual payment verification. Orders
            without verified payment within 24 hours may be released back to
            stock.
          </p>
          <p>
            Please ensure you transfer the exact order total when scanning our
            official QR codes and include your exact Order Reference Number when
            submitting your payment receipt.
          </p>
        </div>
      </div>
    </div>
  );
}
