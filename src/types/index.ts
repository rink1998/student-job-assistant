export type NavItem = {
  label: string;
  href: string;
  icon: string;
};

export type EmploymentType = "Casual" | "Part-time";

export type ExperienceLevel = "No experience" | "Entry level" | "Some experience";

export type JobCategory =
  | "Retail"
  | "Warehouse"
  | "Hospitality"
  | "Customer Service"
  | "Administration";

export type JobLocation =
  | "Sydney"
  | "Melbourne"
  | "Brisbane"
  | "Perth"
  | "Adelaide";

export type ApplicationStatus =
  | "Draft"
  | "Submitted"
  | "Under review"
  | "Interview"
  | "Offer"
  | "Closed";

export type Job = {
  id: string;
  title: string;
  company: string;
  location: JobLocation;
  suburb: string;
  employmentType: EmploymentType;
  category: JobCategory;
  hourlyPay: number | null;
  description: string;
  skills: string[];
  experienceLevel: ExperienceLevel;
  /** Demo-only match score — not a live ranking. */
  matchPercentage: number;
  recommended: boolean;
  postedAt: string;
  isDemo: true;
};

export type JobFilters = {
  query: string;
  location: JobLocation | "All";
  category: JobCategory | "All";
  employmentType: EmploymentType | "All";
  minPay: number | null;
  experienceLevel: ExperienceLevel | "All";
};

export type Application = {
  id: string;
  jobId: string;
  status: ApplicationStatus;
  submittedAt: string;
  notes: string;
};

export type DashboardStats = {
  matchingJobs: number;
  applicationsSubmitted: number;
  interviewsScheduled: number;
  savedJobs: number;
};
