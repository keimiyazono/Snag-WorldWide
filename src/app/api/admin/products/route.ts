import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { deleteProduct, listProducts, upsertProduct } from "@/lib/db";
import type { Product } from "@/lib/types";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  return Response.json({ products: listProducts() });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<Product>;
    const name = (body.name || "").trim();
    if (!name) {
      return Response.json(
        { error: "Product name is required." },
        { status: 400 }
      );
    }

    const slug =
      (body.slug || name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || `item-${Date.now()}`;

    const category = body.category === "caps" ? "caps" : "t-shirts";
    const saved = upsertProduct({
      id: body.id || `prod-${crypto.randomBytes(4).toString("hex")}`,
      slug,
      name,
      subtitle: body.subtitle || "",
      category,
      collections: body.collections?.length ? body.collections : ["new-arrivals"],
      pricePhp: Number(body.pricePhp || 1890),
      description: body.description || "",
      details: body.details?.length
        ? body.details
        : ["Heavyweight streetwear construction"],
      sizes: body.sizes?.length
        ? body.sizes
        : category === "caps"
          ? ["One Size (Adjustable)"]
          : ["S", "M", "L", "XL", "XXL"],
      colors: body.colors?.length
        ? body.colors
        : [{ name: "Obsidian Black", hex: "#080808" }],
      images: body.images || {
        front:
          category === "caps"
            ? "/placeholders/cap-front.svg"
            : "/placeholders/tee-front.svg",
        back:
          category === "caps"
            ? "/placeholders/cap-back.svg"
            : "/placeholders/tee-back.svg",
        detail: "/placeholders/tee-detail.svg",
        model:
          category === "caps"
            ? "/placeholders/campaign-look-02.svg"
            : "/placeholders/campaign-look-01.svg",
      },
      stock: Number(body.stock ?? 10),
      isPlaceholder: Boolean(body.isPlaceholder ?? false),
      featuredOrder: Number(body.featuredOrder ?? 10),
    });

    return Response.json({ product: saved });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to save product.";
    return Response.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return Response.json({ error: "Product id is required." }, { status: 400 });
  }
  const deleted = deleteProduct(id);
  return Response.json({ deleted });
}
