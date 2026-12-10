import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { verifyOrderAccessToken } from "@/lib/auth";
import {
  getProductBySlug,
  listProductReviews,
  submitVerifiedProductReview,
} from "@/lib/db";
import { saveUploadedFile } from "@/lib/uploads";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  await connection();
  const { slug } = await context.params;
  const product = getProductBySlug(slug);
  if (!product) {
    return Response.json({ error: "Product not found." }, { status: 404 });
  }
  const data = listProductReviews(product.id);
  return Response.json(data);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const product = getProductBySlug(slug);
    if (!product) {
      return Response.json({ error: "Product not found." }, { status: 404 });
    }

    const contentType = request.headers.get("content-type") || "";
    let orderRef = "";
    let email = "";
    let token = "";
    let rating: number | null = null;
    let comment = "";
    const imageUrls: string[] = [];
    let videoUrl: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      orderRef = String(formData.get("orderRef") || "").trim();
      email = String(formData.get("email") || "").trim();
      token = String(formData.get("token") || "").trim();
      comment = String(formData.get("comment") || "");

      const ratingRaw = formData.get("rating");
      if (ratingRaw !== null && String(ratingRaw).trim() !== "") {
        rating = Number(ratingRaw);
      }

      const existingImgsRaw = formData.get("existingImageUrls");
      if (existingImgsRaw) {
        try {
          const parsed = JSON.parse(String(existingImgsRaw));
          if (Array.isArray(parsed)) {
            for (const u of parsed) {
              if (typeof u === "string" && u.startsWith("/api/uploads/reviews/")) {
                imageUrls.push(u);
              }
            }
          }
        } catch {
          // ignore malformed existingImageUrls
        }
      }

      const existingVideoRaw = String(formData.get("existingVideoUrl") || "").trim();
      if (existingVideoRaw.startsWith("/api/uploads/reviews/")) {
        videoUrl = existingVideoRaw;
      }

      const imageFiles = formData
        .getAll("images")
        .filter((f): f is File => f instanceof File && f.size > 0);
      if (imageUrls.length + imageFiles.length > 2) {
        return Response.json(
          { error: "You can attach a maximum of 2 images per review." },
          { status: 400 }
        );
      }
      for (const img of imageFiles) {
        const saved = await saveUploadedFile(img, "reviews", "image");
        imageUrls.push(saved.url);
      }

      const videoFile = formData.get("video");
      if (videoFile instanceof File && videoFile.size > 0) {
        const savedVideo = await saveUploadedFile(videoFile, "reviews", "video");
        videoUrl = savedVideo.url;
      }
    } else {
      const body = (await request.json()) as {
        orderRef?: string;
        email?: string;
        token?: string;
        rating?: number | null;
        comment?: string;
      };
      orderRef = (body.orderRef || "").trim();
      email = (body.email || "").trim();
      token = (body.token || "").trim();
      rating =
        body.rating === undefined || body.rating === null
          ? null
          : Number(body.rating);
      comment = String(body.comment || "");
    }

    if (!orderRef) {
      return Response.json(
        { error: "Order Reference Number is required to verify your purchase." },
        { status: 400 }
      );
    }

    const tokenValid = token ? verifyOrderAccessToken(orderRef, token) : false;
    if (!tokenValid && !email) {
      return Response.json(
        { error: "Checkout email is required to verify your purchase." },
        { status: 400 }
      );
    }

    const review = submitVerifiedProductReview({
      productId: product.id,
      orderRef,
      email,
      skipEmailCheck: tokenValid,
      rating,
      comment,
      imageUrls,
      videoUrl,
    });

    const updated = listProductReviews(product.id);
    return Response.json({ review, ...updated }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to submit review.";
    return Response.json({ error: message }, { status: 400 });
  }
}
