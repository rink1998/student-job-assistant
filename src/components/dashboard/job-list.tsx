"use client";

import Link from "next/link";
import { SearchX } from "lucide-react";
import { JobCard } from "@/components/dashboard/job-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { Job } from "@/types";

type JobListProps = {
  jobs: Job[];
  title?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  onResetFilters?: () => void;
};

export function JobList({
  jobs,
  title = "Job discovery",
  emptyTitle = "No demo jobs match these filters",
  emptyDescription = "Try widening location, pay, or category. All listings here are sample data for exploring the product.",
  onResetFilters,
}: JobListProps) {
  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <h2 className="font-display text-lg font-semibold tracking-[-0.03em] text-navy">
          {title}
        </h2>
      </div>

      {jobs.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={emptyTitle}
          description={emptyDescription}
          action={
            onResetFilters ? (
              <Button variant="outline" onClick={onResetFilters}>
                Clear filters
              </Button>
            ) : (
              <Link
                href="/dashboard/find-jobs"
                className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-white px-4 text-sm font-medium text-navy hover:bg-surface"
              >
                Browse all demo jobs
              </Link>
            )
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      )}
    </section>
  );
}
