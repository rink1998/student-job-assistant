"use client";

import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from "docx";
import { jsPDF } from "jspdf";

function splitBlocks(content: string): string[] {
  return content
    .replace(/\r\n/g, "\n")
    .split(/\n/)
    .map((line) => line.trimEnd());
}

function isHeading(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  if (/^[A-Z][A-Z0-9 /&()-]{3,}$/.test(trimmed)) return true;
  return [
    "PROFESSIONAL SUMMARY",
    "KEY SKILLS",
    "SELECTED EXPERIENCE",
    "EXPERIENCE",
    "EDUCATION",
    "QUALIFICATIONS",
    "NOTES TO IMPROVE",
    "COVER LETTER DRAFT",
    "TAILORED RESUME DRAFT",
  ].some((heading) => trimmed.toUpperCase().startsWith(heading));
}

/** Browser download helper — exported so tests can assert click + object URL flow. */
export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body?.appendChild?.(anchor);
  anchor.click();
  anchor.remove?.();
  URL.revokeObjectURL(url);
}

export async function buildDocxBlob(
  content: string,
  title: string,
): Promise<Blob> {
  const lines = splitBlocks(content);
  const children: Paragraph[] = [
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: title,
          bold: true,
          color: "0B1F3A",
          font: "Calibri",
          size: 32,
        }),
      ],
    }),
  ];

  for (const line of lines) {
    if (!line.trim()) {
      children.push(new Paragraph({ children: [] }));
      continue;
    }

    if (isHeading(line)) {
      children.push(
        new Paragraph({
          spacing: { before: 240, after: 80 },
          children: [
            new TextRun({
              text: line.trim(),
              bold: true,
              color: "0B1F3A",
              font: "Calibri",
              size: 24,
            }),
          ],
        }),
      );
      continue;
    }

    const bullet = /^[•\-*]\s+/.test(line.trim());
    const text = line.trim().replace(/^[•\-*]\s+/, "");
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        indent: bullet ? { left: 360 } : undefined,
        children: [
          new TextRun({
            text: bullet ? `• ${text}` : text,
            font: "Calibri",
            size: 22,
            color: "1F2937",
          }),
        ],
      }),
    );
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 720, bottom: 720, left: 720, right: 720 },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}

export function buildPdfBlob(content: string, title: string): Blob {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(11, 31, 58);
  const titleLines = doc.splitTextToSize(title, maxWidth);
  ensureSpace(titleLines.length * 20 + 12);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 20 + 10;

  doc.setDrawColor(0, 102, 255);
  doc.setLineWidth(1.2);
  doc.line(margin, y, pageWidth - margin, y);
  y += 16;

  for (const raw of splitBlocks(content)) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      y += 8;
      continue;
    }

    if (isHeading(line)) {
      ensureSpace(28);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(11, 31, 58);
      const headingLines = doc.splitTextToSize(line.trim(), maxWidth);
      doc.text(headingLines, margin, y);
      y += headingLines.length * 16 + 6;
      continue;
    }

    const bullet = /^[•\-*]\s+/.test(line.trim());
    const text = line.trim().replace(/^[•\-*]\s+/, "");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(31, 41, 55);
    const bodyLines = doc.splitTextToSize(
      bullet ? `• ${text}` : text,
      maxWidth - (bullet ? 10 : 0),
    );
    ensureSpace(bodyLines.length * 14 + 4);
    doc.text(bodyLines, margin + (bullet ? 10 : 0), y);
    y += bodyLines.length * 14 + 3;
  }

  return doc.output("blob");
}

export async function downloadDocxDocument(
  content: string,
  filename: string,
  title: string,
): Promise<void> {
  const blob = await buildDocxBlob(content, title);
  triggerDownload(
    blob,
    filename.endsWith(".docx") ? filename : `${filename}.docx`,
  );
}

export async function downloadPdfDocument(
  content: string,
  filename: string,
  title: string,
): Promise<void> {
  const blob = buildPdfBlob(content, title);
  triggerDownload(blob, filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
}

export function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  triggerDownload(
    blob,
    filename.endsWith(".txt") ? filename : `${filename}.txt`,
  );
}
