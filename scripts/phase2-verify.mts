import { mkdirSync, writeFileSync } from "node:fs";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { jsPDF } from "jspdf";
import {
  analyseResumeAgainstJob,
  documentsAreComplete,
  getAiProviderStatus,
} from "../src/lib/resume/ai-service.ts";
import { analyseResumeLocally } from "../src/lib/resume/local-analysis.ts";
import {
  computeOverlapScore,
  explainOverlapScore,
  matchSkillsAgainstResume,
} from "../src/lib/resume/skill-match.ts";
import { getJobById } from "../src/lib/mock-jobs.ts";
import {
  buildDocxBlob,
  buildPdfBlob,
  triggerDownload,
} from "../src/lib/resume/export-document.ts";

const results: Array<{ name: string; ok: boolean; detail?: unknown }> = [];

function check(name: string, ok: boolean, detail?: unknown) {
  results.push({ name, ok, detail });
  console.log(ok ? "PASS" : "FAIL", "-", name);
  if (!ok) console.log("   ", detail);
}

const resume = `Priya Sharma
Skills: Customer service, Cash handling, Teamwork, Communication, POS
Experience: Retail Assistant Campus Corner Store
Education: Bachelor of Commerce University of Sydney
Qualifications: RSA certificate First Aid
I also completed an intro SQL workshop and deployed a class project on AWS.`;

const hospitality = matchSkillsAgainstResume(resume, [
  "Food service",
  "Communication",
  "Multitasking",
  "RSA preferred",
]);
check(
  "RSA preferred matches via RSA acronym",
  hospitality.matchedSkills.includes("RSA preferred"),
  hospitality,
);
check(
  "Communication matched",
  hospitality.matchedSkills.includes("Communication"),
  hospitality.matchedSkills,
);
check(
  "Food service not falsely partial via 'service'",
  !hospitality.partialSkills.some((item) => item.skill === "Food service") &&
    hospitality.missingSkills.includes("Food service"),
  hospitality,
);

const retail = matchSkillsAgainstResume(resume, [
  "Customer service",
  "Cash handling",
  "Teamwork",
  "Availability weekends",
]);
check(
  "retail core skills matched",
  ["Customer service", "Cash handling", "Teamwork"].every((skill) =>
    retail.matchedSkills.includes(skill),
  ),
  retail,
);
const expectedRetailScore = computeOverlapScore(
  retail.matchedSkills.length,
  retail.partialSkills.length,
  4,
);
check(
  "retail overlap score matches formula",
  retail.overlapScore === expectedRetailScore,
  { score: retail.overlapScore, expectedRetailScore },
);
check(
  "overlap score explanation is present",
  /full \+|partial|job skills/i.test(
    explainOverlapScore(
      retail.matchedSkills.length,
      retail.partialSkills.length,
      4,
      retail.overlapScore,
    ),
  ),
);

const falsePos = matchSkillsAgainstResume(
  "I have a clear purpose and follow laws carefully without databases.",
  ["POS", "AWS", "SQL"],
);
check(
  "no false POS/AWS/SQL matches",
  falsePos.matchedSkills.length === 0 && falsePos.missingSkills.length === 3,
  falsePos,
);

const known = matchSkillsAgainstResume(
  "Experienced with POS systems, AWS cloud labs and SQL queries. RSA certified.",
  ["POS", "AWS", "SQL", "RSA"],
);
check(
  "short acronyms POS/AWS/SQL/RSA match with boundaries",
  known.matchedSkills.length === 4,
  known,
);

const job = getJobById("demo-hospitality-team");
if (!job) throw new Error("missing job");
const local = analyseResumeLocally(resume, job, { includeDocuments: true });
check("local analysis source", local.source === "local-rules", local.source);
check(
  "local RSA preferred matched",
  local.comparison.matchedSkills.includes("RSA preferred"),
  local.comparison,
);
check(
  "local score explanation present",
  Boolean(local.comparison.scoreExplanation?.includes("Score")),
  local.comparison.scoreExplanation,
);
check(
  "local documentsSource is local-template",
  local.documentsSource === "local-template",
  local.documentsSource,
);

delete process.env.OPENAI_API_KEY;
delete process.env.RESUME_AI_API_KEY;
delete process.env.OPENAI_BASE_URL;
const statusOff = getAiProviderStatus();
check("AI status off without key", statusOff.configured === false);
check(
  "customer status message has no endpoint/model jargon",
  !/api\.groq|gpt-oss|endpoint=|provider=/i.test(statusOff.message),
  statusOff.message,
);

const noKey = await analyseResumeAgainstJob({
  resumeText: resume,
  jobId: "demo-retail-assistant",
  generateDocuments: true,
});
check("no-key uses local-rules", noKey.source === "local-rules", noKey.message);

