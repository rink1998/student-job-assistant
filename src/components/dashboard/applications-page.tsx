"use client";

import Link from "next/link";
import { FileText } from "lucide-react";
import { DemoBanner } from "@/components/dashboard/demo-banner";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { useJobs } from "@/context/jobs-context";
import { formatPostedDate } from "@/lib/format";
import type { ApplicationStatus } from "@/types";

function statusTone(status: ApplicationStatus) {
  switch (status) {
    case "Interview":
      return "accent" as const;
    case "Offer":
      return "success" as const;
    case "Under review":
      return "warning" as const;
    default:
      return "neutral" as const;
  }
}

export function ApplicationsPage() {
  const { applications, getJob } = useJobs();

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <DemoBanner />
      <PageHeader
        title="My Applications"
        description="Track demo applications from draft to interview. Statuses are sample workflow data only."
      />

      {applications.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No applications yet"
          description="When you start applying, your pipeline will appear here with status updates and notes."
          action={
            <Link
              href="/dashboard/find-jobs"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover"
            >
              Find demo jobs
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_1px_2px_rgb(11_31_58_/_4%)]">
          <ul className="divide-y divide-border">
            {applications.map((application) => {
              const job = getJob(application.jobId);
              if (!job) return null;

              return (
                <li
                  key={application.id}
                  className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-semibold tracking-[-0.02em] text-navy">
                        {job.title}
                      </h3>
                      <Badge tone={statusTone(application.status)}>
                        {application.status}
                      </Badge>
                      <Badge tone="warning">Demo</Badge>
                    </div>
                    <p className="mt-1 text-sm text-navy-muted">
                      {job.company} · {job.suburb}, {job.location}
                    </p>
                    <p className="mt-2 text-sm text-navy-soft">
                      Submitted {formatPostedDate(application.submittedAt)} ·{" "}
                      {application.notes}
                    </p>
                  </div>
                  <Link
                    href={`/dashboard/jobs/${job.id}`}
                    className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-border px-4 text-sm font-medium text-navy hover:bg-surface"
                  >
                    View role
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
