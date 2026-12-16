"use client";

import { JobCard } from "@/components/dashboard/job-card";
import { getRecommendedJobs } from "@/lib/mock-jobs";

export function RecommendedJobs() {
  const jobs = getRecommendedJobs().slice(0, 3);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-display text-lg font-semibold tracking-[-0.03em] text-navy">
          Recommended for you
        </h2>
        <p className="mt-1 text-sm text-navy-muted">
          Curated from demo match scores for a Sydney student profile—not live
          AI ranking.
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {jobs.map((job) => (
          <JobCard key={job.id} job={job} compact />
        ))}
      </div>
    </section>
  );
}
