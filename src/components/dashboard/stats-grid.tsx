import {
  Bookmark,
  BriefcaseBusiness,
  CalendarCheck2,
  FileCheck2,
} from "lucide-react";
import type { DashboardStats } from "@/types";

const STAT_ITEMS = [
  {
    key: "matchingJobs" as const,
    label: "Jobs matching your profile",
    icon: BriefcaseBusiness,
    hint: "Sydney · 75%+ demo match",
  },
  {
    key: "applicationsSubmitted" as const,
    label: "Applications submitted",
    icon: FileCheck2,
    hint: "Tracked in this demo",
  },
  {
    key: "interviewsScheduled" as const,
    label: "Interviews scheduled",
    icon: CalendarCheck2,
    hint: "Upcoming demo screens",
  },
  {
    key: "savedJobs" as const,
    label: "Saved jobs",
    icon: Bookmark,
    hint: "Synced on this device",
  },
];

export function StatsGrid({ stats }: { stats: DashboardStats }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {STAT_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <article
            key={item.key}
            className="rounded-2xl border border-border bg-white p-4 shadow-[0_1px_2px_rgb(11_31_58_/_4%),0_8px_24px_rgb(11_31_58_/_3%)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-navy-muted">{item.label}</p>
                <p className="mt-2 font-display text-3xl font-semibold tracking-[-0.04em] text-navy">
                  {stats[item.key]}
                </p>
                <p className="mt-1 text-xs text-navy-soft">{item.hint}</p>
              </div>
              <div className="flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <Icon className="size-4" aria-hidden />
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
