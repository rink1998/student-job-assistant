import { KeyRound } from "lucide-react";
import type { AiProviderStatus } from "@/types/resume";

/**
 * Customer-facing setup banner only. Provider, model, and endpoint details
 * belong in AnalysisReport developer diagnostics — not here.
 */
export function AiSetupBanner({ status }: { status: AiProviderStatus | null }) {
  if (!status) return null;

  if (status.configured) {
    return (
      <div className="flex items-start gap-2.5 rounded-xl border border-emerald-100 bg-emerald-50/80 px-3.5 py-2.5 text-sm text-emerald-900">
        <KeyRound className="mt-0.5 size-4 shrink-0" aria-hidden />
        <div className="space-y-1">
          <p className="font-medium">AI configured</p>
          <p className="text-emerald-900/90">{status.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-950">
      <KeyRound className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="space-y-1">
        <p className="font-medium">AI not configured</p>
        <p className="text-amber-900/90">{status.message}</p>
      </div>
    </div>
  );
}
