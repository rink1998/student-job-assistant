import type { Metadata } from "next";
import { JobDetailPage } from "@/components/dashboard/job-detail-page";
import { DEMO_JOBS } from "@/lib/mock-jobs";

type PageProps = {
  params: Promise<{ id: string }>;
};

export function generateStaticParams() {
  return DEMO_JOBS.map((job) => ({ id: job.id }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const job = DEMO_JOBS.find((item) => item.id === id);
  return {
    title: job ? `${job.title} (Demo)` : "Job details",
  };
}

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  return <JobDetailPage jobId={id} />;
}
