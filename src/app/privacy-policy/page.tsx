export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen theme-canvas pt-32 pb-24 px-5 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="border-b theme-border pb-6">
          <p className="text-[11px] uppercase tracking-[0.28em] theme-gold mb-2">
            Legal
          </p>
          <h1 className="font-display text-5xl font-extrabold uppercase">
            Privacy Policy
          </h1>
        </div>
        <div className="space-y-6 text-sm theme-ink-soft leading-relaxed">
          <p>
            SNAG WORLDWIDE collects only the personal information required to
            fulfill your order, verify manual QR payments, and deliver tracking
            updates (full name, email address, Philippine contact number,
            shipping address, and submitted payment receipt details).
          </p>
          <p>
            Order lookup requires both your unique Order Reference Number and
            matching checkout email. Payment receipts uploaded directly or via
            our official Google Form are accessible strictly to authorized store
            administrators for payment verification.
          </p>
        </div>
      </div>
    </div>
  );
}
