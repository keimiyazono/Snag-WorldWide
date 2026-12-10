import type { NextRequest } from "next/server";
import { getAdminSession, verifyOrderAccessToken } from "@/lib/auth";
import {
  getOrderByRef,
  getOrderByRefAndEmail,
  getPaymentMethod,
  getStoreSettings,
  listOrderReviews,
} from "@/lib/db";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ ref: string }> }
) {
  const { ref } = await context.params;
  const token = request.nextUrl.searchParams.get("token");
  const email = request.nextUrl.searchParams.get("email");

  const admin = await getAdminSession();
  let order = null;

  if (admin || verifyOrderAccessToken(ref, token)) {
    order = getOrderByRef(ref);
  } else if (email) {
    order = getOrderByRefAndEmail(ref, email);
  } else {
    return Response.json(
      { error: "Order lookup requires a valid access token or matching email." },
      { status: 401 }
    );
  }

  if (!order) {
    return Response.json({ error: "Order not found." }, { status: 404 });
  }

  const paymentConfig = getPaymentMethod(order.paymentMethod);
  const settings = getStoreSettings();
  const reviews = listOrderReviews(order.orderRef);

  return Response.json({
    order,
    reviews,
    paymentConfig,
    googleForm: {
      url: settings.googleFormUrl,
      prefillEntries: settings.googleFormPrefillEntries,
      requiresSignin: settings.googleFormRequiresSignin,
    },
  });
}
