import { AlertTriangle } from "lucide-react";

export function WarningsList({ warnings }: { warnings: string[] }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Warnings</h2>
      {warnings.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">No warnings detected</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {warnings.map((warning) => (
            <li key={warning} className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{warning}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
