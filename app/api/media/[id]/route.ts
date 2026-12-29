import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { getMediaBucket, isMongoConfigured } from "@/lib/mongo";

const OBJECT_ID_RE = /^[a-f0-9]{24}$/i;

const ALLOWED_MEDIA_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "application/pdf",
]);

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "Media store unavailable." }, { status: 404 });
  }

  try {
    const { id } = await context.params;
    if (!id || !OBJECT_ID_RE.test(id)) {
      return NextResponse.json({ error: "Invalid media ID." }, { status: 400 });
    }

    const objectId = new ObjectId(id);
    const bucket = await getMediaBucket();
    const fileDoc = await bucket.find({ _id: objectId }).next();
    if (!fileDoc) {
      return NextResponse.json({ error: "File not found." }, { status: 404 });
    }

    const rawType =
      (typeof fileDoc.contentType === "string" && fileDoc.contentType) ||
      (typeof fileDoc.metadata?.contentType === "string" &&
        fileDoc.metadata.contentType) ||
      "application/octet-stream";

    const isAllowed = ALLOWED_MEDIA_TYPES.has(rawType);
    const contentType = isAllowed ? rawType : "application/octet-stream";
    const safeFileName = String(fileDoc.filename || "file")
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(0, 120);

    const downloadStream = bucket.openDownloadStream(objectId);
    const webStream = new ReadableStream<Uint8Array>({
      start(controller) {
        downloadStream.on("data", (chunk: Buffer) => {
          controller.enqueue(new Uint8Array(chunk));
        });
        downloadStream.on("end", () => {
          controller.close();
        });
        downloadStream.on("error", (err) => {
          controller.error(err);
        });
      },
      cancel() {
        downloadStream.destroy();
      },
    });

    return new NextResponse(webStream, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(fileDoc.length),
        "Content-Disposition": `${isAllowed ? "inline" : "attachment"}; filename="${safeFileName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Unable to load media file." }, { status: 500 });
  }
}
