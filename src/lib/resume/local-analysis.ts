import type { Job } from "@/types";
import {
  detectKnownTermsInText,
  explainOverlapScore,
  matchSkillsAgainstResume,
} from "@/lib/resume/skill-match";
import type {
  GeneratedDocuments,
  ResumeAnalysisResult,
  ResumeComparison,
  ResumeProfile,
} from "@/types/resume";

const EDUCATION_HINTS =
  /\b(bachelor|master|diploma|certificate|university|tafe|college|degree|studying|student)\b/i;
const QUALIFICATION_HINTS =
  /\b(rsa|white card|first aid|wwcc|working with children|drivers? licence|license|cert iii|cert iv)\b/i;

function uniquePreserve(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const key = item.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

function lineBlocks(text: string): string[] {
  return text
    .split(/\n+/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length >= 3);
}

function detectSkills(text: string, jobSkills: string[]): string[] {
  const lower = text.toLowerCase();
  const found = jobSkills.filter((skill) =>
    lower.includes(skill.toLowerCase()),
  );

  const extras = [
    "customer service",
    "teamwork",
    "communication",
    "microsoft office",
    "excel",
    "cash handling",
    "time management",
    "problem solving",
    "hospitality",
    "retail",
    "warehouse",
    "administration",
    "english",
  ].filter((skill) => lower.includes(skill));

  const acronyms = detectKnownTermsInText(text);

  return uniquePreserve([...found, ...extras, ...acronyms]).slice(0, 20);
}

function detectEducation(lines: string[]): string[] {
  return lines.filter((line) => EDUCATION_HINTS.test(line)).slice(0, 8);
}

function detectQualifications(lines: string[], text: string): string[] {
  const fromLines = lines.filter((line) => QUALIFICATION_HINTS.test(line));
  const fromText: string[] = [];
  const checks = [
    "RSA",
    "White Card",
    "First Aid",
    "WWCC",
    "Driver Licence",
  ];
  for (const item of checks) {
    if (new RegExp(`\\b${item.replace(/\s+/g, "\\s+")}\\b`, "i").test(text)) {
      fromText.push(item);
    }
  }
  return uniquePreserve([...fromLines, ...fromText]).slice(0, 8);
}

function detectExperience(lines: string[]): string[] {
  const experienceLike = lines.filter((line) =>
    /\b(20\d{2}|present|current|assistant|barista|cashier|waiter|warehouse|retail|intern|volunteer)\b/i.test(
      line,
    ),
  );
  return uniquePreserve(experienceLike).slice(0, 10);
}

function buildProfile(resumeText: string, job: Job): ResumeProfile {
  const lines = lineBlocks(resumeText);
  const skills = detectSkills(resumeText, job.skills);
  const education = detectEducation(lines);
  const qualifications = detectQualifications(lines, resumeText);
  const experience = detectExperience(lines);

  return {
    skills,
    education:
      education.length > 0
        ? education
        : ["No clear education section detected in the extracted text."],
    experience:
      experience.length > 0
        ? experience
        : ["No clear experience bullets detected in the extracted text."],
    qualifications:
      qualifications.length > 0
        ? qualifications
        : ["No explicit certifications detected."],
    summary:
      "Local rule-based scan of extracted resume text. This is not AI analysis.",
  };
}

function compareToJob(resumeText: string, profile: ResumeProfile, job: Job): ResumeComparison {
  // Match against full resume text so acronyms in any section are visible.
  const match = matchSkillsAgainstResume(resumeText, job.skills);

  const recommendations: string[] = [];
  if (match.missingSkills.length > 0) {
    recommendations.push(
      `Add evidence for: ${match.missingSkills.slice(0, 4).join(", ")}.`,
    );
  }
  if (match.partialSkills.length > 0) {
    recommendations.push(
      `Strengthen partial matches (${match.partialSkills
        .map((item) => item.skill)
        .slice(0, 3)
        .join(", ")}) with explicit phrasing from the job ad.`,
    );
  }
  recommendations.push(
    `Mirror the job’s language for “${job.title}” at ${job.company} without inventing experience.`,
  );
  recommendations.push(
    `Call out ${job.employmentType.toLowerCase()} availability for ${job.suburb}, ${job.location}.`,
  );
  if (profile.experience[0]?.startsWith("No clear")) {
    recommendations.push(
      "Add 2–4 achievement-focused experience bullets with measurable outcomes.",
    );
  }

  const improvementSuggestions = [
    "Lead with a short student-friendly professional summary tailored to this role.",
    "Move the most relevant skills near the top so recruiters see fit quickly.",
    "Quantify shifts, customers served, or stock handled where truthful.",
    "Keep formatting simple: clear headings, consistent dates, and AU English spelling.",
  ];

  return {
    matchedSkills: match.matchedSkills,
    missingSkills: match.missingSkills,
    partialSkills: match.partialSkills,
    overlapScore: match.overlapScore,
    scoreExplanation: explainOverlapScore(
      match.matchedSkills.length,
      match.partialSkills.length,
      job.skills.length,
      match.overlapScore,
    ),
    recommendations,
    improvementSuggestions,
  };
}

function buildTemplateDocuments(
  resumeText: string,
  profile: ResumeProfile,
  job: Job,
  comparison: ResumeComparison,
): GeneratedDocuments {
  const skillsLine =
    uniquePreserve([...comparison.matchedSkills, ...profile.skills])
      .slice(0, 10)
      .join(" · ") || "Add relevant skills";

  const tailoredResume = [
    "TAILORED RESUME DRAFT",
    "(Template assembled locally — not AI-generated)",
    "",
    `Target role: ${job.title} · ${job.company}`,
    `Location focus: ${job.suburb}, ${job.location} · ${job.employmentType}`,
    "",
    "PROFESSIONAL SUMMARY",
    `International student seeking a ${job.employmentType.toLowerCase()} ${job.title.toLowerCase()} role. Reliable, coachable, and available around study commitments in ${job.location}.`,
    "",
    "KEY SKILLS",
    skillsLine,
    "",
    "SELECTED EXPERIENCE (from your resume — refine as needed)",
    ...profile.experience.slice(0, 6).map((item) => `• ${item}`),
    "",
    "EDUCATION",
    ...profile.education.slice(0, 4).map((item) => `• ${item}`),
    "",
    "QUALIFICATIONS",
    ...profile.qualifications.slice(0, 4).map((item) => `• ${item}`),
    "",
    "NOTES TO IMPROVE",
    ...comparison.missingSkills.map(
      (skill) => `• Consider adding truthful evidence for: ${skill}`,
    ),
    "",
    "SOURCE EXCERPT (truncated)",
    resumeText.slice(0, 500).replace(/\s+/g, " ").trim() +
      (resumeText.length > 500 ? "…" : ""),
  ].join("\n");

  const coverLetter = [
    "COVER LETTER DRAFT",
    "(Template assembled locally — not AI-generated)",
    "",
    "Dear Hiring Manager,",
    "",
    `I am an international student in ${job.location} applying for the ${job.title} position at ${job.company}. I am looking for ${job.employmentType.toLowerCase()} work that fits around my studies and I am motivated to contribute reliably on shift.`,
    "",
    comparison.matchedSkills.length > 0
      ? `From my background, I can bring ${comparison.matchedSkills.slice(0, 3).join(", ").toLowerCase()} to your team.`
      : `I am eager to learn quickly and follow your training process for this ${job.category.toLowerCase()} role.`,
    "",
    comparison.missingSkills.length > 0
      ? `I am actively building capability in ${comparison.missingSkills.slice(0, 2).join(" and ").toLowerCase()} and would welcome the chance to demonstrate my reliability in interview.`
      : `I would welcome the chance to discuss how I can support your team during busy periods.`,
    "",
    "Thank you for considering my application.",
    "",
    "Kind regards,",
    "[Your name]",
  ].join("\n");

  return { tailoredResume, coverLetter };
}

/**
 * Deterministic, rule-based analysis used when no AI provider is configured.
 * Results are explicitly labelled as local/non-AI.
 */
export function analyseResumeLocally(
  resumeText: string,
  job: Job,
  options?: { includeDocuments?: boolean },
): ResumeAnalysisResult {
  const profile = buildProfile(resumeText, job);
  const comparison = compareToJob(resumeText, profile, job);
  const includeDocuments = options?.includeDocuments ?? true;

  return {
    source: "local-rules",
    profile,
    comparison,
    documents: includeDocuments
      ? buildTemplateDocuments(resumeText, profile, job, comparison)
      : null,
    documentsSource: includeDocuments ? "local-template" : null,
    message:
      "AI is not configured. Showing local rule-based analysis and template drafts. Add an API key to enable model-powered suggestions.",
  };
}
