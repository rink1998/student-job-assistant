"use client";

import Link from "next/link";
import {
  Bookmark,
  BookmarkCheck,
  Building2,
  Clock3,
  MapPin,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useJobs } from "@/context/jobs-context";
import { formatHourlyPay } from "@/lib/format";
import type { Job } from "@/types";

type JobCardProps = {
  job: Job;
  compact?: boolean;
};

export function JobCard({ job, compact = false }: JobCardProps) {
  const { isSaved, toggleSave } = useJobs();
  const saved = isSaved(job.id);

  return (
    <article className="flex h-full flex-col rounded-2xl border border-border bg-white p-5 shadow-[0_1px_2px_rgb(11_31_58_/_4%),0_10px_28px_rgb(11_31_58_/_4%)] transition-[border-color,box-shadow] hover:border-accent/25 hover:shadow-[0_1px_2px_rgb(11_31_58_/_4%),0_16px_36px_rgb(11_31_58_/_7%)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="warning">Demo listing</Badge>
            <Badge tone="accent">{job.category}</Badge>
          </div>
          <h3 className="mt-3 font-display text-lg font-semibold tracking-[-0.03em] text-navy">
            {job.title}
          </h3>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-navy-muted">
            <Building2 className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{job.company}</span>
          </p>
        </div>

        <div
          className="shrink-0 rounded-xl bg-surface px-2.5 py-2 text-center"
          title="Demo match score — not a live ranking"
        >
          <p className="font-display text-lg font-semibold leading-none text-accent">
            {job.matchPercentage}%
          </p>
          <p className="mt-1 text-[0.65rem] font-medium uppercase tracking-[0.08em] text-navy-soft">
            Demo match
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-navy-muted">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="size-3.5" aria-hidden />
          {job.suburb}, {job.location}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Clock3 className="size-3.5" aria-hidden />
          {job.employmentType}
        </span>
        <span className="font-medium text-navy">{formatHourlyPay(job.hourlyPay)}</span>
      </div>

      {!compact ? (
        <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-navy-muted">
          {job.description}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-1.5">
        {job.skills.slice(0, compact ? 3 : 4).map((skill) => (
          <Badge key={skill}>{skill}</Badge>
        ))}
      </div>

      <div className="mt-auto flex flex-col gap-2 pt-5 sm:flex-row">
        <Button
          variant={saved ? "secondary" : "outline"}
          className="sm:flex-1"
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
        <Link
          href={`/dashboard/jobs/${job.id}`}
          className="inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-medium text-white transition-[background-color,transform] hover:bg-accent-hover active:scale-[0.98] sm:flex-1"
        >
          View details
        </Link>
      </div>
    </article>
  );
}
