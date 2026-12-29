import crypto from "crypto";
import { NextResponse } from "next/server";
import { readMessages, writeMessages } from "@/lib/db";
import { checkRateLimit, getClientKey } from "@/lib/auth";


const MAX_MESSAGES = 500;

function cleanText(raw: unknown, maxLen: number): string {
  return String(raw ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}

export async function POST(req: Request) {
  try {
    if (!checkRateLimit(`contact:${getClientKey(req)}`, 10, 10 * 60 * 1000)) {
      return NextResponse.json(
        { error: "Too many submissions. Please wait a few minutes and try again." },
        { status: 429 }
      );
    }

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const firstName = cleanText(body.firstName, 100);
    const lastName = cleanText(body.lastName, 100);
    const email = cleanText(body.email, 254);
    const phone = cleanText(body.phone, 50);
    const message = cleanText(body.message, 10000);

    if (!firstName || !lastName || !message) {
      return NextResponse.json(
        { error: "Please complete all required fields before submitting." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const existing = await readMessages();
    existing.push({
      id: crypto.randomBytes(12).toString("hex"),
      firstName,
      lastName,
      email,
      phone,
      message,
      status: "new",
      createdAt: new Date().toISOString(),
    });
    const trimmed =
      existing.length > MAX_MESSAGES
        ? existing.slice(existing.length - MAX_MESSAGES)
        : existing;
    await writeMessages(trimmed);

    return NextResponse.json({
      success: true,
      message: "Thank you! Your message has been received.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to send your message right now. Please try again." },
      { status: 500 }
    );
  }
}
