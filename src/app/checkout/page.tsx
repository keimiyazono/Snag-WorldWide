"use client";

import { ArrowRight, Lock, QrCode, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCart } from "@/components/CartProvider";
import { formatPhp } from "@/lib/format";
import type { PaymentMethodCode, PaymentMethodConfig } from "@/lib/types";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotalPhp, clearCart, hydrated } = useCart();

  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodConfig[]>(
    []
  );
  const [shippingFee, setShippingFee] = useState(180);
  const [freeThreshold, setFreeThreshold] = useState(5000);
  const [loadingConfig, setLoadingConfig] = useState(true);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingProvince, setShippingProvince] = useState("");
  const [shippingPostal, setShippingPostal] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [selectedMethod, setSelectedMethod] =
    useState<PaymentMethodCode>("gcash");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idempotencyKeyRef = useRef("");

  useEffect(() => {
    fetch("/api/storefront")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.paymentMethods)) {
          setPaymentMethods(data.paymentMethods);
          if (data.paymentMethods.length > 0) {
            setSelectedMethod(data.paymentMethods[0].code);
          }
        }
        if (data?.settings) {
          setShippingFee(Number(data.settings.shippingFeePhp ?? 180));
          setFreeThreshold(
            Number(data.settings.freeShippingThresholdPhp ?? 5000)
          );
        }
      })
      .catch(() => {})
      .finally(() => setLoadingConfig(false));
  }, []);

  const computedShipping = useMemo(() => {
    if (items.length === 0) return 0;
    return subtotalPhp >= freeThreshold ? 0 : shippingFee;
  }, [items.length, subtotalPhp, freeThreshold, shippingFee]);

  const totalPhp = subtotalPhp + computedShipping;

  const activeMethodConfig = paymentMethods.find(
    (m) => m.code === selectedMethod
  );

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || items.length === 0) return;
    setError(null);
    setSubmitting(true);

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`;
    }

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: idempotencyKeyRef.current,
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress,
          shippingCity,
          shippingProvince,
          shippingPostal,
          deliveryNotes,
          paymentMethod: selectedMethod,
          items: items.map((item) => ({
            productId: item.productId,
            selectedSize: item.size,
            selectedColor: item.color,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to place order. Please review inputs.");
        setSubmitting(false);
        return;
      }

      clearCart();
      const ref = encodeURIComponent(data.order.orderRef);
      const token = encodeURIComponent(data.accessToken);
      if (data.order.paymentMethod === "cod") {
        router.push(`/orders/${ref}?token=${token}`);
      } else {
        router.push(`/checkout/pay/${ref}?token=${token}`);
      }
    } catch {
      setError("Network error while creating your order. Please retry.");
      setSubmitting(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="min-h-screen theme-canvas pt-36 text-center text-xs uppercase tracking-[0.28em] theme-gold">
        Preparing secure checkout...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen theme-canvas pt-36 pb-24 px-6 text-center space-y-5">
        <h1 className="font-display text-5xl uppercase">Your Bag Is Empty</h1>
        <p className="text-sm theme-ink-muted">
          Add items from the catalog before proceeding to checkout.
        </p>
        <Link
          href="/shop"
          className="inline-block px-8 py-4 bg-[#C5A15A] text-[#080808] text-xs font-bold uppercase tracking-[0.22em]"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-canvas pt-32 pb-24 px-5 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[1320px]">
        <div className="border-b theme-border pb-8 mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] theme-gold mb-2">
              SNAG Worldwide &middot; Philippine Order &amp; QR Verification
            </p>
            <h1 className="font-display text-5xl sm:text-6xl font-extrabold uppercase tracking-[-0.01em]">
              Checkout
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] theme-ink-muted">
            <Lock size={14} className="theme-gold" />
            <span>Server-Validated Totals</span>
          </div>
        </div>

        <form
          onSubmit={handlePlaceOrder}
          className="grid grid-cols-1 lg:grid-cols-12 gap-10"
        >
          {/* Left Form */}
          <div className="lg:col-span-7 space-y-10">
            <section className="border theme-border theme-surface p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-2xl font-bold uppercase tracking-wider border-b theme-border pb-3">
                01. Customer Information
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-[11px] uppercase tracking-[0.18em] theme-ink-muted block">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Juan Dela Cruz"
                    className="w-full theme-input border px-4 py-3 text-sm focus:outline-none focus:border-[#C5A15A]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-[0.18em] theme-ink-muted block">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@email.com"
                    className="w-full theme-input border px-4 py-3 text-sm focus:outline-none focus:border-[#C5A15A]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-[0.18em] theme-ink-muted block">
                    Contact Number (PH Mobile) *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0917 000 0000"
                    className="w-full theme-input border px-4 py-3 text-sm focus:outline-none focus:border-[#C5A15A]"
                  />
                </div>
              </div>
            </section>

            <section className="border theme-border theme-surface p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-2xl font-bold uppercase tracking-wider border-b theme-border pb-3">
                02. Shipping Address
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-[11px] uppercase tracking-[0.18em] theme-ink-muted block">
                    House / Unit No., Street, Barangay *
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Unit 14B, Ayala Ave, Brgy. Bel-Air"
                    className="w-full theme-input border px-4 py-3 text-sm focus:outline-none focus:border-[#C5A15A]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-[0.18em] theme-ink-muted block">
                    City / Municipality *
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingCity}
                    onChange={(e) => setShippingCity(e.target.value)}
                    placeholder="Makati City"
                    className="w-full theme-input border px-4 py-3 text-sm focus:outline-none focus:border-[#C5A15A]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-[0.18em] theme-ink-muted block">
                    Province / Region *
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingProvince}
                    onChange={(e) => setShippingProvince(e.target.value)}
                    placeholder="Metro Manila"
                    className="w-full theme-input border px-4 py-3 text-sm focus:outline-none focus:border-[#C5A15A]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-[0.18em] theme-ink-muted block">
                    Postal Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingPostal}
                    onChange={(e) => setShippingPostal(e.target.value)}
                    placeholder="1209"
                    className="w-full theme-input border px-4 py-3 text-sm focus:outline-none focus:border-[#C5A15A]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-[0.18em] theme-ink-muted block">
                    Delivery Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    placeholder="Gate code, landmark, etc."
                    className="w-full theme-input border px-4 py-3 text-sm focus:outline-none focus:border-[#C5A15A]"
                  />
                </div>
              </div>
            </section>

            <section className="border theme-border theme-surface p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between border-b theme-border pb-3">
                <h2 className="font-display text-2xl font-bold uppercase tracking-wider">
                  03. Payment Method
                </h2>
                <span className="text-[10px] uppercase tracking-[0.2em] theme-gold">
                  Manual QR &amp; Verification
                </span>
              </div>

              {loadingConfig ? (
                <p className="text-xs theme-ink-muted">
                  Loading available payment channels...
                </p>
              ) : paymentMethods.length === 0 ? (
                <div className="border border-red-900/50 bg-red-950/20 p-4 text-xs text-red-400">
                  No payment methods are currently enabled by the store owner.
                </div>
              ) : (
                <div className="space-y-3">
                  {paymentMethods.map((method) => {
                    const active = selectedMethod === method.code;
                    return (
                      <label
                        key={method.code}
                        className={`block border p-4 cursor-pointer transition-colors ${
                          active
                            ? "border-[#C5A15A] theme-gold-soft"
                            : "theme-border theme-surface-2 hover:border-[#C5A15A]/50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <input
                              type="radio"
                              name="paymentMethod"
                              value={method.code}
                              checked={active}
                              onChange={() => setSelectedMethod(method.code)}
                              className="accent-[#C5A15A]"
                            />
                            <span className="font-display text-xl font-bold uppercase tracking-wide">
                              {method.label}
                            </span>
                          </div>
                          {method.requiresQr && (
                            <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] theme-gold border border-[#C5A15A]/45 px-2.5 py-1">
                              <QrCode size={12} /> QR Payment
                            </span>
                          )}
                        </div>
                        {active && method.instructions && (
                          <p className="text-xs theme-ink-muted mt-2.5 pl-6 leading-relaxed">
                            {method.instructions}
                          </p>
                        )}
                      </label>
                    );
                  })}
                </div>
              )}

              {activeMethodConfig?.requiresQr && (
                <div className="border theme-border theme-surface-2 p-4 text-xs theme-ink-soft leading-relaxed">
                  After confirming your order, you will see the official{" "}
                  <strong className="theme-ink">
                    {activeMethodConfig.label}
                  </strong>{" "}
                  QR code uploaded by our store and submit your payment receipt
                  for manual verification. Orders are not marked paid until
                  verified.
                </div>
              )}
            </section>
          </div>

          <aside className="lg:col-span-5 h-fit border theme-border theme-surface p-6 sm:p-8 space-y-6 lg:sticky lg:top-28">
            <h2 className="font-display text-3xl font-bold uppercase tracking-wide border-b theme-border pb-4">
              Order Summary
            </h2>

            <div className="space-y-4 max-h-[340px] overflow-y-auto pr-1">
              {items.map((item) => (
                <div
                  key={`${item.productId}-${item.size}-${item.color}`}
                  className="flex gap-3.5 items-center"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-16 h-20 object-cover bg-[#161616] border theme-border shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium theme-ink truncate">
                      {item.name}
                    </p>
                    <p className="text-xs theme-ink-muted">
                      {item.size} &middot; {item.color} &times; {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-semibold theme-ink">
                    {formatPhp(item.pricePhp * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t theme-border pt-4 space-y-2.5 text-sm">
              <div className="flex justify-between theme-ink-muted">
                <span>Subtotal</span>
                <span className="theme-ink">{formatPhp(subtotalPhp)}</span>
              </div>
              <div className="flex justify-between theme-ink-muted">
                <span>Shipping Fee</span>
                <span className="theme-ink">
                  {computedShipping === 0
                    ? "Complimentary"
                    : formatPhp(computedShipping)}
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t theme-border text-base font-semibold">
                <span className="font-display text-2xl uppercase">Total</span>
                <span className="theme-gold text-xl">
                  {formatPhp(totalPhp)}
                </span>
              </div>
            </div>

            {error && (
              <div className="border border-red-800/70 bg-red-950/25 p-3.5 text-xs text-red-400 flex items-start gap-2.5">
                <ShieldAlert size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || paymentMethods.length === 0}
              className="w-full py-4 bg-[#C5A15A] text-[#080808] text-xs font-bold uppercase tracking-[0.24em] hover:bg-[#D4B475] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {submitting
                ? "Creating Order..."
                : activeMethodConfig?.requiresQr
                  ? "Confirm Order & Proceed to QR Payment"
                  : "Confirm Order"}
              <ArrowRight size={15} />
            </button>
          </aside>
        </form>
      </div>
    </div>
  );
}
