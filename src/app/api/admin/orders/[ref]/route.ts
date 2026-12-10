import type { NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { updateOrderVerification } from "@/lib/db";
import type { FulfillmentStatus, PaymentStatus } from "@/lib/types";

const ALLOWED_PAYMENT_STATUSES: PaymentStatus[] = [
  "Awaiting Payment",
  "Awaiting Receipt",
  "Payment Verification",
  "Payment Confirmed",
  "Payment Rejected",
];

const ALLOWED_FULFILLMENT_STATUSES: FulfillmentStatus[] = [
  "Order Placed",
  "Preparing Parcel",
  "Shipped",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ ref: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { ref } = await context.params;
  const body = (await request.json()) as {
    paymentStatus?: PaymentStatus;
    adminNotes?: string;
    fulfillmentStatus?: FulfillmentStatus;
    courierName?: string;
    trackingNumber?: string;
    trackingUrl?: string;
    shippingUpdateNote?: string;
  };

  if (
    body.paymentStatus !== undefined &&
    !ALLOWED_PAYMENT_STATUSES.includes(body.paymentStatus)
  ) {
    return Response.json(
      { error: "Invalid payment status." },
      { status: 400 }
    );
  }

  if (
    body.fulfillmentStatus !== undefined &&
    !ALLOWED_FULFILLMENT_STATUSES.includes(body.fulfillmentStatus)
  ) {
    return Response.json(
      { error: "Invalid parcel fulfillment status." },
      { status: 400 }
    );
  }

  const updated = updateOrderVerification({
    orderRef: ref,
    paymentStatus: body.paymentStatus,
    adminNotes: body.adminNotes,
    fulfillmentStatus: body.fulfillmentStatus,
    courierName: body.courierName,
    trackingNumber: body.trackingNumber,
    trackingUrl: body.trackingUrl,
    shippingUpdateNote: body.shippingUpdateNote,
  });

  if (!updated) {
    return Response.json({ error: "Order not found." }, { status: 404 });
  }

  return Response.json({ order: updated });
}
