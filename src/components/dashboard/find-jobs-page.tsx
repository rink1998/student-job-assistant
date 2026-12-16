"use client";

import { useMemo, useState } from "react";
import { DemoBanner } from "@/components/dashboard/demo-banner";
import { JobFiltersPanel } from "@/components/dashboard/job-filters";
import { JobList } from "@/components/dashboard/job-list";
import { PageHeader } from "@/components/ui/page-header";
import { useJobs } from "@/context/jobs-context";
import { DEFAULT_FILTERS, filterJobs } from "@/lib/jobs";
import type { JobFilters } from "@/types";

export function FindJobsPage() {
  const { jobs } = useJobs();
  const [filters, setFilters] = useState<JobFilters>({
    ...DEFAULT_FILTERS,
    query: "",
  });

  const filteredJobs = useMemo(
    () => filterJobs(jobs, filters),
    [jobs, filters],
  );

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <DemoBanner />
      <PageHeader
        title="Find Jobs"
        description="Search casual and part-time demo roles across Australian cities. Every listing is sample content for exploring the product."
      />

      <label className="block">
        <span className="sr-only">Search jobs</span>
        <input
          type="search"
          value={filters.query}
          onChange={(event) =>
            setFilters((current) => ({ ...current, query: event.target.value }))
          }
          placeholder="Search by title, skill, suburb, or company"
          className="h-12 w-full rounded-xl border border-border bg-white px-4 text-sm text-navy outline-none transition-[border-color,box-shadow] placeholder:text-navy-soft focus:border-accent/40 focus:ring-2 focus:ring-[var(--ring)]"
        />
      </label>

      <JobFiltersPanel
        filters={filters}
        onChange={setFilters}
        resultCount={filteredJobs.length}
      />

      <JobList
        jobs={filteredJobs}
        title="Matching demo roles"
        onResetFilters={() => setFilters({ ...DEFAULT_FILTERS })}
      />
    </div>
  );
}
