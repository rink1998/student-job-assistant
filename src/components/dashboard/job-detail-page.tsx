"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Building2,
  Clock3,
  MapPin,
} from "lucide-react";
import { DemoBanner } from "@/components/dashboard/demo-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useJobs } from "@/context/jobs-context";
import { formatHourlyPay, formatPostedDate } from "@/lib/format";

export function JobDetailPage({ jobId }: { jobId: string }) {
  const { getJob, isSaved, toggleSave } = useJobs();
  const job = getJob(jobId);

  if (!job) {
    notFound();
    return null;
  }

  const saved = isSaved(job.id);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <DemoBanner />

      <Link
        href="/dashboard/find-jobs"
        className="inline-flex w-fit items-center gap-2 text-sm font-medium text-navy-muted transition-colors hover:text-navy"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Back to Find Jobs
      </Link>

      <article className="rounded-2xl border border-border bg-white p-6 shadow-[0_1px_2px_rgb(11_31_58_/_4%),0_12px_32px_rgb(11_31_58_/_5%)] sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="warning">Demo listing</Badge>
          <Badge tone="accent">{job.category}</Badge>
          <Badge>{job.experienceLevel}</Badge>
        </div>

        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-[-0.04em] text-navy">
              {job.title}
            </h1>
            <p className="mt-2 flex items-center gap-1.5 text-navy-muted">
              <Building2 className="size-4" aria-hidden />
              {job.company}
            </p>
          </div>
          <div
            className="rounded-2xl bg-accent-soft px-4 py-3 text-center"
            title="Demo match score — not a live ranking"
          >
            <p className="font-display text-2xl font-semibold text-accent">
              {job.matchPercentage}%
            </p>
            <p className="text-xs font-medium uppercase tracking-[0.1em] text-navy-soft">
              Demo match
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-navy-muted">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-4" aria-hidden />
            {job.suburb}, {job.location}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock3 className="size-4" aria-hidden />
            {job.employmentType}
          </span>
          <span className="font-medium text-navy">
            {formatHourlyPay(job.hourlyPay)}
          </span>
          <span>Posted {formatPostedDate(job.postedAt)}</span>
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Button
            variant={saved ? "secondary" : "outline"}
            onClick={() => toggleSave(job.id)}
            aria-pressed={saved}
          >
            {saved ? (
              <BookmarkCheck className="size-4" aria-hidden />
            ) : (
              <Bookmark className="size-4" aria-hidden />
            )}
            {saved ? "Saved" : "Save job"}
          </Button>
          <Button disabled title="Applications connect in a later milestone">
            Apply (coming soon)
          </Button>
        </div>

        <div className="mt-8 space-y-6 border-t border-border pt-8">
          <section>
            <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-navy">
              About this role
            </h2>
            <p className="mt-3 text-[0.95rem] leading-relaxed text-navy-muted">
              {job.description}
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-navy">
              Skills required
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {job.skills.map((skill) => (
                <Badge key={skill}>{skill}</Badge>
              ))}
            </div>
          </section>

          <section className="rounded-xl bg-surface px-4 py-3 text-sm text-navy-muted">
            This is fictional demo content for Student Job Assistant. It does not
            represent a real employer, vacancy, or guarantee of availability.
          </section>
        </div>
      </article>
    </div>
  );
}
