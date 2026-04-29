import type { ApplicationResult } from "@/lib/types";

export function AffordabilityCard({ result }: { result: ApplicationResult }) {
  const status =
    result.affordability.status === "within_threshold"
      ? "Within recommended threshold"
      : result.affordability.status === "above_threshold"
        ? "Above recommended threshold"
        : "Unknown";

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Affordability</h2>
      <dl className="mt-5 grid gap-4 sm:grid-cols-2">
        <Metric label="Weekly Rent" value={formatMoney(result.affordability.weekly_rent ?? result.application.rent.amount)} />
        <Metric label="Total Household Income" value={formatMoney(result.totals.total_household_income)} />
        <Metric label="Weekly Income" value={formatMoney(result.totals.weekly_income)} />
        <Metric label="Affordability" value={`${result.affordability.percentage}%`} />
      </dl>
      <p className="mt-4 text-sm font-medium text-slate-700">{status}</p>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="mt-1 text-xl font-semibold text-slate-900">{value}</dd>
    </div>
  );
}

function formatMoney(value: number | null | undefined) {
  if (value == null) return "Not found";
  return `$${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}
