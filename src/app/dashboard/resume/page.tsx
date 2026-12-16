import type { Metadata } from "next";
import { ResumePage } from "@/components/dashboard/resume-page";

export const metadata: Metadata = {
  title: "Resume Assistant",
};

export default function Page() {
  return <ResumePage />;
}
