import type { Metadata } from "next";
import { InterviewPage } from "@/components/dashboard/interview-page";

export const metadata: Metadata = {
  title: "Interview Preparation",
};

export default function Page() {
  return <InterviewPage />;
}
