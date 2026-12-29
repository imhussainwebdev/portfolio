import "server-only";
import crypto from "crypto";
import fs from "fs/promises";
import { ObjectId } from "mongodb";
import { getMediaBucket, isMongoConfigured } from "@/lib/mongo";
import {
  CV_DIR,
  UPLOADS_DIR,
  removePublicAsset,
  resolveConfinedPath,
} from "@/lib/db";

const MEDIA_PREFIX = "/api/media/";
const OBJECT_ID_RE = /^[a-f0-9]{24}$/i;

export async function storeMediaFile(params: {
  buffer: Buffer;
  filename: string;
  contentType: string;
  kind: "upload" | "cv";
  ext: string;
}): Promise<string> {
  const { buffer, filename, contentType, kind, ext } = params;
  const safeName =
    filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) ||
    `${kind}${ext}`;

  if (isMongoConfigured()) {
    const bucket = await getMediaBucket();
    const uploadStream = bucket.openUploadStream(safeName, {
      contentType,
      metadata: {
        kind,
        originalName: safeName,
        contentType,
        uploadedAt: new Date().toISOString(),
      },
    });

    const id = await new Promise<ObjectId>((resolve, reject) => {
      uploadStream.once("error", reject);
      uploadStream.once("finish", () => resolve(uploadStream.id as ObjectId));
      uploadStream.end(buffer);
    });

    return `${MEDIA_PREFIX}${id.toHexString()}`;
  }

  // Local disk fallback when MONGODB_URI is not configured
  const targetDir = kind === "cv" ? CV_DIR : UPLOADS_DIR;
  const urlPrefix = kind === "cv" ? "/cv/" : "/uploads/";
  await fs.mkdir(targetDir, { recursive: true });
  const fileName = `${kind === "cv" ? "cv_" : ""}${Date.now()}_${crypto.randomBytes(6).toString("hex")}${ext}`;
  const target = resolveConfinedPath(targetDir, fileName);
  if (!target) {
    throw new Error("Invalid upload destination path.");
  }
  await fs.writeFile(target, buffer);
  return `${urlPrefix}${fileName}`;
}

export async function deleteMediaAsset(urlPath: string): Promise<void> {
  if (!urlPath) return;

  if (urlPath.startsWith(MEDIA_PREFIX)) {
    const id = urlPath.slice(MEDIA_PREFIX.length);
    if (!OBJECT_ID_RE.test(id) || !isMongoConfigured()) return;
    try {
      const bucket = await getMediaBucket();
      await bucket.delete(new ObjectId(id));
    } catch {
      // Ignore missing GridFS entries during cleanup.
    }
    return;
  }

  if (urlPath.startsWith("/uploads/")) {
    await removePublicAsset(urlPath, UPLOADS_DIR, "/uploads/");
    return;
  }

  if (urlPath.startsWith("/cv/")) {
    await removePublicAsset(urlPath, CV_DIR, "/cv/");
  }
}

export function isStoredMediaUrl(urlPath: string): boolean {
  return (
    urlPath.startsWith(MEDIA_PREFIX) ||
    urlPath.startsWith("/uploads/") ||
    urlPath.startsWith("/cv/")
  );
}
