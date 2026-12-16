import Link from "next/link";

export default function JobNotFound() {
  return (
    <div className="mx-auto flex min-h-[50vh] w-full max-w-lg flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-medium text-accent">Demo listing</p>
      <h1 className="mt-2 font-display text-2xl font-semibold tracking-[-0.03em] text-navy">
        Job not found
      </h1>
      <p className="mt-2 text-sm text-navy-muted">
        This demo role doesn’t exist or the link is outdated.
      </p>
      <Link
        href="/dashboard/find-jobs"
        className="mt-6 inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover"
      >
        Back to Find Jobs
      </Link>
    </div>
  );
}
