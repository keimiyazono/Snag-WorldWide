import { getAdminSession } from "@/lib/auth";
import { getStoreSettings, updateStoreSettings } from "@/lib/db";
import type { StoreSettings } from "@/lib/types";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  return Response.json({ settings: getStoreSettings() });
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = (await request.json()) as Partial<StoreSettings>;
  const updated = updateStoreSettings(body);
  return Response.json({ settings: updated });
}
