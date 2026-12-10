import { getAdminSession } from "@/lib/auth";
import { listPaymentMethods, updatePaymentMethod } from "@/lib/db";
import type { PaymentMethodCode } from "@/lib/types";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  return Response.json({ paymentMethods: listPaymentMethods(false) });
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = (await request.json()) as {
    code?: PaymentMethodCode;
    enabled?: boolean;
    accountName?: string;
    accountNumber?: string;
    instructions?: string;
    qrImageUrl?: string;
    label?: string;
  };

  if (!body.code || !["gcash", "maya", "bank_transfer", "cod"].includes(body.code)) {
    return Response.json(
      { error: "Valid payment method code is required." },
      { status: 400 }
    );
  }

  const updated = updatePaymentMethod(body.code, {
    enabled: body.enabled,
    accountName: body.accountName,
    accountNumber: body.accountNumber,
    instructions: body.instructions,
    qrImageUrl: body.qrImageUrl,
    label: body.label,
  });

  if (!updated) {
    return Response.json(
      { error: "Payment method not found." },
      { status: 404 }
    );
  }

  return Response.json({ paymentMethod: updated });
}
