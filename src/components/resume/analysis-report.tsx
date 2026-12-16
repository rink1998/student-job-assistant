import { Badge } from "@/components/ui/badge";
import type { AiProviderStatus, ResumeAnalysisResult } from "@/types/resume";

type AnalysisReportProps = {
  analysis: ResumeAnalysisResult;
  jobTitle?: string;
  aiStatus?: AiProviderStatus | null;
};

function customerFacingMessage(analysis: ResumeAnalysisResult): string {
  if (analysis.source === "ai") {
    if (analysis.documentsSource === "local-template") {
      return "AI analysis completed. Editable drafts used a local template because the model did not return complete documents.";
    }
    return "AI-powered resume analysis completed successfully.";
  }

  if (analysis.message && /fell back|AI request failed/i.test(analysis.message)) {
    return "Analysis completed with local rules because AI was unavailable. Drafts are local templates.";
  }

  return "Local rule-based analysis completed successfully.";
}

export function AnalysisReport({
  analysis,
  jobTitle,
  aiStatus = null,
}: AnalysisReportProps) {
  const { profile, comparison, source, message } = analysis;
  const customerMessage = customerFacingMessage(analysis);

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_1px_2px_rgb(11_31_58_/_4%),0_12px_28px_rgb(11_31_58_/_4%)]">
      <div className="border-b border-border bg-[linear-gradient(135deg,#ffffff_0%,#e8f1ff_100%)] px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={source === "ai" ? "success" : "warning"}>
            {source === "ai" ? "AI analysis" : "Local rule-based"}
          </Badge>
          {jobTitle ? <Badge tone="accent">{jobTitle}</Badge> : null}
        </div>
        <h2 className="mt-3 font-display text-xl font-semibold tracking-[-0.03em] text-navy">
          Resume analysis report
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-navy-muted">
          {customerMessage}
        </p>
        {profile.summary && source === "ai" ? (
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-navy">
            {profile.summary}
          </p>
        ) : null}
        {profile.summary && source !== "ai" && !/not AI analysis/i.test(profile.summary) ? (
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-navy">
            {profile.summary}
          </p>
        ) : null}
      </div>

      <div className="grid gap-3 border-b border-border p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-4">
        <Metric label="Overlap score" value={`${comparison.overlapScore}%`} />
        <Metric label="Matched skills" value={String(comparison.matchedSkills.length)} />
        <Metric label="Partial matches" value={String(comparison.partialSkills.length)} />
        <Metric label="Missing skills" value={String(comparison.missingSkills.length)} />
      </div>

      {comparison.scoreExplanation ? (
        <div className="border-b border-border px-5 py-3 sm:px-6">
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-navy-soft">
            How this score is calculated
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-navy-muted">
            {comparison.scoreExplanation}
          </p>
        </div>
      ) : null}

      {analysis.documentsSource === "local-template" ? (
        <div
          className="border-b border-amber-200 bg-amber-50/80 px-5 py-3 text-sm text-amber-950 sm:px-6"
          role="status"
        >
          Draft documents came from a <strong>local template</strong>, not AI
          generation. You can still edit and export them.
        </div>
      ) : null}

      <div className="grid gap-4 p-5 sm:p-6 lg:grid-cols-2">
        <SkillGroup
          title="Matched skills"
          empty="No exact matches yet."
          tone="success"
          items={comparison.matchedSkills}
        />
        <SkillGroup
          title="Partially matched skills"
          empty="No partial matches."
          tone="warning"
          items={comparison.partialSkills.map((item) =>
            item.note ? `${item.skill} — ${item.note}` : item.skill,
          )}
        />
        <SkillGroup
          title="Missing skills"
          empty="No missing skills flagged."
          tone="warning"
          items={comparison.missingSkills}
        />
        <SkillGroup
          title="Skills detected in resume"
          empty="No skills detected."
          items={profile.skills}
        />
        <SkillGroup title="Education" empty="None detected." items={profile.education} />
        <SkillGroup
          title="Experience signals"
          empty="None detected."
          items={profile.experience}
        />
        <SkillGroup
          title="Qualifications"
          empty="None detected."
          items={profile.qualifications}
          className="lg:col-span-2"
        />
      </div>

      <div className="border-t border-border px-5 py-5 sm:px-6">
        <h3 className="font-display text-base font-semibold tracking-[-0.02em] text-navy">
          Improvement recommendations
        </h3>
        <ul className="mt-3 space-y-2">
          {[...comparison.recommendations, ...comparison.improvementSuggestions].map(
            (item) => (
              <li
                key={item}
                className="rounded-xl bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-navy-muted"
              >
                {item}
              </li>
            ),
          )}
        </ul>
      </div>

      <details className="border-t border-border bg-surface/40 px-5 py-4 sm:px-6">
        <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.1em] text-navy-soft">
          Developer diagnostics
        </summary>
        <dl className="mt-3 space-y-2 font-mono text-xs leading-relaxed text-navy-muted">
          <div>
            <dt className="inline text-navy-soft">Analysis source: </dt>
            <dd className="inline text-navy">{source}</dd>
          </div>
          {aiStatus?.provider ? (
            <div>
              <dt className="inline text-navy-soft">Configured provider: </dt>
              <dd className="inline text-navy">{aiStatus.provider}</dd>
            </div>
          ) : null}
          {aiStatus?.model ? (
            <div>
              <dt className="inline text-navy-soft">Configured model: </dt>
              <dd className="inline text-navy">{aiStatus.model}</dd>
            </div>
          ) : null}
          {aiStatus?.baseUrl ? (
            <div>
              <dt className="inline text-navy-soft">Endpoint: </dt>
              <dd className="inline break-all text-navy">{aiStatus.baseUrl}</dd>
            </div>
          ) : null}
          {analysis.documentsSource ? (
            <div>
              <dt className="inline text-navy-soft">Documents source: </dt>
              <dd className="inline text-navy">{analysis.documentsSource}</dd>
            </div>
          ) : null}
          {message ? (
            <div>
              <dt className="block text-navy-soft">Provider message</dt>
              <dd className="mt-1 whitespace-pre-wrap break-words text-navy">
                {message}
              </dd>
            </div>
          ) : null}
        </dl>
      </details>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface/70 px-4 py-3">
      <p className="text-xs font-medium uppercase tracking-[0.08em] text-navy-soft">
        {label}
      </p>
      <p className="mt-1 font-display text-2xl font-semibold tracking-[-0.03em] text-navy">
        {value}
      </p>
    </div>
  );
}

function SkillGroup({
  title,
  items,
  empty,
  tone = "neutral",
  className,
}: {
  title: string;
  items: string[];
  empty: string;
  tone?: "neutral" | "success" | "warning";
  className?: string;
}) {
  return (
    <div className={className}>
      <h3 className="font-display text-sm font-semibold tracking-[-0.02em] text-navy">
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-navy-soft">{empty}</p>
      ) : (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {items.map((item) => (
            <Badge key={item} tone={tone} className="max-w-full whitespace-normal text-left">
              {item}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
