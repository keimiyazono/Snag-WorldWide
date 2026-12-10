import type { NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { deleteProductReview, listAllReviewsForAdmin } from "@/lib/db";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  const reviews = listAllReviewsForAdmin();
  return Response.json({ reviews });
}

export async function DELETE(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return Response.json(
      { error: "Review id is required." },
      { status: 400 }
    );
  }
  const deleted = deleteProductReview(id);
  return Response.json({ deleted });
}
