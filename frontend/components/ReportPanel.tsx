"use client";

import { Clipboard } from "lucide-react";

import { buildReportHtml, buildReportRows, buildReportText } from "@/lib/report";
import type { ApplicationResult } from "@/lib/types";

export function ReportPanel({ result }: { result: ApplicationResult }) {
  const rows = buildReportRows(result);
  const applicantCount = Math.max(result.applicants.length, 1);
  const labelWidth = applicantCount > 1 ? "w-[30%]" : "w-[47%]";
  const valueWidth = applicantCount > 1 ? "" : "w-[53%]";

  async function copyReport() {
    const html = buildReportHtml(result);
    const text = buildReportText(result);

    if ("ClipboardItem" in window) {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": new Blob([html], { type: "text/html" }),
          "text/plain": new Blob([text], { type: "text/plain" }),
        }),
      ]);
      return;
    }

    await navigator.clipboard.writeText(text);
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Email Report</h2>
          <p className="mt-1 text-sm text-slate-500">Copy-ready table generated from the editable review fields.</p>
        </div>
        <button
          type="button"
          onClick={copyReport}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
        >
          <Clipboard className="h-4 w-4" aria-hidden="true" />
          Copy Report
        </button>
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[760px] table-fixed border-collapse text-[16px] text-slate-900">
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <td className={`${labelWidth} whitespace-pre-line border-2 border-slate-950 px-1 py-1 align-middle font-bold leading-7`}>
                  {row.label}
                </td>
                {row.shared ? (
                  <td
                    colSpan={applicantCount}
                    className={`${valueWidth} whitespace-pre-line border-2 border-slate-950 px-2 py-1 text-center align-middle leading-7 ${row.tall ? "min-h-16" : ""}`}
                  >
                    <ReportValue value={row.values[0] || ""} emphasis={row.emphasis} />
                  </td>
                ) : (
                  row.values.map((value, index) => (
                    <td
                      key={`${row.label}-${index}`}
                      className={`whitespace-pre-line border-2 border-slate-950 px-2 py-1 text-center align-middle leading-7 ${row.tall ? "min-h-16" : ""}`}
                    >
                      <ReportValue value={value} emphasis={row.emphasis} />
                    </td>
                  ))
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ReportValue({ value, emphasis }: { value: string; emphasis?: boolean }) {
  if (emphasis) {
    return (
      <strong>
        <em>{value}</em>
      </strong>
    );
  }
  return value;
}
