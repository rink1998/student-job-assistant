import type { NavItem } from "@/types";

export const DASHBOARD_NAV: NavItem[] = [
  { label: "Overview", href: "/dashboard", icon: "LayoutDashboard" },
  { label: "Find Jobs", href: "/dashboard/find-jobs", icon: "Search" },
  { label: "My Applications", href: "/dashboard/applications", icon: "FileText" },
  { label: "Saved Jobs", href: "/dashboard/saved", icon: "Bookmark" },
  { label: "Resume Assistant", href: "/dashboard/resume", icon: "Sparkles" },
  {
    label: "Interview Preparation",
    href: "/dashboard/interview",
    icon: "MessageSquare",
  },
  { label: "Settings", href: "/dashboard/settings", icon: "Settings" },
];
