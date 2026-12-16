import type { Job } from "@/types";

export type ResumeFileKind = "pdf" | "docx";

export type AnalysisSource = "ai" | "local-rules";

export type ResumeProfile = {
  skills: string[];
  education: string[];
  experience: string[];
  qualifications: string[];
  summary: string;
};

export type SkillMatch = {
  skill: string;
  status: "matched" | "missing" | "partial";
  note?: string;
};

export type ResumeComparison = {
  matchedSkills: string[];
  missingSkills: string[];
  partialSkills: SkillMatch[];
  overlapScore: number;
  /** Human-readable explanation of how overlapScore was derived. */
  scoreExplanation: string;
  recommendations: string[];
  improvementSuggestions: string[];
};

export type GeneratedDocuments = {
  tailoredResume: string;
  coverLetter: string;
};

export type DocumentsSource = "ai" | "local-template";

export type ResumeAnalysisResult = {
  source: AnalysisSource;
  profile: ResumeProfile;
  comparison: ResumeComparison;
  documents: GeneratedDocuments | null;
  /** Where editable drafts came from — never silent about local templates. */
  documentsSource?: DocumentsSource | null;
  message?: string;
};

export type AiProviderStatus = {
  configured: boolean;
  provider: "groq" | "openai-compatible" | null;
  model: string | null;
  /** Resolved chat API base URL (never includes the API key). */
  baseUrl: string | null;
  message: string;
};

export type ExtractedResume = {
  fileName: string;
  fileKind: ResumeFileKind;
  characterCount: number;
  /** Extracted plain text only — original file bytes are discarded server-side. */
  text: string;
};

export type AnalyzeResumeRequest = {
  resumeText: string;
  jobId: string;
  generateDocuments: boolean;
};

export type JobSummaryForAi = Pick<
  Job,
  | "id"
  | "title"
  | "company"
  | "location"
  | "suburb"
  | "employmentType"
  | "category"
  | "hourlyPay"
  | "description"
  | "skills"
  | "experienceLevel"
>;
