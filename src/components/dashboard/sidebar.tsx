"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import {
  Bookmark,
  FileText,
  LayoutDashboard,
  MessageSquare,
  Search,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { DASHBOARD_NAV } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const ICONS = {
  LayoutDashboard,
  Search,
  FileText,
  Bookmark,
  Sparkles,
  MessageSquare,
  Settings,
} as const;

type SidebarProps = {
  open: boolean;
  onClose: () => void;
};

function isActivePath(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Active styles apply only after mount so server HTML and the hydrated
 * client tree match (avoids pathname/className hydration mismatches).
 */
function useMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const mounted = useMounted();

  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-40 bg-navy/30 backdrop-blur-[2px] transition-opacity lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
        aria-hidden={!open}
      />

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[17.5rem] flex-col border-r border-border bg-white transition-transform duration-300 lg:static lg:z-auto lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <Link
            href="/dashboard"
            onClick={onClose}
            className="font-display text-[0.95rem] font-semibold tracking-[-0.02em] text-navy"
          >
            Student Job Assistant
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-navy-soft hover:bg-surface hover:text-navy lg:hidden"
            aria-label="Close navigation"
          >
            <X className="size-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Dashboard">
          {DASHBOARD_NAV.map((item) => {
            const Icon = ICONS[item.icon as keyof typeof ICONS];
            const active =
              mounted && isActivePath(pathname ?? "/dashboard", item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent-soft text-accent"
                    : "text-navy-muted hover:bg-surface hover:text-navy",
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-4">
          <div className="rounded-xl bg-surface px-3.5 py-3">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-navy-soft">
              Profile
            </p>
            <p className="mt-1 text-sm font-medium text-navy">International student</p>
            <p className="text-xs text-navy-muted">Sydney · Demo account</p>
          </div>
        </div>
      </aside>
    </>
  );
}
