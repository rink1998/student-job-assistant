"use client";

import { useState } from "react";
import { DemoBanner } from "@/components/dashboard/demo-banner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

const inputClassName =
  "mt-1.5 h-11 w-full rounded-xl border border-border bg-white px-3.5 text-sm text-navy outline-none transition-[border-color,box-shadow] focus:border-accent/40 focus:ring-2 focus:ring-[var(--ring)]";

export function SettingsPage() {
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    name: "Alex Chen",
    email: "alex.chen.demo@example.com",
    city: "Sydney",
    visa: "Student visa (subclass 500) — demo",
    availability: "Weekday evenings + weekends",
  });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <DemoBanner />
      <PageHeader
        title="Settings"
        description="Manage your demo profile preferences. Changes stay on this device for now—no account backend yet."
      />

      <form
        className="space-y-5 rounded-2xl border border-border bg-white p-5 shadow-[0_1px_2px_rgb(11_31_58_/_4%)] sm:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          setSaved(true);
          window.setTimeout(() => setSaved(false), 2500);
        }}
      >
        <label className="block">
          <span className="text-sm font-medium text-navy">Full name</span>
          <input
            className={inputClassName}
            value={form.name}
            onChange={(event) =>
              setForm((current) => ({ ...current, name: event.target.value }))
            }
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-navy">Email</span>
          <input
            type="email"
            className={inputClassName}
            value={form.email}
            onChange={(event) =>
              setForm((current) => ({ ...current, email: event.target.value }))
            }
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-navy">Preferred city</span>
          <select
            className={inputClassName}
            value={form.city}
            onChange={(event) =>
              setForm((current) => ({ ...current, city: event.target.value }))
            }
          >
            {["Sydney", "Melbourne", "Brisbane", "Perth", "Adelaide"].map(
              (city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ),
            )}
          </select>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-navy">Visa context</span>
          <input
            className={inputClassName}
            value={form.visa}
            onChange={(event) =>
              setForm((current) => ({ ...current, visa: event.target.value }))
            }
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-navy">Typical availability</span>
          <textarea
            rows={3}
            className={`${inputClassName} h-auto py-3`}
            value={form.availability}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                availability: event.target.value,
              }))
            }
          />
        </label>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button type="submit">Save preferences</Button>
          {saved ? (
            <p className="text-sm font-medium text-accent" role="status">
              Demo preferences updated locally.
            </p>
          ) : null}
        </div>
      </form>
    </div>
  );
}