process.env.OPENAI_API_KEY = "sk-mock-test-key";
process.env.OPENAI_BASE_URL = "http://127.0.0.1:4010/v1";
process.env.OPENAI_MODEL = "mock-resume-model";
const statusOn = getAiProviderStatus();
check("AI status on with mock config", statusOn.configured === true);
check(
  "customer ready message has no endpoint/model jargon",
  !/4010|mock-resume-model|endpoint=|provider=/i.test(statusOn.message),
  statusOn.message,
);

const ai = await analyseResumeAgainstJob({
  resumeText: resume,
  jobId: "demo-retail-assistant",
  generateDocuments: true,
});
check("AI success source=ai", ai.source === "ai", {
  source: ai.source,
  message: ai.message,
});
check(
  "AI docs present and complete",
  documentsAreComplete(ai.documents),
  {
    resumeLen: ai.documents?.tailoredResume?.length,
    coverLen: ai.documents?.coverLetter?.length,
  },
);
check("AI documentsSource=ai", ai.documentsSource === "ai", ai.documentsSource);
check(
  "AI diagnostics message keeps provider detail",
  /mock-resume-model|4010|openai-compatible|groq/i.test(ai.message || ""),
  ai.message,
);
check(
  "AI message not claiming local-rules fallback",
  !/fell back to local rule-based analysis/i.test(ai.message || ""),
  ai.message,
);

process.env.OPENAI_BASE_URL = "http://127.0.0.1:9";
const fallback = await analyseResumeAgainstJob({
  resumeText: resume,
  jobId: "demo-warehouse-assistant",
  generateDocuments: true,
});
check(
  "AI failure falls back to local-rules",
  fallback.source === "local-rules",
  fallback.message,
);
check(
  "fallback message discloses failure",
  /fell back|AI request failed/i.test(fallback.message || ""),
  fallback.message,
);
check(
  "fallback documentsSource is local-template",
  fallback.documentsSource === "local-template",
  fallback.documentsSource,
);
check(
  "fallback does not expose api key",
  !/sk-mock-test-key/.test(fallback.message || ""),
  fallback.message,
);

mkdirSync("/tmp/sja-test", { recursive: true });
const doc = new Document({
  sections: [{ children: [new Paragraph({ children: [new TextRun(resume)] })] }],
});
const docxBuf = await Packer.toBuffer(doc);
writeFileSync("/tmp/sja-test/phase2-export.docx", docxBuf);
const pdf = new jsPDF();
pdf.text("Student Job Assistant — tailored resume", 20, 20);
pdf.text("RSA · Customer service", 20, 32);
const pdfBuf = Buffer.from(pdf.output("arraybuffer"));
writeFileSync("/tmp/sja-test/phase2-export.pdf", pdfBuf);
check("DOCX export bytes", docxBuf.byteLength > 500 && docxBuf.subarray(0, 2).toString() === "PK");
check("PDF export magic", pdfBuf.subarray(0, 4).toString() === "%PDF");

// Browser-level download interaction simulation (anchor click + object URL).
{
  const sampleDraft = ai.documents?.tailoredResume || resume;
  const clicks: string[] = [];
  const revoked: string[] = [];
  let seq = 0;
  const originalCreate = URL.createObjectURL.bind(URL);
  const originalRevoke = URL.revokeObjectURL.bind(URL);

  // @ts-expect-error Node test polyfill for browser download helpers
  globalThis.document = {
    createElement: (tag: string) => {
      if (tag !== "a") throw new Error(`unexpected element ${tag}`);
      return {
        href: "",
        download: "",
        rel: "",
        click() {
          clicks.push(this.download);
        },
        remove() {},
      };
    },
    body: { appendChild() {} },
  };

  URL.createObjectURL = ((blob: Blob) => {
    void blob;
    return `blob:test-${seq++}`;
  }) as typeof URL.createObjectURL;

  URL.revokeObjectURL = ((url: string) => {
    revoked.push(url);
  }) as typeof URL.revokeObjectURL;

  const docxBlob = await buildDocxBlob(sampleDraft, "Tailored resume draft");
  const pdfBlob = buildPdfBlob(sampleDraft, "Tailored resume draft");
  check("buildDocxBlob is ZIP/DOCX", docxBlob.size > 500);
  check("buildPdfBlob is PDF-sized", pdfBlob.size > 200);

  triggerDownload(docxBlob, "tailored-resume-draft.docx");
  triggerDownload(pdfBlob, "tailored-resume-draft.pdf");

  check(
    "browser download clicks fired for DOCX+PDF",
    clicks.includes("tailored-resume-draft.docx") &&
      clicks.includes("tailored-resume-draft.pdf"),
    clicks,
  );
  check("browser download object URLs revoked", revoked.length >= 2, revoked);

  URL.createObjectURL = originalCreate;
  URL.revokeObjectURL = originalRevoke;
}

const failed = results.filter((item) => !item.ok);
console.log(`\nSUMMARY ${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
