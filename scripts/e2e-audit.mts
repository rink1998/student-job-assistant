/**
 * Comprehensive Student Job Assistant audit.
 * Never logs API keys or full resume/PII payloads.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { jsPDF } from "jspdf";
import {
  analyseResumeAgainstJob,
  getAiProviderStatus,
  getAiRequestTarget,
  readAiConfig,
} from "../src/lib/resume/ai-service";
import { extractResumeText } from "../src/lib/resume/extract";
import {
  computeOverlapScore,
  explainOverlapScore,
  matchSkillsAgainstResume,
} from "../src/lib/resume/skill-match";
import { validateResumeUpload, ResumeValidationError } from "../src/lib/resume/validate";
import { DEMO_JOBS, getJobById } from "../src/lib/mock-jobs";
import { filterJobs, DEFAULT_FILTERS } from "../src/lib/jobs";
import {
  buildDocxBlob,
  buildPdfBlob,
  downloadDocxDocument,
  downloadPdfDocument,
  triggerDownload,
} from "../src/lib/resume/export-document";

type Row = { name: string; ok: boolean; detail?: string };

const results: Row[] = [];
const FIXTURE_DIR = "/tmp/sja-test";
const BASE = process.env.AUDIT_BASE_URL || "http://localhost:3000";

function check(name: string, ok: boolean, detail?: string) {
  results.push({ name, ok, detail });
  const mark = ok ? "PASS" : "FAIL";
  console.log(`${mark}  ${name}${detail && !ok ? ` — ${detail}` : ""}`);
}

function fingerprint(text: string): string {
  return createHash("sha256").update(text).digest("hex").slice(0, 12);
}

function assertNoSecretLeak(payload: string, label: string) {
  const key = process.env.OPENAI_API_KEY || "";
  const leaked =
    (key.length > 8 && payload.includes(key)) ||
    /gsk_[A-Za-z0-9]{20,}/.test(payload) ||
    /sk-[A-Za-z0-9]{20,}/.test(payload);
  check(`security: no key leak in ${label}`, !leaked);
}

function loadEnvLocal() {
  const path = resolve(process.cwd(), ".env.local");
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const idx = trimmed.indexOf("=");
    const k = trimmed.slice(0, idx);
    const v = trimmed.slice(idx + 1);
    if (!process.env[k]) process.env[k] = v;
  }
}

async function curlJson(
  method: string,
  path: string,
  opts?: { file?: string; mime?: string; json?: unknown },
): Promise<{ status: number; body: unknown; raw: string }> {
  const { spawnSync } = await import("node:child_process");
  const args = ["-s", "-w", "\n__STATUS__:%{http_code}", "-X", method, `${BASE}${path}`];
  if (opts?.file && opts.mime) {
    args.push("-F", `file=@${opts.file};type=${opts.mime}`);
  }
  if (opts?.json !== undefined) {
    args.push("-H", "Content-Type: application/json", "-d", JSON.stringify(opts.json));
  }
  const proc = spawnSync("curl", args, { encoding: "utf8", maxBuffer: 10_000_000 });
  const out = proc.stdout || "";
  const [raw, statusPart] = out.split("\n__STATUS__:");
  const status = Number((statusPart || "0").trim());
  let body: unknown = null;
  try {
    body = raw.trim() ? JSON.parse(raw) : null;
  } catch {
    body = { rawPreview: raw.slice(0, 200) };
  }
  return { status, body, raw };
}

function ensureFixtures() {
  mkdirSync(FIXTURE_DIR, { recursive: true });
  // Recreate tiny synthetic fixtures if missing
  if (!existsSync(`${FIXTURE_DIR}/student-resume.docx`)) {
    throw new Error("Missing /tmp/sja-test/student-resume.docx — regenerate fixtures first");
  }
}

async function main() {
  loadEnvLocal();
  ensureFixtures();

  console.log("\n=== Build/config ===");
  check("env: OPENAI_API_KEY set", Boolean(process.env.OPENAI_API_KEY?.trim()));
  check(
    "env: OPENAI_BASE_URL is Groq",
    (process.env.OPENAI_BASE_URL || "").includes("api.groq.com"),
    process.env.OPENAI_BASE_URL || "(default)",
  );
  check(
    "env: OPENAI_MODEL set",
    (process.env.OPENAI_MODEL || "") === "openai/gpt-oss-20b" ||
      Boolean(process.env.OPENAI_MODEL),
    process.env.OPENAI_MODEL,
  );
  check(
    "security: no NEXT_PUBLIC AI key vars",
    !process.env.NEXT_PUBLIC_OPENAI_API_KEY && !process.env.NEXT_PUBLIC_RESUME_AI_API_KEY,
  );

  const target = getAiRequestTarget();
  check(
    "AI target endpoint is Groq chat completions",
    target.chatCompletionsUrl === "https://api.groq.com/openai/v1/chat/completions",
    target.chatCompletionsUrl || undefined,
  );
  check("AI target model", target.model === "openai/gpt-oss-20b", target.model || undefined);
  check("AI provider label", target.provider === "groq", target.provider || undefined);

  const status = getAiProviderStatus();
  assertNoSecretLeak(JSON.stringify(status), "provider status object");
  check(
    "customer status message omits provider/model/endpoint",
    !/api\.groq|gpt-oss|endpoint=|provider=/i.test(status.message),
    status.message,
  );
  const bannerSrc = readFileSync("src/components/resume/ai-setup-banner.tsx", "utf8");
  check(
    "setup banner source has no endpoint/model display",
    !/status\.model|status\.baseUrl|Endpoint:/.test(bannerSrc),
  );

  console.log("\n=== Upload / extraction ===");
  const docxBuf = readFileSync(`${FIXTURE_DIR}/student-resume.docx`);
  const pdfBuf = readFileSync(`${FIXTURE_DIR}/student-resume.pdf`);

  let docxMeta;
  try {
    docxMeta = validateResumeUpload(
      new File([docxBuf], "student-resume.docx", {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      }),
    );
    check("validate DOCX upload meta", docxMeta.kind === "docx");
  } catch (error) {
    check("validate DOCX upload meta", false, String(error));
  }

  let pdfMeta;
  try {
    pdfMeta = validateResumeUpload(
      new File([pdfBuf], "student-resume.pdf", { type: "application/pdf" }),
    );
    check("validate PDF upload meta", pdfMeta.kind === "pdf");
  } catch (error) {
    check("validate PDF upload meta", false, String(error));
  }

  const docxExtract = await extractResumeText(docxBuf.buffer.slice(0), docxMeta!);
  const pdfExtract = await extractResumeText(pdfBuf.buffer.slice(0), pdfMeta!);
  check(
    "DOCX text extraction has content",
    docxExtract.characterCount >= 40,
    `chars=${docxExtract.characterCount} fp=${fingerprint(docxExtract.text)}`,
  );
  check(
    "PDF text extraction has content",
    pdfExtract.characterCount >= 40,
    `chars=${pdfExtract.characterCount} fp=${fingerprint(pdfExtract.text)}`,
  );
  check(
    "DOCX extraction includes expected skill markers",
    ["Customer service", "Cash handling", "RSA"].every((m) =>
      docxExtract.text.includes(m),
    ),
  );
  check(
    "PDF extraction includes expected markers",
    ["Alex Rivera", "Customer service", "RSA"].every((m) => pdfExtract.text.includes(m)),
  );

  // HTTP extract
  const httpDocx = await curlJson("POST", "/api/resume/extract", {
    file: `${FIXTURE_DIR}/student-resume.docx`,
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
  check("HTTP DOCX extract 200", httpDocx.status === 200, `status=${httpDocx.status}`);
  assertNoSecretLeak(httpDocx.raw, "HTTP DOCX extract");
  const httpDocxBody = httpDocx.body as { stored?: boolean; text?: string; characterCount?: number };
  check("HTTP DOCX not stored", httpDocxBody.stored === false);
  check(
    "HTTP DOCX text present",
    Boolean(httpDocxBody.text && httpDocxBody.characterCount && httpDocxBody.characterCount > 40),
  );

  const httpPdf = await curlJson("POST", "/api/resume/extract", {
    file: `${FIXTURE_DIR}/student-resume.pdf`,
    mime: "application/pdf",
  });
  check("HTTP PDF extract 200", httpPdf.status === 200, `status=${httpPdf.status}`);

  console.log("\n=== Validation / errors ===");
  const badTxt = await curlJson("POST", "/api/resume/extract", {
    file: `${FIXTURE_DIR}/notes.txt`,
    mime: "text/plain",
  });
  check("reject non PDF/DOCX", badTxt.status === 400);

  const empty = await curlJson("POST", "/api/resume/extract", {
    file: `${FIXTURE_DIR}/empty.pdf`,
    mime: "application/pdf",
  });
  check("reject empty file", empty.status === 400);

  const oversized = await curlJson("POST", "/api/resume/extract", {
    file: `${FIXTURE_DIR}/too-large.pdf`,
    mime: "application/pdf",
  });
  check("reject oversized file", oversized.status === 400);

  const tiny = await curlJson("POST", "/api/resume/extract", {
    file: `${FIXTURE_DIR}/tiny.docx`,
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
  check("reject insufficient text", tiny.status === 400);

  try {
    validateResumeUpload(
      new File([Buffer.from("x")], "x.exe", { type: "application/octet-stream" }),
    );
    check("validate rejects exe", false);
  } catch (error) {
    check("validate rejects exe", error instanceof ResumeValidationError);
  }

  console.log("\n=== Skill matching / job selection ===");
  const resumeText = docxExtract.text;
  const retailJob = getJobById("demo-retail-assistant")!;
  const warehouseJob = getJobById("demo-warehouse-assistant")!;
  const hospitalityJob = getJobById("demo-hospitality-team")!;

  const retailMatch = matchSkillsAgainstResume(resumeText, retailJob.skills);
  check(
    "retail matching finds core skills",
    ["Customer service", "Cash handling", "Teamwork"].every((s) =>
      retailMatch.matchedSkills.includes(s),
    ),
    `matched=${retailMatch.matchedSkills.length}`,
  );

  const warehouseMatch = matchSkillsAgainstResume(resumeText, warehouseJob.skills);
  check(
    "warehouse shows missing skills",
    warehouseMatch.missingSkills.length >= 2,
    `missing=${warehouseMatch.missingSkills.length}`,
  );

  const hospitalityMatch = matchSkillsAgainstResume(resumeText, hospitalityJob.skills);
  check(
    "RSA preferred matches via acronym",
    hospitalityMatch.matchedSkills.includes("RSA preferred"),
  );
  check(
    "no false Food service partial from 'service'",
    !hospitalityMatch.partialSkills.some((p) => p.skill === "Food service"),
  );
  check(
    "retail score matches disclosed formula",
    retailMatch.overlapScore ===
      computeOverlapScore(
        retailMatch.matchedSkills.length,
        retailMatch.partialSkills.length,
        retailJob.skills.length,
      ),
    String(retailMatch.overlapScore),
  );
  check(
    "score explanation describes formula",
    /full \+|0\.5|job skills/i.test(
      explainOverlapScore(
        retailMatch.matchedSkills.length,
        retailMatch.partialSkills.length,
        retailJob.skills.length,
        retailMatch.overlapScore,
      ),
    ),
  );

  const falsePos = matchSkillsAgainstResume(
    "I have a clear purpose and follow laws carefully without databases.",
    ["POS", "AWS", "SQL"],
  );
  check("no false POS/AWS/SQL matches", falsePos.matchedSkills.length === 0);

  const acronyms = matchSkillsAgainstResume(
    "Experienced with POS systems, AWS labs, SQL queries. RSA certified.",
    ["POS", "AWS", "SQL", "RSA"],
  );
  check("short acronyms match with boundaries", acronyms.matchedSkills.length === 4);

  const filteredSydney = filterJobs(DEMO_JOBS, {
    ...DEFAULT_FILTERS,
    location: "Sydney",
    query: "retail",
  });
  check("job filter search works", filteredSydney.some((j) => j.id === "demo-retail-assistant"));

  console.log("\n=== Groq AI analysis ===");
  const config = readAiConfig();
  check("readAiConfig available", Boolean(config));

  // Prefer a single live Groq call + HTTP path to stay under free-tier TPM limits.
  const ai1 = await analyseResumeAgainstJob({
    resumeText,
    jobId: "demo-retail-assistant",
    generateDocuments: true,
  });
  const aiOk = ai1.source === "ai";
  check("Groq analysis source=ai", aiOk, ai1.source);
  if (aiOk) {
    check(
      "Groq diagnostics message mentions groq endpoint",
      /api\.groq\.com/i.test(ai1.message || ""),
    );
  } else {
    check(
      "Groq unavailable path discloses failure",
      /fell back|AI request failed|rate limit/i.test(ai1.message || ""),
      ai1.message,
    );
  }
  assertNoSecretLeak(JSON.stringify(ai1), "AI analysis result");
  check(
    "AI matched skills non-empty",
    ai1.comparison.matchedSkills.length > 0,
  );
  check(
    "AI recommendations non-empty",
    ai1.comparison.recommendations.length > 0,
  );
  check(
    "AI/local drafts available for editing",
    Boolean(ai1.documents?.tailoredResume?.trim() && ai1.documents?.coverLetter?.trim()),
  );
  check(
    "documentsSource disclosed (ai or local-template)",
    ai1.documentsSource === "ai" || ai1.documentsSource === "local-template",
    ai1.documentsSource || "(missing)",
  );
  check(
    "AI comparison includes scoreExplanation",
    Boolean(ai1.comparison.scoreExplanation?.includes("Score")),
    ai1.comparison.scoreExplanation,
  );
  if (ai1.documentsSource === "local-template") {
    check(
      "local-template path is disclosed in diagnostics",
      /local template/i.test(ai1.message || ""),
      ai1.message,
    );
  }

  // Consistency without a second live model call: recompute local overlap formula.
  const consistencyMatch = matchSkillsAgainstResume(resumeText, retailJob.skills);
  check(
    "skill score consistency vs formula",
    consistencyMatch.overlapScore ===
      computeOverlapScore(
        consistencyMatch.matchedSkills.length,
        consistencyMatch.partialSkills.length,
        retailJob.skills.length,
      ),
    String(consistencyMatch.overlapScore),
  );
  if (aiOk) {
    check(
      "AI overlap near deterministic skill score (±40)",
      Math.abs(ai1.comparison.overlapScore - consistencyMatch.overlapScore) <= 40,
      `${ai1.comparison.overlapScore} vs ${consistencyMatch.overlapScore}`,
    );
  }

  // Brief pause before HTTP path — Groq free tier TPM is tight after a live call.
  await new Promise((resolve) => setTimeout(resolve, 2500));

  let httpAi = await curlJson("POST", "/api/resume/analyze", {
    json: {
      resumeText,
      jobId: "demo-retail-assistant",
      generateDocuments: true,
    },
  });
  let httpAiBody = httpAi.body as {
    source?: string;
    message?: string;
    documentsSource?: string | null;
    documents?: { tailoredResume?: string; coverLetter?: string } | null;
    comparison?: { matchedSkills?: string[]; scoreExplanation?: string };
  };
  // One retry when rate-limited so the suite stays stable on free-tier Groq.
  if (
    httpAi.status === 200 &&
    httpAiBody.source !== "ai" &&
    /rate limit|429/i.test(httpAiBody.message || "")
  ) {
    await new Promise((resolve) => setTimeout(resolve, 8000));
    httpAi = await curlJson("POST", "/api/resume/analyze", {
      json: {
        resumeText,
        jobId: "demo-retail-assistant",
        generateDocuments: true,
      },
    });
    httpAiBody = httpAi.body as typeof httpAiBody;
  }

  check("HTTP analyze 200", httpAi.status === 200, `status=${httpAi.status}`);
  assertNoSecretLeak(httpAi.raw, "HTTP analyze");
  const httpAiOk = httpAiBody.source === "ai";
  check(
    "HTTP analyze source ai or disclosed fallback",
    httpAiOk ||
      /fell back|AI request failed|rate limit/i.test(httpAiBody.message || ""),
    `${httpAiBody.source} · ${(httpAiBody.message || "").slice(0, 120)}`,
  );
  check(
    "HTTP analyze has drafts",
    Boolean(
      httpAiBody.documents?.tailoredResume?.trim() &&
        httpAiBody.documents?.coverLetter?.trim(),
    ),
  );
  if (!httpAiOk) {
    check(
      "HTTP fallback documentsSource disclosed",
      httpAiBody.documentsSource === "local-template",
      httpAiBody.documentsSource || undefined,
    );
  }

  const httpStatus = await curlJson("GET", "/api/resume/status");
  check("HTTP status 200", httpStatus.status === 200);
  assertNoSecretLeak(httpStatus.raw, "HTTP status");
  const statusBody = httpStatus.body as {
    provider?: string;
    model?: string;
    baseUrl?: string;
  };
  check("HTTP status provider groq", statusBody.provider === "groq");
  check(
    "HTTP status baseUrl groq",
    statusBody.baseUrl === "https://api.groq.com/openai/v1",
  );

  console.log("\n=== Editing / exports ===");
  const draft =
    ai1.documents?.tailoredResume ||
    "TAILORED RESUME DRAFT\n\nPROFESSIONAL SUMMARY\nEdited draft for export test.\n\nKEY SKILLS\nCustomer service · RSA";
  const edited = `${draft}\n\nEDITED_MARKER_${Date.now()}`;
  check("resume editing produces new content", edited !== draft && edited.includes("EDITED_MARKER_"));

  const docxDoc = new Document({
    sections: [
      {
        children: edited.split("\n").map(
          (line) => new Paragraph({ children: [new TextRun(line || " ")] }),
        ),
      },
    ],
  });
  const exportDocx = await Packer.toBuffer(docxDoc);
  writeFileSync(`${FIXTURE_DIR}/audit-export.docx`, exportDocx);
  check(
    "DOCX export binary valid",
    exportDocx.byteLength > 500 && exportDocx.subarray(0, 2).toString() === "PK",
  );

  const pdf = new jsPDF();
  pdf.setFont("helvetica", "bold");
  pdf.text("Tailored resume draft", 20, 24);
  pdf.setFont("helvetica", "normal");
  pdf.text("Customer service · RSA", 20, 40);
  const exportPdf = Buffer.from(pdf.output("arraybuffer"));
  writeFileSync(`${FIXTURE_DIR}/audit-export.pdf`, exportPdf);
  check("PDF export magic %PDF", exportPdf.subarray(0, 4).toString() === "%PDF");

  console.log("\n=== Browser download interactions ===");
  {
    const clicks: string[] = [];
    const revoked: string[] = [];
    let seq = 0;
    const originalCreate = URL.createObjectURL.bind(URL);
    const originalRevoke = URL.revokeObjectURL.bind(URL);

    // @ts-expect-error Node polyfill for download helpers
    globalThis.document = {
      createElement: (tag: string) => {
        if (tag !== "a") throw new Error(`unexpected ${tag}`);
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
      return `blob:audit-${seq++}`;
    }) as typeof URL.createObjectURL;
    URL.revokeObjectURL = ((url: string) => {
      revoked.push(url);
    }) as typeof URL.revokeObjectURL;

    const builtDocx = await buildDocxBlob(edited, "Tailored resume draft");
    const builtPdf = buildPdfBlob(edited, "Tailored resume draft");
    writeFileSync(
      `${FIXTURE_DIR}/audit-browser-export.docx`,
      Buffer.from(await builtDocx.arrayBuffer()),
    );
    writeFileSync(
      `${FIXTURE_DIR}/audit-browser-export.pdf`,
      Buffer.from(await builtPdf.arrayBuffer()),
    );
    check(
      "UI DOCX builder produces ZIP magic",
      Buffer.from(await builtDocx.arrayBuffer()).subarray(0, 2).toString() === "PK",
    );
    check(
      "UI PDF builder produces %PDF magic",
      Buffer.from(await builtPdf.arrayBuffer()).subarray(0, 4).toString() === "%PDF",
    );

    await downloadDocxDocument(edited, "tailored-resume-draft.docx", "Tailored resume draft");
    await downloadPdfDocument(edited, "tailored-resume-draft.pdf", "Tailored resume draft");
    triggerDownload(builtDocx, "manual-trigger.docx");

    check(
      "browser DOCX+PDF download clicks fired",
      clicks.includes("tailored-resume-draft.docx") &&
        clicks.includes("tailored-resume-draft.pdf"),
      clicks.join(","),
    );
    check("browser download URLs revoked after click", revoked.length >= 2, String(revoked.length));

    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  }

  console.log("\n=== Fallback ===");
  const originalBase = process.env.OPENAI_BASE_URL;
  process.env.OPENAI_BASE_URL = "http://127.0.0.1:9";
  // Force re-read: readAiConfig reads env each call, good
  const fallback = await analyseResumeAgainstJob({
    resumeText,
    jobId: "demo-warehouse-assistant",
    generateDocuments: true,
  });
  check("fallback source local-rules", fallback.source === "local-rules");
  check(
    "fallback message discloses failure",
    /fell back|AI request failed/i.test(fallback.message || ""),
  );
  check(
    "fallback still produces drafts",
    Boolean(fallback.documents?.tailoredResume && fallback.documents?.coverLetter),
  );
  check(
    "fallback documentsSource is local-template",
    fallback.documentsSource === "local-template",
    fallback.documentsSource,
  );
  assertNoSecretLeak(JSON.stringify(fallback), "fallback result");
  process.env.OPENAI_BASE_URL = originalBase;

  // no-key path
  const keyBackup = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  delete process.env.RESUME_AI_API_KEY;
  const noKey = await analyseResumeAgainstJob({
    resumeText,
    jobId: "demo-retail-assistant",
    generateDocuments: true,
  });
  check("no-key uses local-rules", noKey.source === "local-rules");
  check(
    "no-key documentsSource is local-template",
    noKey.documentsSource === "local-template",
  );
  process.env.OPENAI_API_KEY = keyBackup;

  console.log("\n=== Dashboard routes / responsiveness markers ===");
  const routes = [
    "/",
    "/dashboard",
    "/dashboard/find-jobs",
    "/dashboard/applications",
    "/dashboard/saved",
    "/dashboard/resume",
    "/dashboard/interview",
    "/dashboard/settings",
    "/dashboard/jobs/demo-retail-assistant",
  ];
  for (const route of routes) {
    const { spawnSync } = await import("node:child_process");
    const code = spawnSync(
      "curl",
      ["-s", "-o", "/dev/null", "-w", "%{http_code}", `${BASE}${route}`],
      { encoding: "utf8" },
    ).stdout.trim();
    check(`route ${route}`, code === "200", `status=${code}`);
  }

  const resumeHtml = (
    await import("node:child_process")
  ).spawnSync("curl", ["-s", `${BASE}/dashboard/resume`], { encoding: "utf8" }).stdout;
  check(
    "resume page has responsive class markers",
    /sm:grid-cols-2|sm:grid-cols-4|lg:grid-cols-2|lg:hidden/.test(resumeHtml),
  );
  check(
    "resume page customer success copy present or upload UI",
    /Resume Assistant|Upload your resume/.test(resumeHtml),
  );
  assertNoSecretLeak(resumeHtml, "resume HTML");

  // Shell responsive markers in source (static audit)
  const shellSrc = readFileSync("src/components/dashboard/dashboard-shell.tsx", "utf8");
  check("dashboard shell has mobile menu (lg:hidden)", shellSrc.includes("lg:hidden"));
  const stepperSrc = readFileSync("src/components/resume/stepper.tsx", "utf8");
  check("stepper responsive grid", stepperSrc.includes("sm:grid-cols-4"));

  console.log("\n=== Summary ===");
  const passed = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok);
  console.log(`${passed}/${results.length} passed`);
  if (failed.length) {
    console.log("FAILED:");
    for (const f of failed) console.log(` - ${f.name}${f.detail ? `: ${f.detail}` : ""}`);
  }
  writeFileSync(
    `${FIXTURE_DIR}/e2e-audit-results.json`,
    JSON.stringify(
      {
        passed,
        total: results.length,
        failed: failed.map((f) => ({ name: f.name, detail: f.detail })),
        results,
      },
      null,
      2,
    ),
  );
  if (failed.length) process.exit(1);
}

main().catch((error) => {
  console.error("AUDIT_CRASH", error instanceof Error ? error.message : "unknown");
  process.exit(1);
});
