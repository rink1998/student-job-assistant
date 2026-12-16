import type { ResumeFileKind } from "@/types/resume";

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;
export const MAX_RESUME_TEXT_CHARS = 60_000;

const PDF_MIME = "application/pdf";
const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const ALLOWED_EXTENSIONS = new Set(["pdf", "docx"]);

export type ValidatedResumeFile = {
  kind: ResumeFileKind;
  fileName: string;
  mimeType: string;
};

export function getExtension(fileName: string): string {
  const parts = fileName.toLowerCase().split(".");
  return parts.length > 1 ? (parts.at(-1) ?? "") : "";
}

export function validateResumeUpload(file: File): ValidatedResumeFile {
  if (!file || !(file instanceof File)) {
    throw new ResumeValidationError("Please choose a resume file to upload.");
  }

  if (file.size <= 0) {
    throw new ResumeValidationError("The uploaded file is empty.");
  }

  if (file.size > MAX_RESUME_BYTES) {
    throw new ResumeValidationError(
      "Resume must be 5 MB or smaller. Compress the file and try again.",
    );
  }

  const extension = getExtension(file.name);
  if (!ALLOWED_EXTENSIONS.has(extension)) {
    throw new ResumeValidationError(
      "Only PDF and DOCX resumes are supported.",
    );
  }

  const mime = file.type || "";
  const kind = extension as ResumeFileKind;

  if (kind === "pdf" && mime && mime !== PDF_MIME && mime !== "application/x-pdf") {
    // Some browsers send empty or octet-stream; extension remains authoritative.
    if (mime !== "application/octet-stream") {
      throw new ResumeValidationError(
        "The file does not look like a valid PDF. Please upload a .pdf resume.",
      );
    }
  }

  if (kind === "docx" && mime && mime !== DOCX_MIME && mime !== "application/octet-stream") {
    throw new ResumeValidationError(
      "The file does not look like a valid DOCX. Please upload a .docx resume.",
    );
  }

  return {
    kind,
    fileName: file.name.replace(/[^\w.\- ()[\]]+/g, "_").slice(0, 120),
    mimeType: mime || (kind === "pdf" ? PDF_MIME : DOCX_MIME),
  };
}

export function clampResumeText(text: string): string {
  const normalised = text.replace(/\u0000/g, "").trim();
  if (normalised.length > MAX_RESUME_TEXT_CHARS) {
    return normalised.slice(0, MAX_RESUME_TEXT_CHARS);
  }
  return normalised;
}

export class ResumeValidationError extends Error {
  readonly status = 400;

  constructor(message: string) {
    super(message);
    this.name = "ResumeValidationError";
  }
}
