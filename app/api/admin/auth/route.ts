import { NextResponse } from "next/server";
import {
  checkRateLimit,
  createSessionToken,
  getClientKey,
  getEnvAdminConfig,
  isAdminConfigured,
  requireAuth,
  verifyPassword,
  verifyPlaintextConstantTime,
} from "@/lib/auth";
import { readAdminAccount } from "@/lib/db";

export async function GET(req: Request) {
  try {
    const status = await isAdminConfigured();
    const session = requireAuth(req);
    return NextResponse.json(
      {
        configured: status.configured,
        authenticated: Boolean(session),
        username: session?.username ?? null,
        ...(session ? { hasEnvOverride: status.hasEnvOverride } : {}),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to check admin status." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const action = String(body.action ?? "").trim();
    if (action === "logout") {
      return NextResponse.json({ success: true });
    }

    const clientKey = `admin-auth:${getClientKey(req)}`;
    if (!checkRateLimit(clientKey, 12, 10 * 60 * 1000)) {
      return NextResponse.json(
        { error: "Too many attempts. Please wait a few minutes and try again." },
        { status: 429 }
      );
    }

    if (action !== "login") {
      return NextResponse.json(
        { error: "Signup is disabled. Please sign in with the admin account." },
        { status: 403 }
      );
    }

    const username = String(body.username ?? "").trim();
    const password = typeof body.password === "string" ? body.password : "";

    if (!username || !password || username.length > 200 || password.length > 1024) {
      return NextResponse.json(
        { error: "Invalid Username or Password!" },
        { status: 401 }
      );
    }

    const envAdmin = getEnvAdminConfig();
    if (envAdmin) {
      const userOk = verifyPlaintextConstantTime(username, envAdmin.username);
      const passOk = verifyPlaintextConstantTime(password, envAdmin.password);
      if (!userOk || !passOk) {
        return NextResponse.json(
          { error: "Invalid Username or Password!" },
          { status: 401 }
        );
      }
      const token = createSessionToken(envAdmin.username);
      return NextResponse.json({ success: true, token, username: envAdmin.username });
    }

    const stored = await readAdminAccount();
    if (!stored) {
      return NextResponse.json(
        { error: "Admin account is not configured on the server." },
        { status: 500 }
      );
    }

    const userOk = verifyPlaintextConstantTime(username, stored.username);
    const passOk = verifyPassword(password, stored.salt, stored.passwordHash);
    if (!userOk || !passOk) {
      return NextResponse.json(
        { error: "Invalid Username or Password!" },
        { status: 401 }
      );
    }

    const token = createSessionToken(stored.username);
    return NextResponse.json({ success: true, token, username: stored.username });
  } catch {
    return NextResponse.json(
      { error: "Sign in is temporarily unavailable. Please try again." },
      { status: 500 }
    );
  }
}
