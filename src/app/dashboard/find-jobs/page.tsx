import type { Metadata } from "next";
import { FindJobsPage } from "@/components/dashboard/find-jobs-page";

export const metadata: Metadata = {
  title: "Find Jobs",
};

export default function Page() {
  return <FindJobsPage />;
}
