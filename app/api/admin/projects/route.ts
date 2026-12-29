import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import {
  readContent,
  readProjects,
  safeHttpUrl,
  writeContent,
  writeProjects,
} from "@/lib/db";
import { deleteMediaAsset, isStoredMediaUrl, storeMediaFile } from "@/lib/media";


const ALLOWED_IMAGE_EXT = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
  ["image/gif", ".gif"],
]);

const ALLOWED_VIDEO_EXT = new Map([
  ["video/mp4", ".mp4"],
  ["video/webm", ".webm"],
]);

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

function verifyMediaMagicBytes(buffer: Buffer, ext: string): boolean {
  if (buffer.length < 12) return false;
  if (ext === ".jpg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (ext === ".png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (ext === ".gif") {
    const sig = buffer.subarray(0, 6).toString("ascii");
    return sig === "GIF87a" || sig === "GIF89a";
  }
  if (ext === ".webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  if (ext === ".mp4") {
    return buffer.subarray(4, 8).toString("ascii") === "ftyp";
  }
  if (ext === ".webm") {
    return (
      buffer[0] === 0x1a &&
      buffer[1] === 0x45 &&
      buffer[2] === 0xdf &&
      buffer[3] === 0xa3
    );
  }
  return false;
}

async function saveUpload(
  file: File,
  allowedMap: Map<string, string>,
  maxBytes: number,
  label: string
): Promise<string> {
  if (file.size <= 0) {
    throw new Error(`Uploaded ${label} file is empty.`);
  }
  if (file.size > maxBytes) {
    throw new Error(
      `Uploaded ${label} exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB limit.`
    );
  }

  const ext = allowedMap.get(file.type);
  if (!ext) {
    throw new Error(`Unsupported ${label} format.`);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!verifyMediaMagicBytes(buffer, ext)) {
    throw new Error(`Uploaded ${label} content does not match its declared format.`);
  }

  return storeMediaFile({
    buffer,
    filename: file.name || `${label}${ext}`,
    contentType: file.type,
    kind: "upload",
    ext,
  });
}

function parseTags(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
    )
  ).slice(0, 20);
}

export async function GET(req: Request) {
  if (!requireAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const projects = await readProjects();
    return NextResponse.json(projects, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to load projects." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!requireAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const stagedUploads: string[] = [];
  try {
    const form = await req.formData();
    const action = String(form.get("action") ?? "").trim();
    if (!["add", "edit", "delete"].includes(action)) {
      return NextResponse.json({ error: "Unknown action." }, { status: 400 });
    }

    const projects = await readProjects();
    const content = await readContent(projects);
    const id =
      action === "add"
        ? crypto.randomBytes(12).toString("hex")
        : String(form.get("id") ?? "").trim();

    if (action === "delete") {
      const idx = projects.findIndex((p) => p.id === id);
      if (idx === -1) {
        return NextResponse.json({ error: "Project not found." }, { status: 404 });
      }
      const [removed] = projects.splice(idx, 1);
      await writeProjects(projects);

      const nextFeatured = content.settings.featuredIds.filter((fid) => fid !== id);
      if (nextFeatured.length !== content.settings.featuredIds.length) {
        content.settings.featuredIds = nextFeatured;
        await writeContent(content);
      }

      if (removed.image) await deleteMediaAsset(removed.image);
      if (removed.video) await deleteMediaAsset(removed.video);

      return NextResponse.json({ success: true });
    }

    const name = String(form.get("name") ?? "").trim().slice(0, 200);
    const title = String(form.get("title") ?? "").trim().slice(0, 200);
    const description = String(form.get("description") ?? "").trim().slice(0, 10000);
    const rawLink = String(form.get("link") ?? "").trim();
    const link = rawLink ? safeHttpUrl(rawLink) : "";
    const tags = parseTags(String(form.get("tags") ?? ""));
    const categoryId = String(form.get("categoryId") ?? "").trim().slice(0, 100);
    const showOnHome = String(form.get("showOnHome") ?? "") === "true";

    if (!name || !title || !description) {
      return NextResponse.json(
        { error: "Name, title, and description are required." },
        { status: 400 }
      );
    }
    if (rawLink && !link) {
      return NextResponse.json(
        { error: "Use a valid http:// or https:// project link." },
        { status: 400 }
      );
    }
    if (categoryId && !content.categories.some((c) => c.id === categoryId)) {
      return NextResponse.json({ error: "Select an existing category." }, { status: 400 });
    }

    const idx = projects.findIndex((p) => p.id === id);
    if (action === "edit" && idx === -1) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }
    const existing = idx >= 0 ? projects[idx] : null;

    let imageUrl = existing?.image ?? "";
    let videoUrl = existing?.video ?? "";
    const removeVideo = String(form.get("removeVideo") ?? "") === "true";
    const removeImage = String(form.get("removeImage") ?? "") === "true";

    if (removeImage) imageUrl = "";
    if (removeVideo) videoUrl = "";

    const imageFile = form.get("image");
    if (imageFile instanceof File && imageFile.size > 0) {
      const saved = await saveUpload(imageFile, ALLOWED_IMAGE_EXT, MAX_IMAGE_BYTES, "image");
      stagedUploads.push(saved);
      imageUrl = saved;
    }

    const videoFile = form.get("video");
    if (videoFile instanceof File && videoFile.size > 0) {
      const saved = await saveUpload(videoFile, ALLOWED_VIDEO_EXT, MAX_VIDEO_BYTES, "video");
      stagedUploads.push(saved);
      videoUrl = saved;
    }

    if (!imageUrl && !videoUrl) {
      for (const temp of stagedUploads) {
        await deleteMediaAsset(temp);
      }
      return NextResponse.json(
        { error: "Upload at least an image or a video." },
        { status: 400 }
      );
    }

    const nextProject = {
      id,
      name,
      title,
      description,
      link,
      tags,
      categoryId,
      image: imageUrl,
      video: videoUrl,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };

    const oldMediaToRemove: string[] = [];
    if (existing?.image && existing.image !== imageUrl) oldMediaToRemove.push(existing.image);
    if (existing?.video && existing.video !== videoUrl) oldMediaToRemove.push(existing.video);

    if (action === "add") {
      projects.push(nextProject);
    } else {
      projects[idx] = nextProject;
    }
    await writeProjects(projects);

    const featuredSet = new Set(content.settings.featuredIds);
    if (showOnHome) featuredSet.add(id);
    else featuredSet.delete(id);
    content.settings.featuredIds = Array.from(featuredSet);
    await writeContent(content);

    for (const oldPath of oldMediaToRemove) {
      if (isStoredMediaUrl(oldPath)) {
        await deleteMediaAsset(oldPath);
      }
    }

    return NextResponse.json({ success: true, project: nextProject });
  } catch (err) {
    for (const temp of stagedUploads) {
      await deleteMediaAsset(temp);
    }
    const msg = err instanceof Error ? err.message : "Unable to save project.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
