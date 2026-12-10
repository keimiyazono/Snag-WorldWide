import { createOrderAccessToken } from "@/lib/auth";
import { createOrder } from "@/lib/db";
import type { PaymentMethodCode } from "@/lib/types";

interface OrderRequestBody {
  idempotencyKey?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  shippingAddress?: string;
  shippingCity?: string;
  shippingProvince?: string;
  shippingPostal?: string;
  deliveryNotes?: string;
  paymentMethod?: PaymentMethodCode;
  items?: {
    productId: string;
    selectedSize: string;
    selectedColor: string;
    quantity: number;
  }[];
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as OrderRequestBody;

    const customerName = (body.customerName || "").trim();
    const customerEmail = (body.customerEmail || "").trim();
    const customerPhone = (body.customerPhone || "").trim();
    const shippingAddress = (body.shippingAddress || "").trim();
    const shippingCity = (body.shippingCity || "").trim();
    const shippingProvince = (body.shippingProvince || "").trim();
    const shippingPostal = (body.shippingPostal || "").trim();
    const paymentMethod = body.paymentMethod;
    const items = body.items || [];

    if (customerName.length < 2) {
      return Response.json(
        { error: "Full name is required." },
        { status: 400 }
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return Response.json(
        { error: "A valid email address is required." },
        { status: 400 }
      );
    }
    if (customerPhone.replace(/\D/g, "").length < 7) {
      return Response.json(
        { error: "A valid contact number is required." },
        { status: 400 }
      );
    }
    if (!shippingAddress || !shippingCity || !shippingProvince || !shippingPostal) {
      return Response.json(
        { error: "Complete shipping address details are required." },
        { status: 400 }
      );
    }
    if (!paymentMethod || !["gcash", "maya", "bank_transfer", "cod"].includes(paymentMethod)) {
      return Response.json(
        { error: "Please select a valid payment method." },
        { status: 400 }
      );
    }
    if (!Array.isArray(items) || items.length === 0) {
      return Response.json(
        { error: "Your shopping bag is empty." },
        { status: 400 }
      );
    }

    const order = createOrder({
      idempotencyKey: body.idempotencyKey,
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      shippingCity,
      shippingProvince,
      shippingPostal,
      deliveryNotes: body.deliveryNotes,
      paymentMethod,
      items,
    });

    const accessToken = createOrderAccessToken(order.orderRef);
    return Response.json({ order, accessToken }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to place order.";
    return Response.json({ error: message }, { status: 400 });
  }
}
