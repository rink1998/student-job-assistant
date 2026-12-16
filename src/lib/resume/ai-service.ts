import { getJobById } from "@/lib/mock-jobs";
import { analyseResumeLocally } from "@/lib/resume/local-analysis";
import {
  computeOverlapScore,
  explainOverlapScore,
} from "@/lib/resume/skill-match";
import type { Job } from "@/types";
import type {
  AiProviderStatus,
  AnalyzeResumeRequest,
  DocumentsSource,
  GeneratedDocuments,
  JobSummaryForAi,
  ResumeAnalysisResult,
  ResumeComparison,
  ResumeProfile,
} from "@/types/resume";

/** Project defaults — Groq OpenAI-compatible API. Overridable via env. */
const DEFAULT_BASE_URL = "https://api.groq.com/openai/v1";
const DEFAULT_MODEL = "openai/gpt-oss-20b";

/** Minimum draft length so empty or stub replies are rejected and retried. */
const MIN_RESUME_CHARS = 280;
const MIN_COVER_CHARS = 180;

type AiConfig = {
  apiKey: string;
  baseUrl: string;
  model: string;
};

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/$/, "");
}

function resolveProviderLabel(baseUrl: string): AiProviderStatus["provider"] {
  if (/api\.groq\.com/i.test(baseUrl)) return "groq";
  return "openai-compatible";
}

/**
 * Single server-side config reader for the resume AI provider.
 * There is no OpenAI SDK client — requests use fetch() with this config only.
 */
export function readAiConfig(): AiConfig | null {
  const apiKey =
    process.env.OPENAI_API_KEY?.trim() ||
    process.env.RESUME_AI_API_KEY?.trim() ||
    "";
  if (!apiKey) return null;

  let baseUrl = normalizeBaseUrl(
    process.env.OPENAI_BASE_URL?.trim() || DEFAULT_BASE_URL,
  );
  const model =
    process.env.OPENAI_MODEL?.trim() ||
    process.env.RESUME_AI_MODEL?.trim() ||
    DEFAULT_MODEL;

  // Groq keys (gsk_…) must never be sent to api.openai.com.
  if (apiKey.startsWith("gsk_") && /api\.openai\.com/i.test(baseUrl)) {
    baseUrl = DEFAULT_BASE_URL;
  }

  return { apiKey, baseUrl, model };
}

/** Safe diagnostics for tests — never includes the API key. */
export function getAiRequestTarget(): {
  configured: boolean;
  baseUrl: string | null;
  model: string | null;
  chatCompletionsUrl: string | null;
  provider: AiProviderStatus["provider"];
} {
  const config = readAiConfig();
  if (!config) {
    return {
      configured: false,
      baseUrl: null,
      model: null,
      chatCompletionsUrl: null,
      provider: null,
    };
  }
  return {
    configured: true,
    baseUrl: config.baseUrl,
    model: config.model,
    chatCompletionsUrl: `${config.baseUrl}/chat/completions`,
    provider: resolveProviderLabel(config.baseUrl),
  };
}

/**
 * Customer-facing setup status. Provider / model / endpoint stay off this
 * message — those belong in developer diagnostics only.
 */
export function getAiProviderStatus(): AiProviderStatus {
  const config = readAiConfig();
  if (!config) {
    return {
      configured: false,
      provider: null,
      model: null,
      baseUrl: null,
      message:
        "AI is not configured. You can still run local rule-based analysis and edit template drafts. Ask your developer to add an AI API key in .env.local and restart the server.",
    };
  }

  const provider = resolveProviderLabel(config.baseUrl);
  return {
    configured: true,
    provider,
    model: config.model,
    baseUrl: config.baseUrl,
    message:
      "AI is ready. Resume text is sent only for this analysis request and is not stored by Student Job Assistant.",
  };
}

function toJobSummary(job: Job): JobSummaryForAi {
  return {
    id: job.id,
    title: job.title,
    company: job.company,
    location: job.location,
    suburb: job.suburb,
    employmentType: job.employmentType,
    category: job.category,
    hourlyPay: job.hourlyPay,
    description: job.description,
    skills: job.skills,
    experienceLevel: job.experienceLevel,
  };
}

