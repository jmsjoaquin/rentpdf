import type { ApplicationResult } from "@/lib/types";

export function ReviewHeader({ result }: { result: ApplicationResult }) {
  const statusLabel =
    result.affordability.status === "within_threshold"
      ? "Within Threshold"
      : result.affordability.status === "above_threshold"
        ? "Above Threshold"
        : "Unknown";
  const badgeClass =
    result.affordability.status === "within_threshold"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : result.affordability.status === "above_threshold"
        ? "bg-amber-50 text-amber-700 border-amber-200"
        : "bg-slate-100 text-slate-600 border-slate-200";

  return (
    <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">Property</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900">{result.application.property_address || "Property address not found"}</h1>
          <div className="mt-3 flex flex-wrap gap-3 text-sm text-slate-600">
            <span>Rent: {formatMoney(result.application.rent.amount)} {result.application.rent.frequency || "weekly"}</span>
            <span>Lease: {result.application.lease_term || "Not stated"}</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className={`rounded-full border px-3 py-1 text-sm font-semibold ${badgeClass}`}>{statusLabel}</span>
          <span className="text-3xl font-semibold text-slate-900">{result.affordability.percentage}%</span>
        </div>
      </div>
    </header>
  );
}

function formatMoney(value: number | null) {
  if (value == null) return "Not found";
  return `$${value.toLocaleString()}`;
}
