import { cn } from "@/lib/utils";

const STEPS = [
  { id: 1, label: "Upload" },
  { id: 2, label: "Select job" },
  { id: 3, label: "Analyse" },
  { id: 4, label: "Edit & download" },
] as const;

export function ResumeStepper({ currentStep }: { currentStep: number }) {
  return (
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {STEPS.map((step) => {
        const active = currentStep === step.id;
        const complete = currentStep > step.id;
        return (
          <li
            key={step.id}
            className={cn(
              "rounded-xl border px-3 py-2.5 text-sm",
              active && "border-accent/30 bg-accent-soft text-accent",
              complete && "border-border bg-white text-navy",
              !active && !complete && "border-border bg-white text-navy-soft",
            )}
          >
            <span className="block text-[0.65rem] font-semibold uppercase tracking-[0.12em]">
              Step {step.id}
            </span>
            <span className="font-medium">{step.label}</span>
          </li>
        );
      })}
    </ol>
  );
}
