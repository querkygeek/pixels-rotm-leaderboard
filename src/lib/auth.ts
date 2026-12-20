import "server-only";
import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "pixels_rotm_admin";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getAdminPassword(): string | null {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || pw.trim().length === 0) return null;
  return pw;
}

export function isAdminPasswordConfigured(): boolean {
  return getAdminPassword() !== null;
}

function getSigningSecret(): string {
  const explicit = process.env.ADMIN_SESSION_SECRET;
  if (explicit && explicit.trim().length >= 16) {
    return explicit.trim();
  }
  const pw = getAdminPassword() ?? "unconfigured-fallback-lock";
  return createHash("sha256")
    .update(`pixels-nita-rotm::${pw}`)
    .digest("hex");
}

function sha256Buffer(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

export function verifyAdminPassword(candidate: string): boolean {
  const configured = getAdminPassword();
  if (!configured || typeof candidate !== "string") {
    return false;
  }
  const a = sha256Buffer(candidate);
  const b = sha256Buffer(configured);
  return timingSafeEqual(a, b);
}

interface SessionPayload {
  role: "admin";
  exp: number;
}

export function createAdminSessionToken(): string {
  const payload: SessionPayload = {
    role: "admin",
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined): boolean {
  if (!token || !isAdminPasswordConfigured()) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return false;

  const expectedSig = createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");

  const sigA = Buffer.from(providedSig, "utf8");
  const sigB = Buffer.from(expectedSig, "utf8");
  if (sigA.length !== sigB.length || !timingSafeEqual(sigA, sigB)) {
    return false;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Partial<SessionPayload>;
    if (parsed.role !== "admin" || typeof parsed.exp !== "number") {
      return false;
    }
    return parsed.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

export async function setAdminSessionCookie(isSecure = false): Promise<void> {
  const store = await cookies();
  const token = createAdminSessionToken();
  store.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecure || Boolean(process.env.VERCEL),
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearAdminSessionCookie(isSecure = false): Promise<void> {
  const store = await cookies();
  store.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecure || Boolean(process.env.VERCEL),
    path: "/",
    maxAge: 0,
  });
}
