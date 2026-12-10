import type { NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getPaymentSummary, listOrders } from "@/lib/db";

export async function GET(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const status = request.nextUrl.searchParams.get("status") || "ALL";
  const search = request.nextUrl.searchParams.get("search") || "";
  const orders = listOrders({ status, search });
  const summary = getPaymentSummary();

  return Response.json({ orders, summary });
}
