import { subscribeNewsletter } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string };
    const email = (body.email || "").trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const result = subscribeNewsletter(email);
    return Response.json({
      ok: true,
      alreadyExists: result.alreadyExists,
      message: result.alreadyExists
        ? "You are already on the early access list."
        : "Welcome to SNAG WORLDWIDE. You now have early drop access.",
    });
  } catch {
    return Response.json(
      { error: "Unable to process subscription right now." },
      { status: 500 }
    );
  }
}
