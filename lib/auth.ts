import "server-only";
import crypto from "crypto";
import { readAdminAccount } from "@/lib/db";
import { getMongoUri } from "@/lib/mongo";

declare global {
  var __portfolioSessionFallbackSecret: string | undefined;
}

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function getSigningSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }

  // Derive a stable, deployment-unique secret across all serverless instances
  // from server-only env vars when SESSION_SECRET is not set.
  const mongoUri = getMongoUri();
  const envPass = process.env.ADMIN_PASSWORD?.trim() ?? "";
  if (mongoUri || envPass) {
    return crypto
      .createHmac("sha256", "portfolio-session-signing-v1")
      .update(`${mongoUri ?? ""}\0${envPass}`)
      .digest("hex");
  }

  // Local-only fallback shared across Next.js route bundles via globalThis.
  if (!globalThis.__portfolioSessionFallbackSecret) {
    globalThis.__portfolioSessionFallbackSecret = crypto
      .randomBytes(32)
      .toString("hex");
  }
  return globalThis.__portfolioSessionFallbackSecret;
}

export function getEnvAdminConfig(): { username: string; password: string } | null {
  const password = process.env.ADMIN_PASSWORD?.trim();
  if (!password) return null;
  const username = process.env.ADMIN_USERNAME?.trim() || "admin";
  return { username, password };
}

export function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}

export function verifyPassword(password: string, salt: string, storedHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(storedHex, "hex");
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

export function verifyPlaintextConstantTime(input: string, expected: string): boolean {
  const a = crypto.createHash("sha256").update(input).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

export function createSessionToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      exp: Date.now() + TOKEN_TTL_MS,
      nonce: crypto.randomBytes(8).toString("hex"),
    }),
    "utf8"
  ).toString("base64url");

  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");

  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | null | undefined): { username: string } | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      sub?: unknown;
      exp?: unknown;
    };
    if (typeof parsed.sub !== "string" || typeof parsed.exp !== "number") return null;
    if (Date.now() > parsed.exp) return null;
    return { username: parsed.sub };
  } catch {
    return null;
  }
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.get("authorization");
  if (!header) return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : null;
}

export function requireAuth(req: Request): { username: string } | null {
  return verifySessionToken(extractBearerToken(req));
}

export async function isAdminConfigured(): Promise<{
  configured: boolean;
  hasEnvOverride: boolean;
}> {
  const envAdmin = getEnvAdminConfig();
  if (envAdmin) {
    return { configured: true, hasEnvOverride: true };
  }
  const stored = await readAdminAccount();
  return { configured: Boolean(stored), hasEnvOverride: false };
}

export function checkRateLimit(key: string, max = 12, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now();
  if (rateBuckets.size > 500) {
    for (const [entryKey, bucket] of rateBuckets.entries()) {
      if (now > bucket.resetAt) rateBuckets.delete(entryKey);
    }
  }
  const current = rateBuckets.get(key);
  if (!current || now > current.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= max) return false;
  current.count += 1;
  return true;
}

export function getClientKey(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim() || "local";
  return req.headers.get("x-real-ip")?.trim() || "local";
}
