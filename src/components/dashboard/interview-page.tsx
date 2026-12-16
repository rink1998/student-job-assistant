"use client";

import Link from "next/link";
import { CalendarClock, MessageSquare } from "lucide-react";
import { DemoBanner } from "@/components/dashboard/demo-banner";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { useJobs } from "@/context/jobs-context";

export function InterviewPage() {
  const { applications, getJob } = useJobs();
  const interviews = applications.filter((app) => app.status === "Interview");

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <DemoBanner />
      <PageHeader
        title="Interview Preparation"
        description="Practise common student-job questions and keep demo interview bookings in view."
      />

      {interviews.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No interviews scheduled"
          description="When a demo application moves to Interview, it will show here with preparation prompts."
          action={
            <Link
              href="/dashboard/applications"
              className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-white px-4 text-sm font-medium text-navy hover:bg-surface"
            >
              View applications
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {interviews.map((application) => {
            const job = getJob(application.jobId);
            if (!job) return null;
            return (
              <article
                key={application.id}
                className="rounded-2xl border border-border bg-white p-5 shadow-[0_1px_2px_rgb(11_31_58_/_4%)]"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="accent">Interview</Badge>
                  <Badge tone="warning">Demo</Badge>
                </div>
                <h3 className="mt-3 font-display text-lg font-semibold tracking-[-0.03em] text-navy">
                  {job.title}
                </h3>
                <p className="mt-1 text-sm text-navy-muted">{job.company}</p>
                <p className="mt-3 flex items-start gap-2 text-sm text-navy-muted">
                  <CalendarClock className="mt-0.5 size-4 shrink-0 text-accent" />
                  {application.notes}
                </p>
                <ul className="mt-4 space-y-2 rounded-xl bg-surface px-4 py-3 text-sm text-navy-muted">
                  <li>Why do you want this casual role while studying?</li>
                  <li>How do you manage shifts around class timetables?</li>
                  <li>Describe a time you handled a difficult customer.</li>
                </ul>
                <Link
                  href={`/dashboard/jobs/${job.id}`}
                  className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover"
                >
                  Review role details
                </Link>
              </article>
            );
          })}

          <EmptyState
            icon={MessageSquare}
            title="Practice mode coming soon"
            description="Guided mock interviews with feedback will land here after the AI layer is connected."
            className="min-h-full"
          />
        </div>
      )}
    </div>
  );
}
