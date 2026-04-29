"use client";

import { Clipboard, RefreshCcw, Trash2 } from "lucide-react";

type Props = {
  summary: string;
  onRegenerate: () => void;
  onClear: () => void;
};

export function SummaryPanel({ summary, onRegenerate, onClear }: Props) {
  async function copySummary() {
    await navigator.clipboard.writeText(summary);
  }

  return (
    <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-6">
      <h2 className="text-lg font-semibold text-slate-900">Summary</h2>
      <textarea
        value={summary}
        readOnly
        className="mt-5 min-h-80 w-full resize-y rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-800 outline-none"
      />
      <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
        <button
          type="button"
          onClick={copySummary}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
        >
          <Clipboard className="h-4 w-4" aria-hidden="true" />
          Copy Summary
        </button>
        <button
          type="button"
          onClick={onRegenerate}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <RefreshCcw className="h-4 w-4" aria-hidden="true" />
          Regenerate Summary
        </button>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Clear Data
        </button>
      </div>
    </aside>
  );
}
