"use client";

import { useMemo, useState } from "react";
import { DemoBanner } from "@/components/dashboard/demo-banner";
import { JobFiltersPanel } from "@/components/dashboard/job-filters";
import { JobList } from "@/components/dashboard/job-list";
import { RecommendedJobs } from "@/components/dashboard/recommended-jobs";
import { StatsGrid } from "@/components/dashboard/stats-grid";
import { WelcomeHeader } from "@/components/dashboard/welcome-header";
import { useJobs } from "@/context/jobs-context";
import { DEFAULT_FILTERS, filterJobs } from "@/lib/jobs";
import type { JobFilters } from "@/types";

export function OverviewDashboard() {
  const { jobs, stats } = useJobs();
  const [filters, setFilters] = useState<JobFilters>(DEFAULT_FILTERS);

  const filteredJobs = useMemo(
    () => filterJobs(jobs, filters),
    [jobs, filters],
  );

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 lg:gap-8">
      <DemoBanner />
      <WelcomeHeader filters={filters} onChange={setFilters} />
      <StatsGrid stats={stats} />
      <RecommendedJobs />
      <JobFiltersPanel
        filters={filters}
        onChange={setFilters}
        resultCount={filteredJobs.length}
      />
      <JobList
        jobs={filteredJobs}
        onResetFilters={() => setFilters({ ...DEFAULT_FILTERS })}
      />
    </div>
  );
}
