import { formatScheduleValue } from "./resultFormatting";
import { copyText } from "./clipboard";

export function exportCsv(name: string, rows: Record<string, unknown>[]) {
  const headers = Object.keys(rows[0] ?? { period: "", value: "" });
  const csv = [headers.join(","), ...rows.map((row) => headers.map((header) => csvCell(formatScheduleValue(header, row[header]))).join(","))].join("\n");
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${name}-schedule.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

export async function exportPdf(name: string, summary: Record<string, number | string>, rows: Record<string, unknown>[]) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text(`${name} Result`, 14, 18);
  doc.setFontSize(11);
  doc.text(`Generated: ${new Date().toLocaleString("en-IN")}`, 14, 28);

  let y = 42;
  Object.entries(summary).forEach(([label, value]) => {
    doc.text(pdfText(`${label}: ${value}`), 14, y);
    y += 8;
  });

  y += 6;
  doc.text("Schedule preview", 14, y);
  y += 8;
  rows.slice(0, 18).forEach((row) => {
    const parts = Object.entries(row).map(([key, value]) => pdfText(`${key}: ${formatScheduleValue(key, value)}`));
    wrapParts(parts, 85).forEach((line) => {
      if (y > 285) {
        doc.addPage();
        y = 18;
      }
      doc.text(line, 14, y);
      y += 7;
    });
  });

  doc.save(`${name}-result.pdf`);
}

// The PDF's built-in font has no rupee sign and prints a wrong character in front of the figure.
export function pdfText(value: string) {
  return value.replace(/\u20B9/g, "Rs ");
}

// Breaks a long row between fields, so no figure is ever cut short.
export function wrapParts(parts: string[], width: number) {
  const lines: string[] = [];
  parts.forEach((part) => {
    const last = lines[lines.length - 1];
    if (last !== undefined && `${last} | ${part}`.length <= width) lines[lines.length - 1] = `${last} | ${part}`;
    else lines.push(part);
  });
  return lines;
}

function csvCell(value: string) {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function printPage() {
  window.print();
}

export async function shareResult(title: string, text?: string) {
  const url = window.location.href;
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return true;
    } catch {
      return false;
    }
  }
  return copyText(text ? `${text}\n${url}` : url);
}
