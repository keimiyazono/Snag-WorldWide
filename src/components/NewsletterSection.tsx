"use client";

import { ArrowRight } from "lucide-react";
import { useState } from "react";

export function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<{
    type: "idle" | "loading" | "success" | "error";
    message?: string;
  }>({ type: "idle" });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus({ type: "loading" });
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({
          type: "error",
          message: data.error || "Unable to subscribe.",
        });
        return;
      }
      setStatus({ type: "success", message: data.message });
      setEmail("");
    } catch {
      setStatus({
        type: "error",
        message: "Connection failed. Please try again.",
      });
    }
  }

  return (
    <section className="border-t theme-border theme-surface py-24 sm:py-32 px-5 sm:px-8 lg:px-12 relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(197,161,90,0.16), transparent 60%)",
        }}
      />

      <div className="relative mx-auto max-w-3xl text-center space-y-6">
        <p className="text-[11px] uppercase tracking-[0.3em] theme-gold">
          Private Drop Registry
        </p>
        <h2 className="font-display text-5xl sm:text-6xl lg:text-7xl font-extrabold uppercase tracking-[-0.01em] leading-[0.9] theme-ink">
          GET ACCESS BEFORE EVERYONE ELSE.
        </h2>
        <p className="text-base sm:text-lg theme-ink-muted max-w-xl mx-auto">
          Join the list. Get first access to exclusive drops and limited
          releases.
        </p>

        <form
          onSubmit={handleSubmit}
          className="pt-4 max-w-lg mx-auto flex flex-col sm:flex-row gap-3"
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ENTER YOUR EMAIL ADDRESS"
            className="flex-1 theme-input border px-5 py-4 text-xs tracking-[0.16em] placeholder:opacity-55 focus:outline-none focus:border-[#C5A15A]"
          />
          <button
            type="submit"
            disabled={status.type === "loading"}
            className="px-8 py-4 bg-[#C5A15A] text-[#080808] text-xs font-bold uppercase tracking-[0.22em] hover:bg-[#D4B475] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {status.type === "loading" ? "Joining..." : "Join List"}
            <ArrowRight size={15} />
          </button>
        </form>

        {status.message && (
          <p
            className={`text-xs tracking-wide ${
              status.type === "error" ? "text-red-500" : "theme-gold"
            }`}
          >
            {status.message}
          </p>
        )}
      </div>
    </section>
  );
}
