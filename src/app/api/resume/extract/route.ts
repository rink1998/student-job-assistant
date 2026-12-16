import { NextResponse } from "next/server";
import { extractResumeText } from "@/lib/resume/extract";
import {
  ResumeValidationError,
  validateResumeUpload,
} from "@/lib/resume/validate";

/**
 * Accepts a resume upload, extracts text in memory, and discards the file bytes.
 * Nothing is written under /public or durable storage.
 */
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Upload a PDF or DOCX resume using the file field." },
        { status: 400 },
      );
    }

    const meta = validateResumeUpload(file);
    const buffer = await file.arrayBuffer();
    const extracted = await extractResumeText(buffer, meta);

    return NextResponse.json({
      fileName: extracted.fileName,
      fileKind: extracted.fileKind,
      characterCount: extracted.characterCount,
      text: extracted.text,
      stored: false,
      note: "Original file bytes were processed in memory and not saved.",
    });
  } catch (error) {
    if (error instanceof ResumeValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("[resume/extract] failed", error instanceof Error ? error.name : "unknown");
    return NextResponse.json(
      { error: "Resume extraction failed. Please try another PDF or DOCX file." },
      { status: 500 },
    );
  }
}
