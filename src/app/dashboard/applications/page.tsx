import type { Metadata } from "next";
import { ApplicationsPage } from "@/components/dashboard/applications-page";

export const metadata: Metadata = {
  title: "My Applications",
};

export default function Page() {
  return <ApplicationsPage />;
}
