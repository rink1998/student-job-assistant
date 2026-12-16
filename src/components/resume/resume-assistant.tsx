"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  FileUp,
  LoaderCircle,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { DemoBanner } from "@/components/dashboard/demo-banner";
import { AiSetupBanner } from "@/components/resume/ai-setup-banner";
import { AnalysisReport } from "@/components/resume/analysis-report";
import { EditableDocument } from "@/components/resume/editable-document";
import { ResumeStepper } from "@/components/resume/stepper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { useJobs } from "@/context/jobs-context";
import { formatHourlyPay } from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  AiProviderStatus,
  ExtractedResume,
  ResumeAnalysisResult,
} from "@/types/resume";

type Step = 1 | 2 | 3 | 4;

export function ResumeAssistant() {
  const { jobs } = useJobs();
  const [step, setStep] = useState<Step>(1);
  const [aiStatus, setAiStatus] = useState<AiProviderStatus | null>(null);
  const [extracted, setExtracted] = useState<ExtractedResume | null>(null);
  const [selectedJobId, setSelectedJobId] = useState("demo-retail-assistant");
  const [analysis, setAnalysis] = useState<ResumeAnalysisResult | null>(null);
  const [tailoredResume, setTailoredResume] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [analysing, setAnalysing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const selectedJob = useMemo(
    () => jobs.find((job) => job.id === selectedJobId) ?? null,
    [jobs, selectedJobId],
  );

  useEffect(() => {
    let cancelled = false;
    fetch("/api/resume/status")
      .then(async (response) => {
        if (!response.ok) throw new Error("status failed");
        return (await response.json()) as AiProviderStatus;
      })
      .then((status) => {
        if (!cancelled) setAiStatus(status);
      })
      .catch(() => {
        if (!cancelled) {
          setAiStatus({
            configured: false,
            provider: null,
            model: null,
            baseUrl: null,
            message:
              "Could not read AI configuration. Local analysis remains available.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const resetFromUpload = () => {
    setExtracted(null);
    setAnalysis(null);
    setTailoredResume("");
    setCoverLetter("");
    setError(null);
    setUploadProgress(0);
    setStep(1);
  };

  const handleFile = useCallback(async (file: File | null | undefined) => {
    if (!file) return;
    setUploading(true);
    setUploadProgress(12);
    setError(null);

    const progressTimer = window.setInterval(() => {
      setUploadProgress((current) =>
        current >= 88 ? current : current + 8,
      );
    }, 120);

    try {
      const formData = new FormData();
      formData.append("file", file);
      setUploadProgress(28);
      const response = await fetch("/api/resume/extract", {
        method: "POST",
        body: formData,
      });
      setUploadProgress(72);
      const payload = (await response.json()) as ExtractedResume & {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error || "Upload failed.");
      }
      setUploadProgress(100);
      setExtracted({
        fileName: payload.fileName,
        fileKind: payload.fileKind,
        characterCount: payload.characterCount,
        text: payload.text,
      });
      setAnalysis(null);
      setTailoredResume("");
      setCoverLetter("");
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
      setUploadProgress(0);
    } finally {
      window.clearInterval(progressTimer);
      setUploading(false);
    }
  }, []);

  const runAnalysis = async () => {
    if (!extracted || !selectedJobId) return;
    setAnalysing(true);
    setError(null);
    setStep(3);

    try {
      const response = await fetch("/api/resume/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeText: extracted.text,
          jobId: selectedJobId,
          generateDocuments: true,
        }),
      });
      const payload = (await response.json()) as ResumeAnalysisResult & {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error || "Analysis failed.");
      }
      setAnalysis(payload);
      setTailoredResume(payload.documents?.tailoredResume ?? "");
      setCoverLetter(payload.documents?.coverLetter ?? "");
      setStep(4);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed.");
      setStep(2);
    } finally {
      setAnalysing(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 sm:gap-6">
      <DemoBanner />
      <PageHeader
        title="Resume Assistant"
        description="Upload a PDF or DOCX, match it to a demo job, review a structured analysis report, then edit and export drafts as PDF or DOCX."
      />
      <AiSetupBanner status={aiStatus} />
      <ResumeStepper currentStep={step} />

      {error ? (
        <div
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
          role="alert"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <div>
            <p className="font-medium">Something went wrong</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      ) : null}

      {step === 1 ? (
        <section className="rounded-2xl border border-border bg-white p-4 shadow-[0_1px_2px_rgb(11_31_58_/_4%)] sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <FileUp className="size-4" aria-hidden />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-navy">
                Upload your resume
              </h2>
              <p className="mt-1 text-sm text-navy-muted">
                PDF or DOCX · max 5 MB · text-based files work best.
              </p>
            </div>
          </div>

          <label
            className={cn(
              "mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-12 text-center transition-colors sm:px-6 sm:py-14",
              dragActive
                ? "border-accent bg-accent-soft/60"
                : "border-border bg-surface/50 hover:border-accent/40 hover:bg-accent-soft/30",
              uploading && "pointer-events-none opacity-80",
            )}
            onDragEnter={(event) => {
              event.preventDefault();
              setDragActive(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={(event) => {
              event.preventDefault();
              setDragActive(false);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setDragActive(false);
              void handleFile(event.dataTransfer.files?.[0]);
            }}
          >
            <input
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              disabled={uploading}
              onChange={(event) => void handleFile(event.target.files?.[0])}
            />
            {uploading ? (
              <div className="w-full max-w-sm px-2">
                <LoaderCircle className="mx-auto size-6 animate-spin text-accent" />
                <p className="mt-3 text-sm font-medium text-navy">
                  Uploading & extracting text…
                </p>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-accent-soft">
                  <div
                    className="h-full rounded-full bg-accent transition-[width] duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-navy-soft">{uploadProgress}%</p>
              </div>
            ) : (
              <>
                <p className="text-sm font-medium text-navy">
                  Drop your resume here, or click to browse
                </p>
                <p className="mt-1 text-xs text-navy-soft">
                  Processed in memory — original file bytes are discarded.
                </p>
              </>
            )}
          </label>

          {!extracted && !uploading ? (
            <EmptyState
              icon={FileUp}
              title="No resume uploaded yet"
              description="Start by uploading a resume to unlock job matching, missing-skill insights, and editable drafts."
              className="mt-5 border-none bg-transparent py-8 shadow-none"
            />
          ) : null}
        </section>
      ) : null}

      {step >= 2 && extracted ? (
        <section className="rounded-2xl border border-border bg-white p-4 shadow-[0_1px_2px_rgb(11_31_58_/_4%)] sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="success">Extracted</Badge>
                <Badge>{extracted.fileKind.toUpperCase()}</Badge>
              </div>
              <h2 className="mt-2 break-all font-display text-lg font-semibold tracking-[-0.02em] text-navy">
                {extracted.fileName}
              </h2>
              <p className="mt-1 text-sm text-navy-muted">
                {extracted.characterCount.toLocaleString()} characters · original
                file not stored
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={resetFromUpload}>
              Replace file
            </Button>
          </div>
          <details className="mt-4 rounded-xl border border-border bg-surface/60 px-4 py-3">
            <summary className="cursor-pointer text-sm font-medium text-navy">
              Preview extracted text
            </summary>
            <pre className="mt-3 max-h-56 overflow-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-navy-muted">
              {extracted.text}
            </pre>
          </details>
        </section>
      ) : null}

      {step === 2 && extracted && !analysing ? (
        <section className="rounded-2xl border border-border bg-white p-4 shadow-[0_1px_2px_rgb(11_31_58_/_4%)] sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <BriefcaseBusiness className="size-4" aria-hidden />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-navy">
                Select a demo job
              </h2>
              <p className="mt-1 text-sm text-navy-muted">
                Compare your resume against a fictional sample listing.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {jobs.map((job) => {
              const active = job.id === selectedJobId;
              return (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => setSelectedJobId(job.id)}
                  className={cn(
                    "rounded-2xl border p-4 text-left transition-[border-color,box-shadow,background-color]",
                    active
                      ? "border-accent bg-accent-soft/50 shadow-[0_0_0_1px_rgb(0_102_255_/_20%)]"
                      : "border-border bg-white hover:border-accent/30",
                  )}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="warning">Demo</Badge>
                    <Badge tone="accent">{job.category}</Badge>
                  </div>
                  <p className="mt-2 font-display text-base font-semibold tracking-[-0.02em] text-navy">
                    {job.title}
                  </p>
                  <p className="mt-1 text-sm text-navy-muted">
                    {job.company} · {job.suburb}, {job.location}
                  </p>
                  <p className="mt-2 text-sm text-navy">
                    {job.employmentType} · {formatHourlyPay(job.hourlyPay)}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <Button onClick={() => void runAnalysis()} className="sm:min-w-48">
              <Sparkles className="size-4" aria-hidden />
              Analyse against job
            </Button>
            <Button variant="ghost" onClick={() => setStep(1)}>
              Back
            </Button>
          </div>
        </section>
      ) : null}

      {analysing ? (
        <section className="rounded-2xl border border-border bg-white p-8 text-center shadow-[0_1px_2px_rgb(11_31_58_/_4%)]">
          <LoaderCircle className="mx-auto size-7 animate-spin text-accent" />
          <h2 className="mt-4 font-display text-lg font-semibold text-navy">
            Analysing your resume
          </h2>
          <p className="mt-2 text-sm text-navy-muted">
            Comparing skills, education, experience and qualifications
            {selectedJob ? ` for ${selectedJob.title}` : ""}.
          </p>
          <div className="mx-auto mt-5 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-accent-soft">
            <div className="h-full w-2/3 animate-pulse rounded-full bg-accent" />
          </div>
        </section>
      ) : null}

      {step === 4 && analysis ? (
        <div className="space-y-5 sm:space-y-6">
          <AnalysisReport
            analysis={analysis}
            jobTitle={selectedJob?.title}
            aiStatus={aiStatus}
          />

          {!analysis.documents && !tailoredResume && !coverLetter ? (
            <EmptyState
              icon={Sparkles}
              title="No drafts generated"
              description="Document generation was unavailable for this run. Re-run analysis or configure an AI provider for richer drafts."
            />
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              <EditableDocument
                title="Tailored resume draft"
                subtitle={
                  analysis.documentsSource === "local-template" ||
                  analysis.source !== "ai"
                    ? "Local template draft — not AI-generated. Edit and export freely."
                    : "AI-generated draft — edit before using. Export as PDF or DOCX."
                }
                value={tailoredResume}
                onChange={setTailoredResume}
                filenameBase="tailored-resume-draft"
              />
              <EditableDocument
                title="Cover letter draft"
                subtitle={
                  analysis.documentsSource === "local-template" ||
                  analysis.source !== "ai"
                    ? "Local template draft — not AI-generated. Edit and export freely."
                    : "AI-generated draft — personalise before sending."
                }
                value={coverLetter}
                onChange={setCoverLetter}
                filenameBase="cover-letter-draft"
              />
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" onClick={() => setStep(2)}>
              Choose another job
            </Button>
            <Button variant="ghost" onClick={resetFromUpload}>
              Start over
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
