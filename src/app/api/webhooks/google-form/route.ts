import crypto from "node:crypto";
import { getOrderByRef, getStoreSettings, recordOrderReceipt } from "@/lib/db";

interface GoogleFormWebhookPayload {
  orderRef?: string;
  transactionRef?: string;
  paymentDate?: string;
  amountPaid?: number | string;
  receiptUrl?: string;
}

export async function POST(request: Request) {
  try {
    const secretHeader =
      request.headers.get("x-snag-webhook-secret") ||
      request.headers.get("x-sovrn-webhook-secret") ||
      "";
    const settings = getStoreSettings();
    const expected = settings.webhookSecret;

    const a = Buffer.from(secretHeader);
    const b = Buffer.from(expected);
    if (!expected || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return Response.json({ error: "Invalid webhook secret." }, { status: 401 });
    }

    const body = (await request.json()) as GoogleFormWebhookPayload;
    const orderRef = (body.orderRef || "").trim();
    if (!orderRef) {
      return Response.json({ error: "orderRef is required." }, { status: 400 });
    }

    const existing = getOrderByRef(orderRef);
    if (!existing) {
      return Response.json({ error: "Order not found." }, { status: 404 });
    }

    const amountPaid = Number(body.amountPaid || existing.totalPhp);
    const updated = recordOrderReceipt({
      orderRef,
      source: "google_form",
      transactionRef: (body.transactionRef || "Submitted via Google Form").trim(),
      paymentDate: (body.paymentDate || new Date().toISOString().slice(0, 10)).trim(),
      amountPaid: Number.isFinite(amountPaid) ? amountPaid : existing.totalPhp,
      receiptUrl: (body.receiptUrl || "").trim(),
    });

    return Response.json({ ok: true, order: updated });
  } catch {
    return Response.json(
      { error: "Invalid Google Form webhook payload." },
      { status: 400 }
    );
  }
}
