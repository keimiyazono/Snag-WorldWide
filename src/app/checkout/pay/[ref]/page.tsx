"use client";

import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  QrCode,
  RefreshCw,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  buildPrefilledGoogleFormUrl,
  formatPhp,
  getGoogleFormEmbedUrl,
  paymentMethodLabel,
} from "@/lib/format";
import type {
  GoogleFormPrefillEntries,
  OrderRecord,
  PaymentMethodConfig,
} from "@/lib/types";

interface OrderPayResponse {
  order: OrderRecord;
  paymentConfig: PaymentMethodConfig | null;
  googleForm: {
    url: string;
    prefillEntries: GoogleFormPrefillEntries;
    requiresSignin: boolean;
  };
}

function QrPaymentContent() {
  const params = useParams<{ ref: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const ref = params.ref;
  const token = searchParams.get("token") || "";

  const [data, setData] = useState<OrderPayResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const [transactionRef, setTransactionRef] = useState("");
  const [paymentDate, setPaymentDate] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        setPaymentDate((prev) => prev || new Date().toISOString().slice(0, 10));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const fetchOrder = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(ref)}?token=${encodeURIComponent(token)}`
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to load order.");
        return;
      }
      setData(json);
      setAmountPaid((prev) => prev || String(json.order.totalPhp));

      if (
        json.order.paymentStatus === "Payment Verification" ||
        json.order.paymentStatus === "Payment Confirmed"
      ) {
        router.replace(
          `/orders/${encodeURIComponent(json.order.orderRef)}?token=${encodeURIComponent(token)}`
        );
      }
    } catch {
      setError("Network error loading order.");
    } finally {
      setLoading(false);
    }
  }, [ref, token, router]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchOrder();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchOrder]);

  useEffect(() => {
    if (!data?.order) return;
    if (
      data.order.paymentStatus === "Payment Verification" ||
      data.order.paymentStatus === "Payment Confirmed"
    ) {
      return;
    }
    const timer = setInterval(fetchOrder, 6000);
    return () => clearInterval(timer);
  }, [data?.order, fetchOrder]);

  const prefilledGoogleFormUrl = useMemo(() => {
    if (!data?.googleForm.url || !data?.order) return "";
    return buildPrefilledGoogleFormUrl(
      data.googleForm.url,
      data.googleForm.prefillEntries,
      {
        orderRef: data.order.orderRef,
        fullName: data.order.customerName,
        email: data.order.customerEmail,
        paymentMethod: paymentMethodLabel(data.order.paymentMethod),
        amountPaid: data.order.totalPhp,
      }
    );
  }, [data]);

  const embedUrl = useMemo(
    () => getGoogleFormEmbedUrl(prefilledGoogleFormUrl),
    [prefilledGoogleFormUrl]
  );

  async function handleCopyOrderRef() {
    if (!data?.order) return;
    await navigator.clipboard.writeText(data.order.orderRef);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2000);
  }

  async function handleOpenGoogleForm() {
    if (!data?.order || !prefilledGoogleFormUrl) return;
    await fetch(
      `/api/orders/${encodeURIComponent(data.order.orderRef)}/receipt?token=${encodeURIComponent(token)}`,
      { method: "PATCH" }
    ).catch(() => {});
    window.open(prefilledGoogleFormUrl, "_blank", "noopener,noreferrer");
  }

  async function handleDownloadQr() {
    if (!data?.paymentConfig?.qrImageUrl) return;
    try {
      const response = await fetch(data.paymentConfig.qrImageUrl);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${data.order.paymentMethod}-qr-${data.order.orderRef}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      window.open(data.paymentConfig.qrImageUrl, "_blank");
    }
  }

  async function handleDirectReceiptSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!data?.order || uploadingReceipt) return;
    setUploadError(null);

    if (!receiptFile) {
      setUploadError("Please attach your payment receipt screenshot or PDF.");
      return;
    }

    setUploadingReceipt(true);
    try {
      const formData = new FormData();
      formData.append("transactionRef", transactionRef);
      formData.append("paymentDate", paymentDate);
      formData.append("amountPaid", amountPaid);
      formData.append("receiptFile", receiptFile);

      const res = await fetch(
        `/api/orders/${encodeURIComponent(data.order.orderRef)}/receipt?token=${encodeURIComponent(token)}`,
        {
          method: "POST",
          body: formData,
        }
      );

      const json = await res.json();
      if (!res.ok) {
        setUploadError(json.error || "Receipt submission failed.");
        setUploadingReceipt(false);
        return;
      }

      router.push(
        `/orders/${encodeURIComponent(data.order.orderRef)}?token=${encodeURIComponent(token)}`
      );
    } catch {
      setUploadError("Network error uploading receipt. Please retry.");
      setUploadingReceipt(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen theme-canvas pt-36 text-center text-xs uppercase tracking-[0.28em] theme-gold">
        Loading Payment Portal...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen theme-canvas pt-36 px-6 text-center space-y-4">
        <h1 className="font-display text-4xl uppercase">Order Unavailable</h1>
        <p className="text-sm theme-ink-muted">{error || "Order not found."}</p>
        <Link
          href="/track"
          className="inline-block px-6 py-3 border border-[#C5A15A] theme-gold text-xs uppercase tracking-[0.2em]"
        >
          Look Up Your Order
        </Link>
      </div>
    );
  }

  const { order, paymentConfig, googleForm } = data;
  const hasRealQr = Boolean(paymentConfig?.qrImageUrl);

  return (
    <div className="min-h-screen theme-canvas pt-32 pb-24 px-5 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[1280px] space-y-12">
        <div className="border-b theme-border pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.28em] theme-gold">
              Step 2 of 2 &middot; Complete Payment &amp; Submit Receipt
            </p>
            <h1 className="font-display text-4xl sm:text-6xl font-extrabold uppercase tracking-[-0.01em]">
              QR Code Payment
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="border theme-border theme-surface px-4 py-2.5">
              <span className="text-[10px] uppercase tracking-[0.2em] theme-ink-muted block">
                Order Reference
              </span>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="font-mono text-sm font-bold theme-ink">
                  {order.orderRef}
                </span>
                <button
                  type="button"
                  onClick={handleCopyOrderRef}
                  className="theme-gold hover:opacity-75 cursor-pointer"
                  aria-label="Copy Order Reference"
                >
                  {copiedRef ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
            </div>

            <div className="border border-[#C5A15A]/45 theme-gold-soft px-4 py-2.5">
              <span className="text-[10px] uppercase tracking-[0.2em] theme-gold block">
                Payment Status
              </span>
              <span className="text-sm font-semibold theme-ink">
                {order.paymentStatus}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left: Actual Uploaded QR Code Display */}
          <section className="lg:col-span-5 border theme-border theme-surface p-6 sm:p-8 space-y-6 h-fit">
            <div className="flex items-center justify-between border-b theme-border pb-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] theme-gold">
                  Selected Method
                </p>
                <h2 className="font-display text-3xl font-bold uppercase mt-0.5">
                  {paymentMethodLabel(order.paymentMethod)}
                </h2>
              </div>
              <QrCode size={24} className="theme-gold" />
            </div>

            <div className="border border-[#C5A15A]/35 theme-gold-soft p-4 text-xs theme-ink leading-relaxed">
              Scan the QR code using your preferred payment app. Make sure to
              pay the exact amount shown below.
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="border theme-border theme-surface-2 p-3.5">
                <span className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted block">
                  Exact Order Total
                </span>
                <span className="text-xl font-bold theme-gold mt-1 block">
                  {formatPhp(order.totalPhp)}
                </span>
              </div>
              <div className="border theme-border theme-surface-2 p-3.5">
                <span className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted block">
                  Account Name
                </span>
                <span className="text-xs font-semibold theme-ink mt-1 block break-words">
                  {paymentConfig?.accountName || "SNAG WORLDWIDE"}
                </span>
                {paymentConfig?.accountNumber && (
                  <span className="text-[11px] font-mono theme-ink-muted mt-0.5 block">
                    {paymentConfig.accountNumber}
                  </span>
                )}
              </div>
            </div>

            {hasRealQr ? (
              <div className="space-y-4">
                <div className="bg-white p-5 border border-[#C5A15A]/50 flex items-center justify-center">
                  <img
                    src={paymentConfig!.qrImageUrl}
                    alt={`${paymentMethodLabel(order.paymentMethod)} Official Payment QR Code`}
                    className="w-full max-w-[300px] aspect-square object-contain"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleDownloadQr}
                  className="w-full py-3.5 border border-[#C5A15A] theme-gold text-xs font-bold uppercase tracking-[0.2em] hover:bg-[#C5A15A] hover:text-[#080808] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download size={15} />
                  Download / Save QR Code Image
                </button>
              </div>
            ) : (
              <div className="border border-amber-600/50 theme-gold-soft p-6 text-center space-y-3">
                <AlertTriangle size={28} className="mx-auto theme-gold" />
                <p className="font-display text-xl uppercase theme-ink">
                  QR Code Image Not Yet Uploaded
                </p>
                <p className="text-xs theme-ink-muted leading-relaxed">
                  For security, we never generate synthetic QR codes. The store
                  owner must upload the actual{" "}
                  <strong className="theme-ink">
                    {paymentMethodLabel(order.paymentMethod)}
                  </strong>{" "}
                  QR code image in the Admin Dashboard before customers can scan
                  and pay.
                </p>
              </div>
            )}

            {paymentConfig?.instructions && (
              <div className="text-xs theme-ink-muted leading-relaxed border-t theme-border pt-4">
                <strong className="theme-ink uppercase tracking-wider block mb-1">
                  Instructions
                </strong>
                {paymentConfig.instructions}
              </div>
            )}
          </section>

          {/* Right: Google Form + Direct Upload */}
          <section className="lg:col-span-7 space-y-8">
            <div className="border theme-border theme-surface p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b theme-border pb-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] theme-gold">
                    Official Receipt Portal
                  </p>
                  <h2 className="font-display text-3xl font-bold uppercase mt-0.5">
                    Submit Payment Receipt
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={fetchOrder}
                  className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] theme-ink-muted hover:text-[#C5A15A] cursor-pointer"
                >
                  <RefreshCw size={13} /> Refresh Status
                </button>
              </div>

              <div className="border theme-border theme-surface-2 p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="theme-ink-muted block text-[10px] uppercase tracking-wider">
                    Order Ref
                  </span>
                  <span className="font-mono theme-ink font-semibold">
                    {order.orderRef}
                  </span>
                </div>
                <div>
                  <span className="theme-ink-muted block text-[10px] uppercase tracking-wider">
                    Customer Name
                  </span>
                  <span className="theme-ink">{order.customerName}</span>
                </div>
                <div>
                  <span className="theme-ink-muted block text-[10px] uppercase tracking-wider">
                    Email
                  </span>
                  <span className="theme-ink truncate block">
                    {order.customerEmail}
                  </span>
                </div>
                <div>
                  <span className="theme-ink-muted block text-[10px] uppercase tracking-wider">
                    Method
                  </span>
                  <span className="theme-ink">
                    {paymentMethodLabel(order.paymentMethod)}
                  </span>
                </div>
                <div>
                  <span className="theme-ink-muted block text-[10px] uppercase tracking-wider">
                    Amount Due
                  </span>
                  <span className="theme-gold font-semibold">
                    {formatPhp(order.totalPhp)}
                  </span>
                </div>
              </div>

              {googleForm.url ? (
                <div className="space-y-5">
                  {googleForm.requiresSignin && (
                    <div className="border border-[#C5A15A]/40 theme-gold-soft p-4 text-xs theme-ink-soft leading-relaxed">
                      <strong className="theme-gold uppercase tracking-wider block mb-1">
                        Google Account Notice
                      </strong>
                      Uploading a payment receipt screenshot inside Google Forms
                      requires signing in to a Google account. Ensure your Order
                      Reference Number (
                      <span className="font-mono theme-ink">
                        {order.orderRef}
                      </span>
                      ) matches so our team can verify your payment.
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleOpenGoogleForm}
                    className="w-full py-4 bg-[#C5A15A] text-[#080808] text-xs font-bold uppercase tracking-[0.22em] hover:bg-[#D4B475] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    SUBMIT PAYMENT RECEIPT (GOOGLE FORM)
                    <ExternalLink size={15} />
                  </button>

                  {embedUrl && (
                    <div className="border theme-border theme-surface-2">
                      <div className="px-4 py-2.5 border-b theme-border flex items-center justify-between text-[11px] uppercase tracking-[0.18em] theme-ink-muted">
                        <span>Embedded Google Form (Prefilled)</span>
                        <a
                          href={prefilledGoogleFormUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="theme-gold hover:underline"
                        >
                          Open in New Tab
                        </a>
                      </div>
                      <iframe
                        src={embedUrl}
                        title="Google Form Payment Receipt Submission"
                        className="w-full h-[580px] bg-white"
                      >
                        Loading Google Form…
                      </iframe>
                    </div>
                  )}

                  <p className="text-xs theme-ink-muted leading-relaxed">
                    Once you submit the Google Form, this page automatically
                    listens for verified webhook confirmation from our Google
                    Sheet. Your order remains under{" "}
                    <strong className="theme-ink">Awaiting Receipt</strong>{" "}
                    until submission is actually confirmed.
                  </p>
                </div>
              ) : (
                <div className="border theme-border theme-surface-2 p-4 text-xs theme-ink-muted leading-relaxed">
                  Google Form URL has not been configured yet in Admin Settings.
                  You can use the verified receipt upload form below to submit
                  your transaction details and screenshot directly to our store
                  database.
                </div>
              )}
            </div>

            <div className="border theme-border theme-surface p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between border-b theme-border pb-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] theme-gold">
                    {googleForm.url
                      ? "Alternative Direct Upload (No Google Sign-In Needed)"
                      : "Direct Store Receipt Submission"}
                  </p>
                  <h3 className="font-display text-2xl font-bold uppercase mt-0.5">
                    Upload Payment Receipt Directly
                  </h3>
                </div>
                <FileCheck2 size={20} className="theme-gold" />
              </div>

              <form onSubmit={handleDirectReceiptSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] uppercase tracking-[0.16em] theme-ink-muted block">
                      Transaction Reference No. *
                    </label>
                    <input
                      type="text"
                      required
                      value={transactionRef}
                      onChange={(e) => setTransactionRef(e.target.value)}
                      placeholder="e.g. 901284756123"
                      className="w-full theme-input border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C5A15A]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] uppercase tracking-[0.16em] theme-ink-muted block">
                      Payment Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="w-full theme-input border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C5A15A]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] uppercase tracking-[0.16em] theme-ink-muted block">
                      Amount Paid (PHP) *
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={amountPaid}
                      onChange={(e) => setAmountPaid(e.target.value)}
                      className="w-full theme-input border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C5A15A]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-[0.16em] theme-ink-muted block">
                    Payment Receipt Screenshot (PNG, JPG, WEBP, PDF — max 5MB) *
                  </label>
                  <label className="flex items-center justify-between border border-dashed theme-border-strong theme-surface-2 px-4 py-4 cursor-pointer hover:border-[#C5A15A] transition-colors">
                    <span className="text-xs theme-ink-soft flex items-center gap-2">
                      <Upload size={15} className="theme-gold" />
                      {receiptFile
                        ? receiptFile.name
                        : "Choose receipt screenshot file..."}
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.18em] theme-gold">
                      Browse
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,application/pdf"
                      className="hidden"
                      onChange={(e) =>
                        setReceiptFile(e.target.files?.[0] || null)
                      }
                    />
                  </label>
                </div>

                {uploadError && (
                  <p className="text-xs text-red-500 border border-red-900/50 bg-red-950/20 p-3">
                    {uploadError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={uploadingReceipt}
                  className="w-full py-3.5 border border-[#C5A15A] theme-gold-soft theme-gold text-xs font-bold uppercase tracking-[0.22em] hover:bg-[#C5A15A] hover:text-[#080808] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {uploadingReceipt
                    ? "Uploading & Recording Receipt..."
                    : "Submit Receipt for Verification"}
                </button>
              </form>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function PayOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen theme-canvas pt-36 text-center text-xs uppercase tracking-[0.28em] theme-gold">
          Loading Payment Portal...
        </div>
      }
    >
      <QrPaymentContent />
    </Suspense>
  );
}
