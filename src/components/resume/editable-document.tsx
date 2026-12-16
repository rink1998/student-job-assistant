"use client";

import { useState } from "react";
import { Download, FileText, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  downloadDocxDocument,
  downloadPdfDocument,
  downloadTextFile,
} from "@/lib/resume/export-document";

type EditableDocumentProps = {
  title: string;
  subtitle: string;
  value: string;
  onChange: (value: string) => void;
  filenameBase: string;
};

export function EditableDocument({
  title,
  subtitle,
  value,
  onChange,
  filenameBase,
}: EditableDocumentProps) {
  const [exporting, setExporting] = useState<"pdf" | "docx" | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const runExport = async (format: "pdf" | "docx") => {
    if (!value.trim()) return;
    setExporting(format);
    setExportError(null);
    try {
      if (format === "pdf") {
        await downloadPdfDocument(value, `${filenameBase}.pdf`, title);
      } else {
        await downloadDocxDocument(value, `${filenameBase}.docx`, title);
      }
    } catch (error) {
      setExportError(
        error instanceof Error
          ? error.message
          : `Could not export ${format.toUpperCase()}.`,
      );
    } finally {
      setExporting(null);
    }
  };

  return (
    <section className="flex h-full flex-col rounded-2xl border border-border bg-white p-4 shadow-[0_1px_2px_rgb(11_31_58_/_4%)] sm:p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-semibold tracking-[-0.02em] text-navy">
            {title}
          </h3>
          <p className="mt-1 text-sm text-navy-muted">{subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadTextFile(`${filenameBase}.txt`, value)}
            disabled={!value.trim() || exporting !== null}
          >
            <FileText className="size-3.5" aria-hidden />
            TXT
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void runExport("docx")}
            disabled={!value.trim() || exporting !== null}
          >
            {exporting === "docx" ? (
              <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <Download className="size-3.5" aria-hidden />
            )}
            DOCX
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void runExport("pdf")}
            disabled={!value.trim() || exporting !== null}
          >
            {exporting === "pdf" ? (
              <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <Download className="size-3.5" aria-hidden />
            )}
            PDF
          </Button>
        </div>
      </div>

      {exportError ? (
        <p className="mt-3 text-sm text-red-700" role="alert">
          {exportError}
        </p>
      ) : null}

      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={18}
        className="mt-4 min-h-[240px] w-full flex-1 resize-y rounded-xl border border-border bg-surface/40 px-3.5 py-3 font-mono text-sm leading-relaxed text-navy outline-none transition-[border-color,box-shadow] focus:border-accent/40 focus:bg-white focus:ring-2 focus:ring-[var(--ring)] sm:min-h-[280px]"
        aria-label={title}
      />
    </section>
  );
}
