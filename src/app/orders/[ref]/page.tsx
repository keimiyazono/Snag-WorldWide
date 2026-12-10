"use client";

import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  ImagePlus,
  MessageSquarePlus,
  PackageCheck,
  Star,
  Trash2,
  Truck,
  Video,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import {
  formatDateTime,
  formatPhp,
  paymentMethodLabel,
} from "@/lib/format";
import type {
  FulfillmentStatus,
  OrderRecord,
  ProductReview,
} from "@/lib/types";

const PARCEL_STEPS: FulfillmentStatus[] = [
  "Order Placed",
  "Preparing Parcel",
  "Shipped",
  "Out for Delivery",
  "Delivered",
];

function OrderDetailContent() {
  const params = useParams<{ ref: string }>();
  const searchParams = useSearchParams();
  const ref = params.ref;
  const token = searchParams.get("token") || "";
  const email = searchParams.get("email") || "";

  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedTracking, setCopiedTracking] = useState(false);

  // Inline product review state
  const [reviewingSlug, setReviewingSlug] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState<number | null>(null);
  const [reviewComment, setReviewComment] = useState("");
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [existingVideo, setExistingVideo] = useState<string | null>(null);
  const [newVideo, setNewVideo] = useState<File | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSavedMsg, setReviewSavedMsg] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    const query = token
      ? `token=${encodeURIComponent(token)}`
      : `email=${encodeURIComponent(email)}`;
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(ref)}?${query}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to load order.");
        return;
      }
      setOrder(json.order);
      setReviews(json.reviews || []);
    } catch {
      setError("Network error loading order.");
    } finally {
      setLoading(false);
    }
  }, [ref, token, email]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadOrder();
    }, 0);
    return () => clearTimeout(t);
  }, [loadOrder]);

  function openReviewForm(productId: string, slug: string) {
    const existing = reviews.find((r) => r.productId === productId);
    setReviewingSlug(slug);
    setReviewRating(existing?.rating ?? null);
    setReviewComment(existing?.comment ?? "");
    setExistingImages(existing?.imageUrls ?? []);
    setNewImages([]);
    setExistingVideo(existing?.videoUrl ?? null);
    setNewVideo(null);
    setReviewError(null);
    setReviewSavedMsg(null);
  }

  async function handleSubmitItemReview(e: React.FormEvent, slug: string) {
    e.preventDefault();
    if (!order) return;
    setReviewError(null);
    setSubmittingReview(true);

    try {
      const fd = new FormData();
      fd.append("orderRef", order.orderRef);
      fd.append("email", email || order.customerEmail);
      if (token) fd.append("token", token);
      if (reviewRating !== null) {
        fd.append("rating", String(reviewRating));
      }
      fd.append("comment", reviewComment);
      fd.append("existingImageUrls", JSON.stringify(existingImages));
      if (existingVideo && !newVideo) {
        fd.append("existingVideoUrl", existingVideo);
      }
      for (const file of newImages) {
        fd.append("images", file);
      }
      if (newVideo) {
        fd.append("video", newVideo);
      }

      const res = await fetch(
        `/api/products/${encodeURIComponent(slug)}/reviews`,
        {
          method: "POST",
          body: fd,
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setReviewError(json.error || "Unable to submit review.");
        setSubmittingReview(false);
        return;
      }

      await loadOrder();
      setReviewingSlug(null);
      setReviewSavedMsg("Thank you! Your product feedback has been saved.");
    } catch {
      setReviewError("Network error saving your feedback.");
    } finally {
      setSubmittingReview(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen theme-canvas pt-36 text-center text-xs uppercase tracking-[0.28em] theme-gold">
        Loading Order Summary...
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen theme-canvas pt-36 px-6 text-center space-y-4">
        <h1 className="font-display text-4xl uppercase">Order Not Found</h1>
        <p className="text-sm theme-ink-muted">{error}</p>
        <Link
          href="/track"
          className="inline-block px-6 py-3 border border-[#C5A15A] theme-gold text-xs uppercase tracking-[0.2em]"
        >
          Search Order Tracker
        </Link>
      </div>
    );
  }

  const isVerificationSubmitted =
    order.paymentStatus === "Payment Verification";
  const isConfirmed = order.paymentStatus === "Payment Confirmed";
  const isRejected = order.paymentStatus === "Payment Rejected";
  const needsReceipt =
    order.paymentStatus === "Awaiting Payment" ||
    order.paymentStatus === "Awaiting Receipt";

  const statusBannerLabel = isVerificationSubmitted
    ? "AWAITING VERIFICATION"
    : order.paymentStatus.toUpperCase();

  const currentStepIdx = PARCEL_STEPS.indexOf(order.fulfillmentStatus);
  const canReviewItems =
    order.fulfillmentStatus === "Delivered" &&
    order.paymentStatus !== "Payment Rejected";

  const totalSelectedPhotos = existingImages.length + newImages.length;

  return (
    <div className="min-h-screen theme-canvas pt-32 pb-24 px-5 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Payment Status Banner */}
        <div
          className={`border p-7 sm:p-9 space-y-4 ${
            isConfirmed
              ? "border-emerald-700/60 bg-emerald-950/15"
              : isRejected
                ? "border-red-800/60 bg-red-950/15"
                : "border-[#C5A15A]/50 theme-gold-soft"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {isConfirmed ? (
                <CheckCircle2 size={24} className="text-emerald-500" />
              ) : isRejected ? (
                <XCircle size={24} className="text-red-500" />
              ) : (
                <Clock size={24} className="theme-gold" />
              )}
              <span className="text-xs uppercase tracking-[0.24em] theme-gold font-semibold">
                Payment Status: {statusBannerLabel}
              </span>
            </div>

            <span className="font-mono text-sm theme-ink border theme-border-strong theme-surface px-3 py-1">
              {order.orderRef}
            </span>
          </div>

          {isVerificationSubmitted && (
            <>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase">
                Receipt Submitted
              </h1>
              <p className="text-sm sm:text-base theme-ink-soft leading-relaxed">
                Thank you for your order! Your payment receipt has been
                submitted successfully. Our team will verify your payment before
                confirming your order.
              </p>
            </>
          )}

          {isConfirmed && (
            <>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase">
                Payment Confirmed
              </h1>
              <p className="text-sm theme-ink-soft">
                Your payment has been verified. Track your parcel updates below.
              </p>
            </>
          )}

          {isRejected && (
            <>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase">
                Payment Verification Rejected
              </h1>
              <p className="text-sm text-red-400">
                Our verification team could not confirm your payment submission.
                {order.adminNotes ? ` Note: ${order.adminNotes}` : ""}
              </p>
            </>
          )}

          {needsReceipt && (
            <>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase">
                Order Recorded — Payment Required
              </h1>
              <p className="text-sm theme-ink-soft">
                {order.paymentMethod === "cod"
                  ? "Your Cash on Delivery order is queued for confirmation."
                  : "We have not yet received a confirmed payment receipt for this order."}
              </p>
              {order.paymentMethod !== "cod" && token && (
                <Link
                  href={`/checkout/pay/${encodeURIComponent(order.orderRef)}?token=${encodeURIComponent(token)}`}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#C5A15A] text-[#080808] text-xs font-bold uppercase tracking-[0.2em]"
                >
                  Complete QR Payment &amp; Submit Receipt{" "}
                  <ArrowRight size={14} />
                </Link>
              )}
            </>
          )}
        </div>

        {/* PARCEL & SHIPPING UPDATE TRACKER */}
        <section className="border theme-border theme-surface p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b theme-border pb-4">
            <div className="flex items-center gap-3">
              <Truck size={20} className="theme-gold" />
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] theme-gold">
                  Live Parcel Status
                </p>
                <h2 className="font-display text-3xl font-bold uppercase">
                  {order.fulfillmentStatus}
                </h2>
              </div>
            </div>

            {order.shippedAt && (
              <span className="text-xs theme-ink-muted">
                Shipped: {formatDateTime(order.shippedAt)}
              </span>
            )}
          </div>

          {order.fulfillmentStatus === "Cancelled" ? (
            <div className="border border-red-800/50 bg-red-950/15 p-4 text-xs text-red-400">
              This parcel fulfillment has been marked as Cancelled.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {PARCEL_STEPS.map((step, idx) => {
                const reached = currentStepIdx >= idx;
                const isCurrent = currentStepIdx === idx;
                return (
                  <div
                    key={step}
                    className={`border p-3 transition-colors ${
                      isCurrent
                        ? "border-[#C5A15A] theme-gold-soft"
                        : reached
                          ? "border-emerald-700/50 theme-surface-2"
                          : "theme-border opacity-55"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-mono theme-gold">
                        0{idx + 1}
                      </span>
                      {reached && (
                        <PackageCheck
                          size={14}
                          className={
                            isCurrent ? "theme-gold" : "text-emerald-500"
                          }
                        />
                      )}
                    </div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] theme-ink">
                      {step}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {(order.courierName ||
            order.trackingNumber ||
            order.shippingUpdateNote) && (
            <div className="border theme-border theme-surface-2 p-4 sm:p-5 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted block">
                    Courier
                  </span>
                  <span className="text-sm font-semibold theme-ink mt-0.5 block">
                    {order.courierName || "To be assigned"}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted block">
                    Tracking Number
                  </span>
                  {order.trackingNumber ? (
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="font-mono text-sm font-bold theme-gold">
                        {order.trackingNumber}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(
                            order.trackingNumber
                          );
                          setCopiedTracking(true);
                          setTimeout(() => setCopiedTracking(false), 2000);
                        }}
                        className="theme-gold hover:opacity-75 cursor-pointer"
                        aria-label="Copy Tracking Number"
                      >
                        {copiedTracking ? (
                          <Check size={13} />
                        ) : (
                          <Copy size={13} />
                        )}
                      </button>
                    </div>
                  ) : (
                    <span className="theme-ink-muted mt-0.5 block">
                      Pending dispatch
                    </span>
                  )}
                </div>

                {order.trackingUrl && (
                  <div className="flex items-end">
                    <a
                      href={order.trackingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 border border-[#C5A15A] theme-gold text-[10px] uppercase tracking-[0.18em] hover:bg-[#C5A15A] hover:text-[#080808] transition-colors inline-flex items-center gap-1.5"
                    >
                      Track on Courier <ExternalLink size={12} />
                    </a>
                  </div>
                )}
              </div>

              {order.shippingUpdateNote && (
                <div className="border-t theme-border pt-3">
                  <span className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted block mb-1">
                    Parcel Dispatch Note
                  </span>
                  <p className="text-sm theme-ink-soft">
                    {order.shippingUpdateNote}
                  </p>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Order Details & Purchased Items + Buyer Reviews */}
        <div className="border theme-border theme-surface p-6 sm:p-8 space-y-6">
          <h2 className="font-display text-3xl font-bold uppercase border-b theme-border pb-4">
            Order Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div className="space-y-1">
              <span className="text-[10px] uppercase tracking-[0.2em] theme-ink-muted block">
                Customer Name
              </span>
              <p className="theme-ink font-medium">{order.customerName}</p>
              <p className="theme-ink-muted text-xs">{order.customerEmail}</p>
              <p className="theme-ink-muted text-xs">{order.customerPhone}</p>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] uppercase tracking-[0.2em] theme-ink-muted block">
                Shipping Address
              </span>
              <p className="theme-ink">{order.shippingAddress}</p>
              <p className="theme-ink-muted text-xs">
                {order.shippingCity}, {order.shippingProvince}{" "}
                {order.shippingPostal}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] uppercase tracking-[0.2em] theme-ink-muted block">
                Payment Method
              </span>
              <p className="theme-ink">
                {paymentMethodLabel(order.paymentMethod)}
              </p>
              {order.receiptTransactionRef && (
                <p className="text-xs font-mono theme-gold">
                  Ref: {order.receiptTransactionRef}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <span className="text-[10px] uppercase tracking-[0.2em] theme-ink-muted block">
                Order Timestamp
              </span>
              <p className="theme-ink">{formatDateTime(order.createdAt)}</p>
              {order.deliveredAt && (
                <p className="text-xs text-emerald-500">
                  Delivered: {formatDateTime(order.deliveredAt)}
                </p>
              )}
            </div>
          </div>

          {reviewSavedMsg && (
            <div className="border border-emerald-700/60 bg-emerald-950/20 p-3.5 text-xs text-emerald-400">
              {reviewSavedMsg}
            </div>
          )}

          {/* Ordered Items + Direct Buyer Feedback (unlocked only after Delivered) */}
          <div className="border-t theme-border pt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[11px] uppercase tracking-[0.2em] theme-gold">
                Ordered Items &amp; Product Feedback
              </h3>
              <span className="text-[10px] uppercase tracking-[0.16em] theme-ink-muted">
                {canReviewItems
                  ? "Stars, 2 photos & 1 video optional"
                  : "Feedback unlocks once parcel is Delivered"}
              </span>
            </div>

            {order.items.map((item) => {
              const existingRev = reviews.find(
                (r) => r.productId === item.productId
              );
              const isEditingThis = reviewingSlug === item.productSlug;

              return (
                <div
                  key={item.id}
                  className="border-b theme-border pb-4 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <Link
                        href={`/product/${item.productSlug}`}
                        className="w-14 h-16 border theme-border bg-[#141414] shrink-0 overflow-hidden"
                      >
                        <img
                          src={item.productImage}
                          alt={item.productName}
                          className="w-full h-full object-cover"
                        />
                      </Link>
                      <div>
                        <Link
                          href={`/product/${item.productSlug}`}
                          className="text-sm font-medium theme-ink hover:text-[#C5A15A] transition-colors"
                        >
                          {item.productName}
                        </Link>
                        <p className="text-xs theme-ink-muted">
                          Size: {item.selectedSize} &middot; Color:{" "}
                          {item.selectedColor} &middot; Qty: {item.quantity}
                        </p>
                        {existingRev && (
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-xs theme-gold">
                            <span>Your Feedback:</span>
                            {existingRev.rating !== null && (
                              <span className="inline-flex items-center gap-0.5">
                                <Star
                                  size={11}
                                  className="fill-[#C5A15A] text-[#C5A15A]"
                                />
                                {existingRev.rating}/5
                              </span>
                            )}
                            {existingRev.comment && (
                              <span className="theme-ink-soft italic truncate max-w-xs">
                                &ldquo;{existingRev.comment}&rdquo;
                              </span>
                            )}
                            {existingRev.imageUrls.length > 0 && (
                              <span className="text-[10px] theme-ink-muted">
                                ({existingRev.imageUrls.length} photo
                                {existingRev.imageUrls.length > 1 ? "s" : ""})
                              </span>
                            )}
                            {existingRev.videoUrl && (
                              <span className="text-[10px] theme-ink-muted">
                                (1 video)
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      {canReviewItems ? (
                        <button
                          type="button"
                          onClick={() =>
                            isEditingThis
                              ? setReviewingSlug(null)
                              : openReviewForm(item.productId, item.productSlug)
                          }
                          className="px-3.5 py-2 border border-[#C5A15A]/55 theme-gold text-[10px] uppercase tracking-[0.18em] hover:bg-[#C5A15A] hover:text-[#080808] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <MessageSquarePlus size={12} />
                          {isEditingThis
                            ? "Cancel"
                            : existingRev
                              ? "Edit Review"
                              : "Leave Review"}
                        </button>
                      ) : (
                        <span className="px-3 py-1.5 border theme-border text-[10px] uppercase tracking-[0.16em] theme-ink-muted">
                          Pending Delivery
                        </span>
                      )}
                      <span className="text-sm font-semibold theme-ink">
                        {formatPhp(item.lineTotalPhp)}
                      </span>
                    </div>
                  </div>

                  {isEditingThis && canReviewItems && (
                    <form
                      onSubmit={(e) =>
                        handleSubmitItemReview(e, item.productSlug)
                      }
                      className="border theme-border theme-surface-2 p-4 space-y-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] uppercase tracking-[0.18em] theme-ink-muted">
                            Give a Star Rating (Optional)
                          </span>
                          {reviewRating !== null && (
                            <button
                              type="button"
                              onClick={() => setReviewRating(null)}
                              className="text-[10px] uppercase tracking-wider theme-gold hover:underline cursor-pointer"
                            >
                              Skip Stars
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() =>
                                setReviewRating((prev) =>
                                  prev === star ? null : star
                                )
                              }
                              className="p-1 cursor-pointer"
                              aria-label={`Rate ${star} stars`}
                            >
                              <Star
                                size={20}
                                className={
                                  star <= (reviewRating ?? 0)
                                    ? "fill-[#C5A15A] text-[#C5A15A]"
                                    : "theme-ink-muted"
                                }
                              />
                            </button>
                          ))}
                          <span className="text-xs theme-ink-muted ml-2">
                            {reviewRating
                              ? `${reviewRating} / 5 Stars`
                              : "No stars selected"}
                          </span>
                        </div>
                      </div>

                      <textarea
                        rows={2}
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Write your feedback about this item..."
                        className="w-full theme-input border px-3 py-2 text-sm focus:outline-none focus:border-[#C5A15A]"
                      />

                      {/* Media pickers: max 2 images + max 1 video */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <label className="flex items-center justify-center gap-2 border border-dashed theme-border-strong theme-surface px-3 py-2.5 text-xs theme-ink-soft hover:border-[#C5A15A] cursor-pointer">
                            <ImagePlus size={14} className="theme-gold" />
                            <span>
                              Add Photos ({totalSelectedPhotos}/2 max)
                            </span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              multiple
                              disabled={totalSelectedPhotos >= 2}
                              className="hidden"
                              onChange={(e) => {
                                if (!e.target.files) return;
                                const slotsLeft = Math.max(
                                  0,
                                  2 - existingImages.length
                                );
                                const next = [
                                  ...newImages,
                                  ...Array.from(e.target.files),
                                ].slice(0, slotsLeft);
                                setNewImages(next);
                                e.target.value = "";
                              }}
                            />
                          </label>
                          {existingImages.map((url, idx) => (
                            <div
                              key={url}
                              className="flex items-center justify-between text-[11px] theme-surface border theme-border px-2.5 py-1.5"
                            >
                              <span className="truncate">
                                Uploaded Photo {idx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setExistingImages((prev) =>
                                    prev.filter((u) => u !== url)
                                  )
                                }
                                className="text-red-400 cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          ))}
                          {newImages.map((f, idx) => (
                            <div
                              key={`${f.name}-${idx}`}
                              className="flex items-center justify-between text-[11px] theme-surface border theme-border px-2.5 py-1.5"
                            >
                              <span className="truncate">{f.name}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setNewImages((prev) =>
                                    prev.filter((_, i) => i !== idx)
                                  )
                                }
                                className="text-red-400 cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          ))}
                        </div>

                        <div className="space-y-2">
                          <label className="flex items-center justify-center gap-2 border border-dashed theme-border-strong theme-surface px-3 py-2.5 text-xs theme-ink-soft hover:border-[#C5A15A] cursor-pointer">
                            <Video size={14} className="theme-gold" />
                            <span>
                              {newVideo || existingVideo
                                ? "Replace Video (1/1 max)"
                                : "Add Video (0/1 max)"}
                            </span>
                            <input
                              type="file"
                              accept="video/mp4,video/webm,video/quicktime"
                              className="hidden"
                              onChange={(e) => {
                                setNewVideo(e.target.files?.[0] || null);
                                setExistingVideo(null);
                                e.target.value = "";
                              }}
                            />
                          </label>
                          {(newVideo || existingVideo) && (
                            <div className="flex items-center justify-between text-[11px] theme-surface border theme-border px-2.5 py-1.5">
                              <span className="truncate">
                                {newVideo ? newVideo.name : "Uploaded Video"}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setNewVideo(null);
                                  setExistingVideo(null);
                                }}
                                className="text-red-400 cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {reviewError && (
                        <p className="text-xs text-red-500">{reviewError}</p>
                      )}

                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="px-5 py-2.5 bg-[#C5A15A] text-[#080808] text-xs font-bold uppercase tracking-[0.18em] cursor-pointer disabled:opacity-50"
                      >
                        {submittingReview
                          ? "Posting Feedback..."
                          : "Post Verified Feedback"}
                      </button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>

          <div className="space-y-2 text-sm pt-2">
            <div className="flex justify-between theme-ink-muted">
              <span>Subtotal</span>
              <span className="theme-ink">{formatPhp(order.subtotalPhp)}</span>
            </div>
            <div className="flex justify-between theme-ink-muted">
              <span>Shipping Fee</span>
              <span className="theme-ink">
                {order.shippingFeePhp === 0
                  ? "Complimentary"
                  : formatPhp(order.shippingFeePhp)}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t theme-border text-lg font-bold">
              <span className="font-display text-2xl uppercase">
                Total Amount
              </span>
              <span className="theme-gold">{formatPhp(order.totalPhp)}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-4">
          <Link
            href="/shop"
            className="px-7 py-3.5 border theme-border-strong text-xs uppercase tracking-[0.2em] theme-ink hover:border-[#C5A15A] transition-colors"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen theme-canvas pt-36 text-center text-xs uppercase tracking-[0.28em] theme-gold">
          Loading Order...
        </div>
      }
    >
      <OrderDetailContent />
    </Suspense>
  );
}
