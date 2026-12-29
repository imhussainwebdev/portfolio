import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { readMessages, writeMessages } from "@/lib/db";


export async function GET(req: Request) {
  if (!requireAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const messages = await readMessages();
    return NextResponse.json(messages, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to load messages." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!requireAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const action = String(body.action ?? "").trim();
    const id = String(body.id ?? "").trim();
    if (!id || !["delete", "status"].includes(action)) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const messages = await readMessages();
    const idx = messages.findIndex((m) => m.id === id);
    if (idx === -1) {
      return NextResponse.json({ error: "Message not found." }, { status: 404 });
    }

    if (action === "delete") {
      messages.splice(idx, 1);
    } else {
      const status = String(body.status ?? "").trim();
      if (!["new", "read", "replied"].includes(status)) {
        return NextResponse.json({ error: "Invalid message status." }, { status: 400 });
      }
      messages[idx] = {
        ...messages[idx],
        status: status as "new" | "read" | "replied",
        updatedAt: new Date().toISOString(),
      };
    }

    await writeMessages(messages);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Unable to update message." }, { status: 500 });
  }
}
