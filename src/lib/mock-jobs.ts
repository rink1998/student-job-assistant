import type { Application, Job } from "@/types";

/**
 * Fictional demo listings only — not real employers or live vacancies.
 * Company names are invented for product demos.
 */
export const DEMO_JOBS: Job[] = [
  {
    id: "demo-retail-assistant",
    title: "Retail Assistant",
    company: "Harbour Lane Retail Co. (Demo)",
    location: "Sydney",
    suburb: "Bondi Junction",
    employmentType: "Casual",
    category: "Retail",
    hourlyPay: 28.5,
    description:
      "Support customers on the floor, restock displays, and keep the store presentation sharp during peak trading hours. Ideal for students who enjoy a friendly, fast-paced retail environment around Eastern Suburbs shifts.",
    skills: ["Customer service", "Cash handling", "Teamwork", "Availability weekends"],
    experienceLevel: "Entry level",
    matchPercentage: 92,
    recommended: true,
    postedAt: "2026-03-10",
    isDemo: true,
  },
  {
    id: "demo-warehouse-assistant",
    title: "Warehouse Assistant",
    company: "Metro Pack Logistics (Demo)",
    location: "Sydney",
    suburb: "Alexandria",
    employmentType: "Part-time",
    category: "Warehouse",
    hourlyPay: 31.0,
    description:
      "Pick, pack, and stage orders in a modern fulfilment hub. Training provided on scanners and safety. Flexible afternoon blocks that suit lecture-heavy weeks.",
    skills: ["Manual handling", "Attention to detail", "Safety awareness", "Punctuality"],
    experienceLevel: "No experience",
    matchPercentage: 88,
    recommended: true,
    postedAt: "2026-03-11",
    isDemo: true,
  },
  {
    id: "demo-hospitality-team",
    title: "Hospitality Team Member",
    company: "Coastal Kitchen Group (Demo)",
    location: "Sydney",
    suburb: "Surry Hills",
    employmentType: "Casual",
    category: "Hospitality",
    hourlyPay: 29.75,
    description:
      "Join a busy café floor: take orders, clear tables, and keep service flowing. Looking for reliable students who communicate well and can work evenings or weekends.",
    skills: ["Food service", "Communication", "Multitasking", "RSA preferred"],
    experienceLevel: "Some experience",
    matchPercentage: 85,
    recommended: true,
    postedAt: "2026-03-09",
    isDemo: true,
  },
  {
    id: "demo-customer-service",
    title: "Customer Service Assistant",
    company: "Bridgeview Support Desk (Demo)",
    location: "Sydney",
    suburb: "Parramatta",
    employmentType: "Part-time",
    category: "Customer Service",
    hourlyPay: 30.25,
    description:
      "Handle inbound enquiries by phone and chat, resolve simple account questions, and escalate with clear notes. Structured roster with weekday daytime options near Western Sydney campuses.",
    skills: ["Active listening", "CRM basics", "Written English", "Problem solving"],
    experienceLevel: "Entry level",
    matchPercentage: 81,
    recommended: false,
    postedAt: "2026-03-08",
    isDemo: true,
  },
  {
    id: "demo-admin-assistant",
    title: "Administration Assistant",
    company: "Northside Admin Partners (Demo)",
    location: "Sydney",
    suburb: "Chatswood",
    employmentType: "Part-time",
    category: "Administration",
    hourlyPay: 32.0,
    description:
      "Help a small professional office with inbox triage, scheduling, document prep, and front-desk cover. Quiet environment with clear SOPs—great if you prefer structured desk work.",
    skills: ["Microsoft Office", "Organisation", "Email etiquette", "Confidentiality"],
    experienceLevel: "Entry level",
    matchPercentage: 79,
    recommended: true,
    postedAt: "2026-03-12",
    isDemo: true,
  },
  {
    id: "demo-retail-melbourne",
    title: "Retail Assistant",
    company: "Laneway Goods Collective (Demo)",
    location: "Melbourne",
    suburb: "Carlton",
    employmentType: "Casual",
    category: "Retail",
    hourlyPay: 28.0,
    description:
      "Welcome guests, process sales, and maintain visual merchandising in a compact CBD-adjacent store. Demo listing for multi-city filter testing.",
    skills: ["POS systems", "Customer service", "Visual merchandising"],
    experienceLevel: "No experience",
    matchPercentage: 74,
    recommended: false,
    postedAt: "2026-03-07",
    isDemo: true,
  },
  {
    id: "demo-hospitality-brisbane",
    title: "Hospitality Team Member",
    company: "Riverbend Dining Co. (Demo)",
    location: "Brisbane",
    suburb: "South Bank",
    employmentType: "Casual",
    category: "Hospitality",
    hourlyPay: 27.5,
    description:
      "Support lunch and dinner service in a high-volume venue. Demo listing included so location filters feel realistic across cities.",
    skills: ["Teamwork", "Cash handling", "Guest service"],
    experienceLevel: "Entry level",
    matchPercentage: 70,
    recommended: false,
    postedAt: "2026-03-06",
    isDemo: true,
  },
];

export const DEMO_APPLICATIONS: Application[] = [
  {
    id: "app-1",
    jobId: "demo-retail-assistant",
    status: "Under review",
    submittedAt: "2026-03-11",
    notes: "Applied with tailored retail cover note (demo).",
  },
  {
    id: "app-2",
    jobId: "demo-warehouse-assistant",
    status: "Interview",
    submittedAt: "2026-03-10",
    notes: "Phone screen booked Thursday 4:30pm AEST (demo).",
  },
  {
    id: "app-3",
    jobId: "demo-admin-assistant",
    status: "Submitted",
    submittedAt: "2026-03-12",
    notes: "Resume version B attached (demo).",
  },
];

export function getJobById(id: string): Job | undefined {
  return DEMO_JOBS.find((job) => job.id === id);
}

export function getRecommendedJobs(): Job[] {
  return DEMO_JOBS.filter((job) => job.recommended).sort(
    (a, b) => b.matchPercentage - a.matchPercentage,
  );
}
