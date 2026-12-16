import * as mammoth from "mammoth";
import { extractText } from "unpdf";
import {
  clampResumeText,
  ResumeValidationError,
  type ValidatedResumeFile,
} from "@/lib/resume/validate";
import type { ExtractedResume } from "@/types/resume";

/**
 * Extract plain text from an uploaded resume in memory.
 * The original file bytes are never written to disk or public storage.
 */
export async function extractResumeText(
  buffer: ArrayBuffer,
  meta: ValidatedResumeFile,
): Promise<ExtractedResume> {
  let text = "";

  try {
    if (meta.kind === "pdf") {
      const bytes = new Uint8Array(buffer);
      const result = await extractText(bytes, { mergePages: true });
      text = result.text;
    } else {
      const result = await mammoth.extractRawText({
        buffer: Buffer.from(buffer),
      });
      text = result.value ?? "";
    }
  } catch (error) {
    if (error instanceof ResumeValidationError) throw error;
    throw new ResumeValidationError(
      `We couldn’t read that ${meta.kind.toUpperCase()} file. Try exporting a fresh copy and uploading again.`,
    );
  }

  const cleaned = clampResumeText(text);
  if (cleaned.length < 40) {
    throw new ResumeValidationError(
      "We couldn’t extract enough readable text. Use a text-based PDF or DOCX (not a scanned image-only file).",
    );
  }

  return {
    fileName: meta.fileName,
    fileKind: meta.kind,
    characterCount: cleaned.length,
    text: cleaned,
  };
}
