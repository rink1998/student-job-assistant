"use client";

import Link from "next/link";
import { Bookmark } from "lucide-react";
import { DemoBanner } from "@/components/dashboard/demo-banner";
import { JobList } from "@/components/dashboard/job-list";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { useJobs } from "@/context/jobs-context";

export function SavedJobsPage() {
  const { savedJobs } = useJobs();

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <DemoBanner />
      <PageHeader
        title="Saved Jobs"
        description="Roles you’ve bookmarked on this device. Saving is local for now—no account sync yet."
      />

      {savedJobs.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="Nothing saved yet"
          description="Tap Save job on any demo listing to build a shortlist you can revisit quickly."
          action={
            <Link
              href="/dashboard/find-jobs"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover"
            >
              Browse demo jobs
            </Link>
          }
        />
      ) : (
        <JobList
          jobs={savedJobs}
          title={`${savedJobs.length} saved demo role${savedJobs.length === 1 ? "" : "s"}`}
        />
      )}
    </div>
  );
}