function buildPrompt(
  resumeText: string,
  job: Job,
  generateDocuments: boolean,
  attempt: number,
) {
  const summary = toJobSummary(job);
  const documentRules = generateDocuments
    ? [
        "documents is REQUIRED and must be a non-null object.",
        `documents.tailoredResume must be a complete plain-text resume draft (≥${MIN_RESUME_CHARS} characters) with clear section headings such as PROFESSIONAL SUMMARY, KEY SKILLS, EXPERIENCE, EDUCATION, QUALIFICATIONS.`,
        `documents.coverLetter must be a complete plain-text cover letter (≥${MIN_COVER_CHARS} characters) including greeting, 2–3 body paragraphs, and closing.`,
        "Do not invent employers, degrees, or achievements absent from the resume. Prefer truthful rephrasing and clear gaps over fabrication.",
        "Never leave documents null, empty, or as a one-line stub when generateDocuments is true.",
      ]
    : ["Set documents to null."];

  const retryHint =
    attempt > 1
      ? [
          "",
          "RETRY: Your previous reply was incomplete or invalid JSON. Return one complete JSON object only, with both draft documents fully filled.",
        ]
      : [];

  return [
    "You are a careers assistant for international students seeking casual/part-time work in Australia.",
    "Analyse the resume against the demo job. Do not invent employers, degrees, or achievements that are not supported by the resume text.",
    "Respond with JSON only matching this TypeScript shape:",
    '{ "profile": { "skills": string[], "education": string[], "experience": string[], "qualifications": string[], "summary": string }, "comparison": { "matchedSkills": string[], "missingSkills": string[], "partialSkills": { "skill": string, "status": "partial", "note"?: string }[], "overlapScore": number, "recommendations": string[], "improvementSuggestions": string[] }, "documents": { "tailoredResume": string, "coverLetter": string } | null }',
    "overlapScore must be an integer 0-100.",
    ...documentRules,
    ...retryHint,
    "",
    "JOB (demo listing):",
    JSON.stringify(summary),
    "",
    "RESUME TEXT:",
    resumeText.slice(0, 14000),
  ].join("\n");
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

export function documentsAreComplete(
  documents: GeneratedDocuments | null | undefined,
): documents is GeneratedDocuments {
  if (!documents) return false;
  const resume = documents.tailoredResume?.trim() ?? "";
  const cover = documents.coverLetter?.trim() ?? "";
  if (resume.length < MIN_RESUME_CHARS || cover.length < MIN_COVER_CHARS) {
    return false;
  }
  // Reject obvious stubs that omit usable structure.
  const hasResumeStructure =
    /summary|skills|experience|education/i.test(resume) ||
    resume.split("\n").filter((line) => line.trim()).length >= 8;
  const hasCoverStructure =
    /dear|hiring|regards|sincerely|apply|application/i.test(cover) ||
    cover.split("\n").filter((line) => line.trim()).length >= 5;
  return hasResumeStructure && hasCoverStructure;
}

function enrichComparison(
  comparison: Omit<ResumeComparison, "scoreExplanation"> & {
    scoreExplanation?: string;
  },
  jobSkillCount: number,
): ResumeComparison {
  const scoreExplanation =
    comparison.scoreExplanation?.trim() ||
    explainOverlapScore(
      comparison.matchedSkills.length,
      comparison.partialSkills.length,
      jobSkillCount,
      comparison.overlapScore,
    );

  // Prefer deterministic local scoring when AI score drifts oddly, but keep
  // model score when it is already consistent with the disclosed formula.
  const localScore = computeOverlapScore(
    comparison.matchedSkills.length,
    comparison.partialSkills.length,
    jobSkillCount,
  );
  const overlapScore =
    Math.abs(comparison.overlapScore - localScore) <= 15
      ? comparison.overlapScore
      : localScore;

  return {
    ...comparison,
    overlapScore,
    scoreExplanation:
      Math.abs(comparison.overlapScore - localScore) <= 15
        ? scoreExplanation
        : explainOverlapScore(
            comparison.matchedSkills.length,
            comparison.partialSkills.length,
            jobSkillCount,
            overlapScore,
          ),
  };
}

function parseAiPayload(
  raw: unknown,
  generateDocuments: boolean,
  jobSkillCount: number,
  options?: { requireCompleteDocuments?: boolean },
): Omit<ResumeAnalysisResult, "source" | "message" | "documentsSource"> {
  if (!raw || typeof raw !== "object") {
    throw new Error("AI returned an unexpected payload.");
  }

  const data = raw as Record<string, unknown>;
  const profileRaw = data.profile as Record<string, unknown> | undefined;
  const comparisonRaw = data.comparison as Record<string, unknown> | undefined;

  if (!profileRaw || !comparisonRaw) {
    throw new Error("AI response missing profile or comparison.");
  }

  const profile: ResumeProfile = {
    skills: isStringArray(profileRaw.skills) ? profileRaw.skills : [],
    education: isStringArray(profileRaw.education) ? profileRaw.education : [],
    experience: isStringArray(profileRaw.experience)
      ? profileRaw.experience
      : [],
    qualifications: isStringArray(profileRaw.qualifications)
      ? profileRaw.qualifications
      : [],
    summary:
      typeof profileRaw.summary === "string"
        ? profileRaw.summary
        : "AI summary unavailable.",
  };

  const partialSkills = Array.isArray(comparisonRaw.partialSkills)
    ? comparisonRaw.partialSkills
        .map((item) => {
          if (!item || typeof item !== "object") return null;
          const row = item as Record<string, unknown>;
          if (typeof row.skill !== "string") return null;
          return {
            skill: row.skill,
            status: "partial" as const,
            note: typeof row.note === "string" ? row.note : undefined,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null)
    : [];

  const comparison = enrichComparison(
    {
      matchedSkills: isStringArray(comparisonRaw.matchedSkills)
        ? comparisonRaw.matchedSkills
        : [],
      missingSkills: isStringArray(comparisonRaw.missingSkills)
        ? comparisonRaw.missingSkills
        : [],
      partialSkills,
      overlapScore:
        typeof comparisonRaw.overlapScore === "number"
          ? Math.max(0, Math.min(100, Math.round(comparisonRaw.overlapScore)))
          : 0,
      recommendations: isStringArray(comparisonRaw.recommendations)
        ? comparisonRaw.recommendations
        : [],
      improvementSuggestions: isStringArray(
        comparisonRaw.improvementSuggestions,
      )
        ? comparisonRaw.improvementSuggestions
        : [],
    },
    jobSkillCount,
  );

  let documents: GeneratedDocuments | null = null;
  if (generateDocuments && data.documents && typeof data.documents === "object") {
    const docs = data.documents as Record<string, unknown>;
    if (
      typeof docs.tailoredResume === "string" &&
      typeof docs.coverLetter === "string"
    ) {
      documents = {
        tailoredResume: docs.tailoredResume,
        coverLetter: docs.coverLetter,
      };
    }
  }

  const requireComplete = options?.requireCompleteDocuments ?? true;
  if (generateDocuments && requireComplete && !documentsAreComplete(documents)) {
    throw new Error(
      "AI response omitted complete resume/cover drafts (validation failed).",
    );
  }

  if (!generateDocuments) {
    documents = null;
  }

  return { profile, comparison, documents };
}

function extractJsonObject(content: string): unknown {
  const trimmed = content.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("AI provider returned non-JSON content.");
  }
}

async function callChatCompletions(
  config: AiConfig,
  resumeText: string,
  job: Job,
  generateDocuments: boolean,
  attempt: number,
): Promise<string> {
  const endpoint = `${config.baseUrl}/chat/completions`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: config.model,
      temperature: attempt === 1 ? 0.15 : 0.05,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You output strict JSON only for resume analysis. Never claim false credentials. Never wrap JSON in markdown. When drafts are requested, both tailoredResume and coverLetter must be complete editable documents.",
        },
        {
          role: "user",
          content: buildPrompt(resumeText, job, generateDocuments, attempt),
        },
      ],
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    const safeDetail = detail
      .replaceAll(config.apiKey, "[redacted]")
      .slice(0, 180);
    throw new Error(
      `AI provider error (${response.status}) at ${config.baseUrl}. ${safeDetail}`,
    );
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = payload.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("AI provider returned an empty response.");
  }
  return content;
}

