import type { Job, JobFilters } from "@/types";

export const DEFAULT_FILTERS: JobFilters = {
  query: "",
  location: "Sydney",
  category: "All",
  employmentType: "All",
  minPay: null,
  experienceLevel: "All",
};

export function filterJobs(jobs: Job[], filters: JobFilters): Job[] {
  const query = filters.query.trim().toLowerCase();

  return jobs
    .filter((job) => {
      if (filters.location !== "All" && job.location !== filters.location) {
        return false;
      }
      if (filters.category !== "All" && job.category !== filters.category) {
        return false;
      }
      if (
        filters.employmentType !== "All" &&
        job.employmentType !== filters.employmentType
      ) {
        return false;
      }
      if (filters.minPay !== null) {
        if (job.hourlyPay === null || job.hourlyPay < filters.minPay) {
          return false;
        }
      }
      if (
        filters.experienceLevel !== "All" &&
        job.experienceLevel !== filters.experienceLevel
      ) {
        return false;
      }
      if (!query) return true;

      const haystack = [
        job.title,
        job.company,
        job.suburb,
        job.location,
        job.category,
        job.description,
        ...job.skills,
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    })
    .sort((a, b) => b.matchPercentage - a.matchPercentage);
}

export function countMatchingProfile(jobs: Job[]): number {
  return jobs.filter((job) => job.location === "Sydney" && job.matchPercentage >= 75)
    .length;
}
