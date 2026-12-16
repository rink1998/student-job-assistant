import {
  analyseResumeAgainstJob,
  documentsAreComplete,
  getAiProviderStatus,
  getAiRequestTarget,
} from "../src/lib/resume/ai-service";

const target = getAiRequestTarget();
console.log("TARGET", JSON.stringify(target, null, 2));

const status = getAiProviderStatus();
console.log(
  "STATUS",
  JSON.stringify(
    {
      configured: status.configured,
      provider: status.provider,
      model: status.model,
      baseUrl: status.baseUrl,
      message: status.message,
    },
    null,
    2,
  ),
);

if (/api\.groq|gpt-oss|endpoint=/i.test(status.message)) {
  console.error("FAIL customer status message leaked tech details", status.message);
  process.exit(1);
}

if (target.chatCompletionsUrl !== "https://api.groq.com/openai/v1/chat/completions") {
  console.error("FAIL wrong endpoint", target.chatCompletionsUrl);
  process.exit(1);
}
if (target.model !== "openai/gpt-oss-20b") {
  console.error("FAIL wrong model", target.model);
  process.exit(1);
}
if (target.provider !== "groq") {
  console.error("FAIL wrong provider", target.provider);
  process.exit(1);
}

process.env.OPENAI_BASE_URL = "https://api.openai.com/v1";
const redirected = getAiRequestTarget();
console.log("REDIRECT_SAFETY", redirected.baseUrl);
if (redirected.baseUrl !== "https://api.groq.com/openai/v1") {
  console.error("FAIL safety redirect");
  process.exit(1);
}
process.env.OPENAI_BASE_URL = "https://api.groq.com/openai/v1";

const resume = `Priya Sharma
Sydney international student
Skills: Customer service, Cash handling, Teamwork, Communication, POS, RSA
Experience: Retail Assistant at Campus Corner Store 2024-Present
Education: Bachelor of Commerce, University of Sydney
Qualifications: RSA, First Aid`;

const result = await analyseResumeAgainstJob({
  resumeText: resume,
  jobId: "demo-retail-assistant",
  generateDocuments: true,
});

console.log("ANALYZE_SOURCE", result.source);
console.log("ANALYZE_MSG", result.message);
console.log("ANALYZE_SCORE", result.comparison.overlapScore);
console.log("ANALYZE_DOCS_SOURCE", result.documentsSource);
console.log("ANALYZE_HAS_DOCS", Boolean(result.documents?.tailoredResume));
console.log(
  "ANALYZE_SCORE_EXPLAIN",
  result.comparison.scoreExplanation?.slice(0, 120),
);

if (result.source !== "ai") {
  console.error("FAIL expected AI success, got", result.source, result.message);
  process.exit(1);
}
if (!/api\.groq\.com/i.test(result.message || "")) {
  console.error("FAIL diagnostics message should mention groq endpoint", result.message);
  process.exit(1);
}
if (!result.comparison.scoreExplanation) {
  console.error("FAIL missing scoreExplanation");
  process.exit(1);
}
if (result.documentsSource === "local-template") {
  if (!/local template/i.test(result.message || "")) {
    console.error("FAIL local-template must be disclosed", result.message);
    process.exit(1);
  }
  console.log("WARN used local-template drafts after AI analysis (disclosed)");
} else if (result.documentsSource !== "ai" || !documentsAreComplete(result.documents)) {
  console.error(
    "FAIL expected complete AI drafts",
    result.documentsSource,
    result.documents?.tailoredResume?.length,
    result.documents?.coverLetter?.length,
  );
  process.exit(1);
}

console.log("PASS groq live analysis");
