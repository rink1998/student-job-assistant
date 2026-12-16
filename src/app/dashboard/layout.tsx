import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { JobsProvider } from "@/context/jobs-context";

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "Student Job Assistant dashboard for discovering demo casual and part-time roles in Australia.",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <JobsProvider>
      <DashboardShell>{children}</DashboardShell>
    </JobsProvider>
  );
}
