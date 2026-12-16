import type { SkillMatch } from "@/types/resume";

/**
 * Known short technical terms / acronyms that must match on word boundaries
 * to avoid false positives (e.g. "pos" in "purpose", "aws" in "laws").
 */
export const KNOWN_ACRONYMS = [
  "RSA",
  "SQL",
  "AWS",
  "POS",
  "CRM",
  "WWCC",
  "OHS",
  "WHS",
  "HR",
  "IT",
  "UI",
  "UX",
  "API",
  "CSV",
  "PDF",
  "KPI",
  "SOP",
  "FDA",
  "CPR",
] as const;

const KNOWN_ACRONYM_SET = new Set(
  KNOWN_ACRONYMS.map((item) => item.toLowerCase()),
);

/** Generic words that should not drive matches on their own. */
const STOP_TOKENS = new Set([
  "and",
  "the",
  "for",
  "with",
  "to",
  "of",
  "a",
  "an",
  "or",
  "in",
  "on",
  "at",
  "preferred",
  "required",
  "experience",
  "skills",
  "skill",
  "basic",
  "strong",
  "good",
  "team",
  "member",
  "service", // alone is too weak ("customer service" vs "food service")
  "assistant",
  "officer",
  "worker",
  "staff",
  "role",
  "ability",
  "knowledge",
]);

export type SkillMatchResult = {
  matchedSkills: string[];
  missingSkills: string[];
  partialSkills: SkillMatch[];
  overlapScore: number;
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Collapse whitespace/punct so "Cash-handling" ≈ "cash handling". */
export function normalizePhrase(value: string): string {
  return value
    .toLowerCase()
    .replace(/[_/·|]+/g, " ")
    .replace(/[^a-z0-9+\s#.]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hasBoundedTerm(haystackNormalized: string, term: string): boolean {
  const cleaned = normalizePhrase(term);
  if (!cleaned) return false;
  return new RegExp(
    `(?:^|[^a-z0-9])${escapeRegExp(cleaned)}(?:[^a-z0-9]|$)`,
    "i",
  ).test(haystackNormalized);
}

function hasPhrase(haystackNormalized: string, phrase: string): boolean {
  const needle = normalizePhrase(phrase);
  if (!needle) return false;

  const parts = needle.split(" ").filter(Boolean);
  // Short / known acronyms must never use raw substring includes
  // ("pos" in "purpose", "aws" in "laws").
  if (parts.length === 1) {
    return hasBoundedTerm(haystackNormalized, parts[0] ?? needle);
  }

  const pattern = parts.map(escapeRegExp).join("\\s+");
  return new RegExp(`(?:^|[^a-z0-9])${pattern}(?:[^a-z0-9]|$)`, "i").test(
    haystackNormalized,
  );
}

function hasTerm(haystackNormalized: string, term: string): boolean {
  const cleaned = normalizePhrase(term);
  if (!cleaned) return false;

  if (cleaned.length <= 3 || KNOWN_ACRONYM_SET.has(cleaned)) {
    return hasBoundedTerm(haystackNormalized, cleaned);
  }

  return hasBoundedTerm(haystackNormalized, cleaned);
}

function extractSignificantTokens(skill: string): string[] {
  const normalized = normalizePhrase(skill);
  const parts = normalized.split(" ").filter(Boolean);

  return parts.filter((part) => {
    if (STOP_TOKENS.has(part)) return false;
    if (KNOWN_ACRONYM_SET.has(part)) return true;
    if (/^[a-z]{1,3}$/i.test(part) && !KNOWN_ACRONYM_SET.has(part)) {
      return false;
    }
    return part.length >= 4;
  });
}

/**
 * Prefer matching against full resume text (not only profile summary fields)
 * so qualifications like RSA are visible to the matcher.
 */
export function matchSkillsAgainstResume(
  resumeText: string,
  jobSkills: string[],
): SkillMatchResult {
  const haystack = normalizePhrase(resumeText);
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  const partialSkills: SkillMatch[] = [];

  for (const skill of jobSkills) {
    if (hasPhrase(haystack, skill)) {
      matchedSkills.push(skill);
      continue;
    }

    const tokens = extractSignificantTokens(skill);
    if (tokens.length === 0) {
      missingSkills.push(skill);
      continue;
    }

    const hitTokens = tokens.filter((token) => hasTerm(haystack, token));
    if (hitTokens.length === tokens.length) {
      matchedSkills.push(skill);
      continue;
    }

    if (hitTokens.length > 0) {
      const acronymHit = hitTokens.find((token) =>
        KNOWN_ACRONYM_SET.has(token.toLowerCase()),
      );
      // Core acronym present (e.g. RSA in "RSA preferred") counts as a solid match.
      if (
        acronymHit &&
        tokens.some((token) => KNOWN_ACRONYM_SET.has(token.toLowerCase()))
      ) {
        matchedSkills.push(skill);
        continue;
      }

      partialSkills.push({
        skill,
        status: "partial",
        note: `Found related term${hitTokens.length > 1 ? "s" : ""}: ${hitTokens.join(", ")}. Add the full skill wording if accurate.`,
      });
      continue;
    }

    missingSkills.push(skill);
  }

  const overlapScore = computeOverlapScore(
    matchedSkills.length,
    partialSkills.length,
    jobSkills.length,
  );

  return { matchedSkills, missingSkills, partialSkills, overlapScore };
}

/**
 * Formula: round(((fullMatches + 0.5 * partialMatches) / jobSkillCount) * 100).
 * Full matches count 1.0; partial (related-term) matches count 0.5.
 */
export function computeOverlapScore(
  fullMatchCount: number,
  partialMatchCount: number,
  jobSkillCount: number,
): number {
  if (jobSkillCount === 0) return 0;
  return Math.round(
    ((fullMatchCount + partialMatchCount * 0.5) / jobSkillCount) * 100,
  );
}

export function explainOverlapScore(
  fullMatchCount: number,
  partialMatchCount: number,
  jobSkillCount: number,
  overlapScore: number,
): string {
  if (jobSkillCount === 0) {
    return "No job skills were listed, so the match score is 0%.";
  }
  const weighted = fullMatchCount + partialMatchCount * 0.5;
  return [
    `Score ${overlapScore}% = round(((${fullMatchCount} full + 0.5 × ${partialMatchCount} partial) / ${jobSkillCount} job skills) × 100)`,
    `= round((${weighted} / ${jobSkillCount}) × 100).`,
    "Full matches use word-boundary / acronym checks; partial matches are related terms that need clearer wording on the resume.",
  ].join(" ");
}

export function detectKnownTermsInText(text: string): string[] {
  const haystack = normalizePhrase(text);
  return KNOWN_ACRONYMS.filter((term) => hasTerm(haystack, term));
}