function shouldRetryAiError(message: string): boolean {
  return /json_validate_failed|Failed to generate JSON|non-JSON|unexpected payload|missing profile|omitted complete|validation failed|empty response|Rate limit|429/i.test(
    message,
  );
}

function retryDelayMs(message: string, attempt: number): number {
  if (/Rate limit|429/i.test(message)) {
    return 1500 * attempt;
  }
  return 250 * attempt;
}

async function analyseWithAi(
  resumeText: string,
  job: Job,
  generateDocuments: boolean,
  config: AiConfig,
): Promise<ResumeAnalysisResult> {
  const maxAttempts = 3;
  let lastError: Error | null = null;
  let parsed: Omit<
    ResumeAnalysisResult,
    "source" | "message" | "documentsSource"
  > | null = null;
  let usedLocalTemplates = false;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const content = await callChatCompletions(
        config,
        resumeText,
        job,
        generateDocuments,
        attempt,
      );
      const requireComplete = !(
        generateDocuments && attempt === maxAttempts
      );
      parsed = parseAiPayload(
        extractJsonObject(content),
        generateDocuments,
        job.skills.length,
        { requireCompleteDocuments: requireComplete },
      );

      if (
        generateDocuments &&
        !documentsAreComplete(parsed.documents)
      ) {
        // Final attempt still incomplete — keep AI analysis, disclose local drafts.
        const local = analyseResumeLocally(resumeText, job, {
          includeDocuments: true,
        });
        parsed = {
          ...parsed,
          documents: local.documents,
        };
        usedLocalTemplates = true;
      }

      lastError = null;
      break;
    } catch (error) {
      lastError =
        error instanceof Error ? error : new Error("Unknown AI failure.");
      if (attempt < maxAttempts && shouldRetryAiError(lastError.message)) {
        await new Promise((resolve) =>
          setTimeout(resolve, retryDelayMs(lastError!.message, attempt)),
        );
        continue;
      }
      throw lastError;
    }
  }

  if (!parsed) {
    throw lastError ?? new Error("AI analysis failed after retries.");
  }

  const provider = resolveProviderLabel(config.baseUrl);
  // Diagnostics-only detail (shown under Developer diagnostics, not the banner).
  let message = `Analysis generated by ${provider} (${config.model}) via ${config.baseUrl}.`;
  let documentsSource: DocumentsSource | null = null;

  if (!generateDocuments) {
    documentsSource = null;
  } else if (usedLocalTemplates || !documentsAreComplete(parsed.documents)) {
    const local = analyseResumeLocally(resumeText, job, {
      includeDocuments: true,
    });
    parsed = { ...parsed, documents: local.documents };
    documentsSource = "local-template";
    message +=
      " Draft documents used a local template because the model did not return complete editable drafts after retries.";
  } else {
    documentsSource = "ai";
  }

  return {
    source: "ai",
    ...parsed,
    documentsSource,
    message,
  };
}

