"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { DEMO_APPLICATIONS, DEMO_JOBS, getJobById } from "@/lib/mock-jobs";
import { countMatchingProfile } from "@/lib/jobs";
import type { Application, DashboardStats, Job } from "@/types";

const SAVED_STORAGE_KEY = "sja:saved-job-ids";
const DEFAULT_SAVED = ["demo-retail-assistant", "demo-hospitality-team"] as const;
const SERVER_SNAPSHOT = JSON.stringify([...DEFAULT_SAVED]);

type JobsContextValue = {
  jobs: Job[];
  applications: Application[];
  savedJobIds: string[];
  savedJobs: Job[];
  stats: DashboardStats;
  isSaved: (jobId: string) => boolean;
  toggleSave: (jobId: string) => void;
  getJob: (jobId: string) => Job | undefined;
};

const JobsContext = createContext<JobsContextValue | null>(null);

let memorySnapshot: string | null = null;
const listeners = new Set<() => void>();

function parseSavedIds(raw: string | null): string[] {
  if (!raw) return [...DEFAULT_SAVED];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [...DEFAULT_SAVED];
    const ids = parsed.filter((id): id is string => typeof id === "string");
    return ids.length > 0 ? ids : [...DEFAULT_SAVED];
  } catch {
    return [...DEFAULT_SAVED];
  }
}

/**
 * Client snapshot as a stable JSON string so Object.is comparisons are reliable
 * during hydration (array identity mismatches previously triggered warnings).
 */
function getClientSnapshot(): string {
  if (memorySnapshot !== null) return memorySnapshot;
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  const fromStorage = window.localStorage.getItem(SAVED_STORAGE_KEY);
  // Until the user has saved anything, mirror the server snapshot exactly.
  if (fromStorage === null) {
    memorySnapshot = SERVER_SNAPSHOT;
    return memorySnapshot;
  }
  memorySnapshot = JSON.stringify(parseSavedIds(fromStorage));
  return memorySnapshot;
}

function getServerSnapshot(): string {
  return SERVER_SNAPSHOT;
}

function writeSavedIds(next: string[]) {
  memorySnapshot = JSON.stringify(next);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(SAVED_STORAGE_KEY, memorySnapshot);
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === SAVED_STORAGE_KEY) {
      memorySnapshot = null;
      listener();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

export function JobsProvider({ children }: { children: ReactNode }) {
  const savedJobIdsJson = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const savedJobIds = useMemo(
    () => JSON.parse(savedJobIdsJson) as string[],
    [savedJobIdsJson],
  );

  const isSaved = useCallback(
    (jobId: string) => savedJobIds.includes(jobId),
    [savedJobIds],
  );

  const toggleSave = useCallback((jobId: string) => {
    const current = JSON.parse(getClientSnapshot()) as string[];
    const next = current.includes(jobId)
      ? current.filter((id) => id !== jobId)
      : [...current, jobId];
    writeSavedIds(next);
  }, []);

  const savedJobs = useMemo(
    () => DEMO_JOBS.filter((job) => savedJobIds.includes(job.id)),
    [savedJobIds],
  );

  const stats = useMemo<DashboardStats>(
    () => ({
      matchingJobs: countMatchingProfile(DEMO_JOBS),
      applicationsSubmitted: DEMO_APPLICATIONS.length,
      interviewsScheduled: DEMO_APPLICATIONS.filter(
        (app) => app.status === "Interview",
      ).length,
      savedJobs: savedJobIds.length,
    }),
    [savedJobIds],
  );

  const value = useMemo<JobsContextValue>(
    () => ({
      jobs: DEMO_JOBS,
      applications: DEMO_APPLICATIONS,
      savedJobIds,
      savedJobs,
      stats,
      isSaved,
      toggleSave,
      getJob: getJobById,
    }),
    [savedJobIds, savedJobs, stats, isSaved, toggleSave],
  );

  return <JobsContext.Provider value={value}>{children}</JobsContext.Provider>;
}

export function useJobs() {
  const context = useContext(JobsContext);
  if (!context) {
    throw new Error("useJobs must be used within JobsProvider");
  }
  return context;
}
