"use client";

import { Clipboard } from "lucide-react";

import { buildEmailReportText } from "@/lib/email-report";
import type { ApplicationResult } from "@/lib/types";

export function EmailReportPanel({ result }: { result: ApplicationResult }) {
  const emailReport = buildEmailReportText(result);

  async function copyEmailReport() {
    await navigator.clipboard.writeText(emailReport);
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Email Narrative</h2>
          <p className="mt-1 text-sm text-slate-500">Copy-ready plain email report generated from the review fields.</p>
        </div>
        <button
          type="button"
          onClick={copyEmailReport}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
        >
          <Clipboard className="h-4 w-4" aria-hidden="true" />
          Copy Email
        </button>
      </div>

      <textarea
        value={emailReport}
        readOnly
        className="mt-5 min-h-96 w-full resize-y rounded-lg border border-slate-200 bg-slate-50 p-4 font-sans text-sm leading-6 text-slate-800 outline-none"
      />
    </section>
  );
}
