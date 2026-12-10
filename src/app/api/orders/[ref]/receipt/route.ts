import type { NextRequest } from "next/server";
import { verifyOrderAccessToken } from "@/lib/auth";
import {
  getOrderByRef,
  markOrderAwaitingReceipt,
  recordOrderReceipt,
} from "@/lib/db";
import { saveUploadedFile } from "@/lib/uploads";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ ref: string }> }
) {
  const { ref } = await context.params;
  const token = request.nextUrl.searchParams.get("token");
  if (!verifyOrderAccessToken(ref, token)) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  const updated = markOrderAwaitingReceipt(ref);
  if (!updated) {
    return Response.json({ error: "Order not found." }, { status: 404 });
  }
  return Response.json({ order: updated });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ ref: string }> }
) {
  try {
    const { ref } = await context.params;
    const token = request.nextUrl.searchParams.get("token");
    if (!verifyOrderAccessToken(ref, token)) {
      return Response.json({ error: "Unauthorized." }, { status: 401 });
    }

    const order = getOrderByRef(ref);
    if (!order) {
      return Response.json({ error: "Order not found." }, { status: 404 });
    }

    const formData = await request.formData();
    const transactionRef = String(formData.get("transactionRef") || "").trim();
    const paymentDate = String(formData.get("paymentDate") || "").trim();
    const amountPaidRaw = Number(formData.get("amountPaid") || 0);
    const receiptFile = formData.get("receiptFile");

    if (transactionRef.length < 3) {
      return Response.json(
        { error: "Transaction reference number is required." },
        { status: 400 }
      );
    }
    if (!paymentDate) {
      return Response.json(
        { error: "Payment date is required." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(amountPaidRaw) || amountPaidRaw <= 0) {
      return Response.json(
        { error: "Valid amount paid is required." },
        { status: 400 }
      );
    }
    if (!(receiptFile instanceof File) || receiptFile.size === 0) {
      return Response.json(
        { error: "Payment receipt screenshot or PDF is required." },
        { status: 400 }
      );
    }

    const saved = await saveUploadedFile(receiptFile, "receipts");
    const updated = recordOrderReceipt({
      orderRef: ref,
      source: "direct_upload",
      transactionRef,
      paymentDate,
      amountPaid: amountPaidRaw,
      receiptUrl: saved.url,
    });

    return Response.json({ order: updated });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to submit payment receipt.";
    return Response.json({ error: message }, { status: 400 });
  }
}
