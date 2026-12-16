import { NextResponse } from "next/server";
import { analyseResumeAgainstJob } from "@/lib/resume/ai-service";
import {
  clampResumeText,
  MAX_RESUME_TEXT_CHARS,
  ResumeValidationError,
} from "@/lib/resume/validate";
import { DEMO_JOBS } from "@/lib/mock-jobs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      resumeText?: unknown;
      jobId?: unknown;
      generateDocuments?: unknown;
    };

    if (typeof body.resumeText !== "string" || typeof body.jobId !== "string") {
      throw new ResumeValidationError(
        "resumeText and jobId are required for analysis.",
      );
    }

    if (!DEMO_JOBS.some((job) => job.id === body.jobId)) {
      throw new ResumeValidationError("Choose a valid demo job listing.");
    }

    const resumeText = clampResumeText(body.resumeText);
    if (resumeText.length < 40) {
      throw new ResumeValidationError("Resume text is too short to analyse.");
    }
    if (resumeText.length > MAX_RESUME_TEXT_CHARS) {
      throw new ResumeValidationError("Resume text exceeds the allowed size.");
    }

    const result = await analyseResumeAgainstJob({
      resumeText,
      jobId: body.jobId,
      generateDocuments: body.generateDocuments !== false,
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ResumeValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("[resume/analyze] failed", error instanceof Error ? error.name : "unknown");
    return NextResponse.json(
      { error: "Resume analysis failed. Please try again." },
      { status: 500 },
    );
  }
}
