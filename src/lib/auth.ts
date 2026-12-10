import crypto from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "snag_admin_session";

interface AdminSessionPayload {
  email: string;
  exp: number;
}

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    "snag-local-dev-secret-change-in-production-env"
  );
}

export function getAdminCredentials(): { email: string; password: string } {
  return {
    email: (process.env.ADMIN_EMAIL || "owner@snagworldwide.com").toLowerCase(),
    password: process.env.ADMIN_PASSWORD || "SnagAdmin!2026",
  };
}

export function verifyCredentials(email: string, password: string): boolean {
  const creds = getAdminCredentials();
  const normalizedEmail = email.trim().toLowerCase();
  const emailBuf = Buffer.from(normalizedEmail);
  const expectedEmailBuf = Buffer.from(creds.email);
  const passBuf = Buffer.from(password);
  const expectedPassBuf = Buffer.from(creds.password);

  const emailMatch =
    emailBuf.length === expectedEmailBuf.length &&
    crypto.timingSafeEqual(emailBuf, expectedEmailBuf);
  const passMatch =
    passBuf.length === expectedPassBuf.length &&
    crypto.timingSafeEqual(passBuf, expectedPassBuf);

  return emailMatch && passMatch;
}

export function createSessionToken(email: string): string {
  const payload: AdminSessionPayload = {
    email,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined
): AdminSessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as AdminSessionPayload;
    if (!payload.email || typeof payload.exp !== "number") return null;
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  await io();
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function createOrderAccessToken(orderRef: string): string {
  const normalized = orderRef.trim().toUpperCase();
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(`order:${normalized}`)
    .digest("base64url");
}

export function verifyOrderAccessToken(
  orderRef: string,
  token: string | null | undefined
): boolean {
  if (!token) return false;
  const expected = createOrderAccessToken(orderRef);
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
