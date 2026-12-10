import { cookies } from "next/headers";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  getAdminSession,
  verifyCredentials,
} from "@/lib/auth";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return Response.json({ authenticated: false }, { status: 401 });
  }
  return Response.json({ authenticated: true, email: session.email });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };
    const email = (body.email || "").trim();
    const password = body.password || "";

    if (!verifyCredentials(email, password)) {
      return Response.json(
        { error: "Invalid administrator email or password." },
        { status: 401 }
      );
    }

    const token = createSessionToken(email.toLowerCase());
    const cookieStore = await cookies();
    cookieStore.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return Response.json({ ok: true, email: email.toLowerCase() });
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
  return Response.json({ ok: true });
}
