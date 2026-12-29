import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { mergeSettings, readContent, readProjects, writeContent } from "@/lib/db";


export async function GET(req: Request) {
  if (!requireAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const content = await readContent();
    return NextResponse.json(content, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to load content." }, { status: 500 });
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
    const projects = await readProjects();
    const content = await readContent(projects);

    if (action === "category_add" || action === "category_edit") {
      const name = String(body.name ?? "").trim().slice(0, 100);
      if (!name) {
        return NextResponse.json({ error: "Category name is required." }, { status: 400 });
      }
      const id =
        action === "category_add"
          ? crypto.randomBytes(12).toString("hex")
          : String(body.id ?? "").trim();

      const dup = content.categories.find(
        (c) => c.id !== id && c.name.toLowerCase() === name.toLowerCase()
      );
      if (dup) {
        return NextResponse.json(
          { error: "A category with this name already exists." },
          { status: 409 }
        );
      }

      if (action === "category_add") {
        content.categories.push({ id, name });
      } else {
        const idx = content.categories.findIndex((c) => c.id === id);
        if (idx === -1) {
          return NextResponse.json({ error: "Category not found." }, { status: 404 });
        }
        content.categories[idx] = { id, name };
      }

      await writeContent(content);
      return NextResponse.json({ success: true, categories: content.categories });
    }

    if (action === "category_delete") {
      const id = String(body.id ?? "").trim();
      const idx = content.categories.findIndex((c) => c.id === id);
      if (idx === -1) {
        return NextResponse.json({ error: "Category not found." }, { status: 404 });
      }
      if (projects.some((p) => p.categoryId === id)) {
        return NextResponse.json(
          { error: "Move projects to another category before deleting this category." },
          { status: 409 }
        );
      }
      content.categories.splice(idx, 1);
      await writeContent(content);
      return NextResponse.json({ success: true, categories: content.categories });
    }

    if (action === "settings_save") {
      const homeTitle = String(body.homeTitle ?? "").trim().slice(0, 200);
      const homeDescription = String(body.homeDescription ?? "").trim().slice(0, 500);
      const portfolioIntro = String(body.portfolioIntro ?? "").trim().slice(0, 500);
      const rawFeatured = Array.isArray(body.featuredIds) ? body.featuredIds : [];

      if (!homeTitle || !homeDescription || !portfolioIntro) {
        return NextResponse.json(
          { error: "All website text fields are required." },
          { status: 400 }
        );
      }

      const validIds = new Set(projects.map((p) => p.id));
      const featuredIds = Array.from(
        new Set(
          rawFeatured
            .map((v) => String(v).trim())
            .filter((id) => validIds.has(id))
        )
      );

      content.settings = mergeSettings(
        {
          ...content.settings,
          homeTitle,
          homeDescription,
          portfolioIntro,
          featuredIds,
        },
        projects
      );
      await writeContent(content);
      return NextResponse.json({ success: true, settings: content.settings });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Unable to save content." }, { status: 500 });
  }
}
