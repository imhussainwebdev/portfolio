import { NextResponse } from "next/server";
import { readPortfolioStore } from "@/lib/db";


export async function GET() {
  try {
    const store = await readPortfolioStore();
    return NextResponse.json(store, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load portfolio content." },
      { status: 500 }
    );
  }
}
