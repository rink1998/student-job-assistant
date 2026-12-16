import type { Metadata } from "next";
import { SavedJobsPage } from "@/components/dashboard/saved-jobs-page";

export const metadata: Metadata = {
  title: "Saved Jobs",
};

export default function Page() {
  return <SavedJobsPage />;
}