/**
 * Clean service entry point for resume analysis.
 * Uses AI when configured; otherwise returns explicit local-rules analysis.
 */
export async function analyseResumeAgainstJob(
  input: AnalyzeResumeRequest,
): Promise<ResumeAnalysisResult> {
  const job = getJobById(input.jobId);
  if (!job) {
    throw new Error("Selected demo job was not found.");
  }

  const resumeText = input.resumeText.trim();
  if (resumeText.length < 40) {
    throw new Error("Resume text is too short to analyse.");
  }

  const config = readAiConfig();
  if (!config) {
    return analyseResumeLocally(resumeText, job, {
      includeDocuments: input.generateDocuments,
    });
  }

  try {
    return await analyseWithAi(
      resumeText,
      job,
      input.generateDocuments,
      config,
    );
  } catch (error) {
    const local = analyseResumeLocally(resumeText, job, {
      includeDocuments: input.generateDocuments,
    });
    const reason = (
      error instanceof Error ? error.message : "Unknown AI provider failure."
    ).replaceAll(config.apiKey, "[redacted]");
    return {
      ...local,
      documentsSource: input.generateDocuments ? "local-template" : null,
      message: `AI request failed (${reason}). Fell back to local rule-based analysis — not model output. Drafts are local templates.`,
    };
  }
}
