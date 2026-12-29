import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { readContent, writeContent } from "@/lib/db";
import { deleteMediaAsset, storeMediaFile } from "@/lib/media";

const MAX_PDF_BYTES = 10 * 1024 * 1024;

export async function POST(req: Request) {
  if (!requireAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const form = await req.formData();
    const file = form.get("pdf");
    if (!(file instanceof File) || file.size <= 0) {
      return NextResponse.json({ error: "Please select a PDF file." }, { status: 400 });
    }
    if (file.size > MAX_PDF_BYTES) {
      return NextResponse.json(
        { error: "PDF file exceeds the 10 MB limit." },
        { status: 400 }
      );
    }
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json(
        { error: "Only PDF files are allowed." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    // Basic PDF magic byte verification (%PDF-)
    if (buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
      return NextResponse.json(
        { error: "The uploaded file is not a valid PDF document." },
        { status: 400 }
      );
    }

    const downloadLabel = String(form.get("downloadName") ?? file.name)
      .trim()
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(0, 140);
    const finalName = downloadLabel.endsWith(".pdf")
      ? downloadLabel
      : `${downloadLabel || "Hussain_Ahmed_CV"}.pdf`;

    const storedUrl = await storeMediaFile({
      buffer,
      filename: finalName,
      contentType: "application/pdf",
      kind: "cv",
      ext: ".pdf",
    });

    const content = await readContent();
    const previousUrl = content.settings.cvPdfUrl;

    content.settings.cvPdfUrl = storedUrl;
    content.settings.cvDownloadName = finalName;

    await writeContent(content);

    if (
      previousUrl &&
      previousUrl !== storedUrl &&
      (previousUrl.startsWith("/api/media/") || previousUrl.startsWith("/cv/"))
    ) {
      await deleteMediaAsset(previousUrl);
    }

    return NextResponse.json({
      success: true,
      cvPdfUrl: content.settings.cvPdfUrl,
      cvDownloadName: content.settings.cvDownloadName,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to upload CV PDF right now." },
      { status: 500 }
    );
  }
}
