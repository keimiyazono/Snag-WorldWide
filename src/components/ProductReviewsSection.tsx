"use client";

import {
  CheckCircle2,
  ImagePlus,
  MessageSquarePlus,
  Star,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { useState } from "react";
import { formatDateTime } from "@/lib/format";
import type { ProductReview, ProductReviewStats } from "@/lib/types";

export function ProductReviewsSection({
  productSlug,
  initialReviews,
  initialStats,
}: {
  productSlug: string;
  initialReviews: ProductReview[];
  initialStats: ProductReviewStats;
}) {
  const [reviews, setReviews] = useState<ProductReview[]>(initialReviews);
  const [stats, setStats] = useState<ProductReviewStats>(initialStats);
  const [formOpen, setFormOpen] = useState(false);

  const [orderRef, setOrderRef] = useState("");
  const [email, setEmail] = useState("");
  const [rating, setRating] = useState<number | null>(null);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);

  function handleAddImages(files: FileList | null) {
    if (!files) return;
    const incoming = Array.from(files);
    setImageFiles((prev) => [...prev, ...incoming].slice(0, 2));
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const fd = new FormData();
      fd.append("orderRef", orderRef);
      fd.append("email", email);
      if (rating !== null) {
        fd.append("rating", String(rating));
      }
      fd.append("comment", comment);
      for (const img of imageFiles.slice(0, 2)) {
        fd.append("images", img);
      }
      if (videoFile) {
        fd.append("video", videoFile);
      }

      const res = await fetch(
        `/api/products/${encodeURIComponent(productSlug)}/reviews`,
        {
          method: "POST",
          body: fd,
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to submit feedback.");
        setSubmitting(false);
        return;
      }

      setReviews(json.reviews || []);
      setStats(json.stats || initialStats);
      setSuccessMsg("Thank you! Your verified feedback has been posted.");
      setComment("");
      setRating(null);
      setImageFiles([]);
      setVideoFile(null);
      setFormOpen(false);
    } catch {
      setError("Network error submitting feedback.");
    } finally {
      setSubmitting(false);
    }
  }

  const displayStar = hoverRating ?? rating ?? 0;

  return (
    <section id="reviews" className="border-t theme-border pt-16 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-[0.25em] theme-gold">
            Verified Buyer Feedback
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <h2 className="font-display text-4xl font-extrabold uppercase">
              Reviews &amp; Feedback
            </h2>
            {stats.averageRating !== null && (
              <div className="inline-flex items-center gap-2 border border-[#C5A15A]/45 theme-gold-soft px-3 py-1.5 text-xs">
                <Star size={14} className="fill-[#C5A15A] text-[#C5A15A]" />
                <span className="font-bold theme-ink">
                  {stats.averageRating.toFixed(1)}
                </span>
                <span className="theme-ink-muted">
                  ({stats.ratedCount}{" "}
                  {stats.ratedCount === 1 ? "rating" : "ratings"})
                </span>
              </div>
            )}
          </div>
          <p className="text-xs theme-ink-muted">
            {stats.totalReviews === 0
              ? "No buyer reviews yet. Purchased and received this piece? Share your feedback below."
              : `${stats.totalReviews} verified ${stats.totalReviews === 1 ? "entry" : "entries"} from SNAG Worldwide buyers.`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormOpen((v) => !v);
            setError(null);
            setSuccessMsg(null);
          }}
          className="px-6 py-3.5 border border-[#C5A15A] theme-gold text-xs font-bold uppercase tracking-[0.2em] hover:bg-[#C5A15A] hover:text-[#080808] transition-colors inline-flex items-center gap-2 cursor-pointer w-fit"
        >
          <MessageSquarePlus size={15} />
          {formOpen ? "Close Review Form" : "Write Product Feedback"}
        </button>
      </div>

      {successMsg && (
        <div className="border border-emerald-700/60 bg-emerald-950/20 p-4 text-xs text-emerald-400 flex items-center gap-2">
          <CheckCircle2 size={16} />
          <span>{successMsg}</span>
        </div>
      )}

      {formOpen && (
        <form
          onSubmit={handleSubmitReview}
          className="border theme-border theme-surface p-6 sm:p-8 space-y-5 max-w-2xl"
        >
          <div className="space-y-1 border-b theme-border pb-4">
            <h3 className="font-display text-2xl font-bold uppercase">
              Verified Delivered Buyer Feedback
            </h3>
            <p className="text-xs theme-ink-muted">
              Only buyers whose parcel has been marked as{" "}
              <strong className="theme-ink">Delivered</strong> can submit
              feedback. Stars, photos (up to 2), and video (up to 1) are
              optional.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-[0.16em] theme-ink-muted block">
                Order Reference Number *
              </label>
              <input
                type="text"
                required
                value={orderRef}
                onChange={(e) => setOrderRef(e.target.value)}
                placeholder="SNAG-20261211-XXXX"
                className="w-full theme-input border px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-[#C5A15A]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-[0.16em] theme-ink-muted block">
                Checkout Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                className="w-full theme-input border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C5A15A]"
              />
            </div>
          </div>

          {/* Optional Star Rating */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] uppercase tracking-[0.16em] theme-ink-muted">
                Star Rating (Optional)
              </label>
              {rating !== null && (
                <button
                  type="button"
                  onClick={() => setRating(null)}
                  className="text-[11px] uppercase tracking-wider theme-gold hover:underline cursor-pointer"
                >
                  Remove Star Rating
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(null)}
                  onClick={() =>
                    setRating((prev) => (prev === star ? null : star))
                  }
                  className="p-1 cursor-pointer transition-transform hover:scale-110"
                  aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                >
                  <Star
                    size={22}
                    className={
                      star <= displayStar
                        ? "fill-[#C5A15A] text-[#C5A15A]"
                        : "theme-ink-muted"
                    }
                  />
                </button>
              ))}
              <span className="text-xs theme-ink-muted ml-2">
                {rating ? `${rating} / 5 Stars` : "No stars selected (optional)"}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] uppercase tracking-[0.16em] theme-ink-muted block">
              Your Feedback / Review
            </label>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share how the fit, fabric weight, print quality, or packaging felt..."
              className="w-full theme-input border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#C5A15A]"
            />
          </div>

          {/* Optional Media: up to 2 images + 1 video */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[11px] uppercase tracking-[0.16em] theme-ink-muted block">
                Attach Photos (Optional, max 2)
              </label>
              <label className="flex items-center justify-center gap-2 border border-dashed theme-border-strong theme-surface-2 px-4 py-3 text-xs theme-ink-soft hover:border-[#C5A15A] cursor-pointer">
                <ImagePlus size={15} className="theme-gold" />
                <span>Add Photos ({imageFiles.length}/2)</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  disabled={imageFiles.length >= 2}
                  className="hidden"
                  onChange={(e) => {
                    handleAddImages(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
              {imageFiles.length > 0 && (
                <div className="space-y-1">
                  {imageFiles.map((f, idx) => (
                    <div
                      key={`${f.name}-${idx}`}
                      className="flex items-center justify-between text-[11px] theme-surface-2 border theme-border px-2.5 py-1.5"
                    >
                      <span className="truncate">{f.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setImageFiles((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="text-red-400 hover:text-red-300 ml-2 cursor-pointer"
                        aria-label="Remove photo"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-[11px] uppercase tracking-[0.16em] theme-ink-muted block">
                Attach Video (Optional, max 1)
              </label>
              <label className="flex items-center justify-center gap-2 border border-dashed theme-border-strong theme-surface-2 px-4 py-3 text-xs theme-ink-soft hover:border-[#C5A15A] cursor-pointer">
                <Video size={15} className="theme-gold" />
                <span>{videoFile ? "Replace Video (1/1)" : "Add Video (0/1)"}</span>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  className="hidden"
                  onChange={(e) => {
                    setVideoFile(e.target.files?.[0] || null);
                    e.target.value = "";
                  }}
                />
              </label>
              {videoFile && (
                <div className="flex items-center justify-between text-[11px] theme-surface-2 border theme-border px-2.5 py-1.5">
                  <span className="truncate">{videoFile.name}</span>
                  <button
                    type="button"
                    onClick={() => setVideoFile(null)}
                    className="text-red-400 hover:text-red-300 ml-2 cursor-pointer"
                    aria-label="Remove video"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-500 border border-red-900/50 bg-red-950/20 p-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="px-7 py-3.5 bg-[#C5A15A] text-[#080808] text-xs font-bold uppercase tracking-[0.2em] hover:bg-[#D4B475] transition-colors cursor-pointer disabled:opacity-50"
          >
            {submitting ? "Verifying & Uploading..." : "Submit Feedback"}
          </button>
        </form>
      )}

      {reviews.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="border theme-border theme-surface p-6 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold theme-ink">
                      {rev.reviewerName}
                    </p>
                    <span className="text-[10px] uppercase tracking-[0.18em] theme-gold inline-flex items-center gap-1">
                      <CheckCircle2 size={11} /> Verified Buyer
                    </span>
                  </div>

                  {rev.rating !== null ? (
                    <div
                      className="flex items-center gap-0.5"
                      aria-label={`${rev.rating} out of 5 stars`}
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          size={13}
                          className={
                            n <= rev.rating!
                              ? "fill-[#C5A15A] text-[#C5A15A]"
                              : "theme-ink-muted opacity-35"
                          }
                        />
                      ))}
                    </div>
                  ) : (
                    <span className="text-[10px] uppercase tracking-[0.16em] theme-ink-muted border theme-border px-2 py-0.5">
                      Feedback
                    </span>
                  )}
                </div>

                {rev.comment && (
                  <p className="text-sm theme-ink-soft leading-relaxed">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                )}

                {rev.imageUrls.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {rev.imageUrls.map((url) => (
                      <button
                        key={url}
                        type="button"
                        onClick={() => setLightboxImg(url)}
                        className="aspect-square border theme-border overflow-hidden bg-black cursor-zoom-in"
                      >
                        <img
                          src={url}
                          alt="Buyer review attachment"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}

                {rev.videoUrl && (
                  <video
                    src={rev.videoUrl}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full max-h-56 border theme-border bg-black"
                  />
                )}
              </div>

              <p className="text-[10px] uppercase tracking-[0.16em] theme-ink-muted pt-2 border-t theme-border">
                {formatDateTime(rev.createdAt)}
              </p>
            </article>
          ))}
        </div>
      )}

      {lightboxImg && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-6"
          onClick={() => setLightboxImg(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImg(null)}
            className="absolute top-6 right-6 text-white hover:text-[#C5A15A] cursor-pointer"
            aria-label="Close image"
          >
            <X size={28} />
          </button>
          <img
            src={lightboxImg}
            alt="Full buyer photo"
            className="max-h-[90vh] max-w-full object-contain border border-[#262626]"
          />
        </div>
      )}
    </section>
  );
}
