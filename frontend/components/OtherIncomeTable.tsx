"use client";

import type { ApplicationResult, Frequency, OtherIncome } from "@/lib/types";

type Props = {
  result: ApplicationResult;
  onChange: (result: ApplicationResult) => void;
};

export function OtherIncomeTable({ result, onChange }: Props) {
  function updateOtherIncome(index: number, updater: (income: OtherIncome) => OtherIncome) {
    const other_incomes = result.other_incomes.map((income, incomeIndex) => (incomeIndex === index ? updater(income) : income));
    onChange({ ...result, other_incomes });
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Other Income</h2>
      {result.other_incomes.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">No other income detected</p>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-600">
                <th className="py-3 pr-4 font-semibold">Label</th>
                <th className="py-3 pr-4 font-semibold">Amount</th>
                <th className="py-3 pr-4 font-semibold">Frequency</th>
                <th className="py-3 pr-4 font-semibold">Annualized</th>
              </tr>
            </thead>
            <tbody>
              {result.other_incomes.map((income, index) => (
                <tr key={`${income.label}-${index}`} className="border-b border-slate-100">
                  <td className="py-3 pr-4 font-medium text-slate-900">
                    <input
                      value={income.label}
                      onChange={(event) => updateOtherIncome(index, (nextIncome) => ({ ...nextIncome, label: event.target.value }))}
                      className="w-56 rounded-lg border border-slate-200 px-2 py-2 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                    />
                  </td>
                  <td className="py-3 pr-4 text-slate-700">
                    <input
                      type="number"
                      value={income.amount}
                      onChange={(event) => updateOtherIncome(index, (nextIncome) => ({ ...nextIncome, amount: Number(event.target.value) || 0 }))}
                      className="w-32 rounded-lg border border-slate-200 px-2 py-2 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                    />
                  </td>
                  <td className="py-3 pr-4 text-slate-700">
                    <select
                      value={income.frequency || "unknown"}
                      onChange={(event) => updateOtherIncome(index, (nextIncome) => ({ ...nextIncome, frequency: event.target.value as Frequency }))}
                      className="w-36 rounded-lg border border-slate-200 px-2 py-2 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                    >
                      <option value="weekly">weekly</option>
                      <option value="fortnightly">fortnightly</option>
                      <option value="monthly">monthly</option>
                      <option value="annual">annual</option>
                      <option value="unknown">unknown</option>
                    </select>
                  </td>
                  <td className="py-3 pr-4 text-slate-700">
                    {income.annualized_amount == null ? "Not computed" : `$${income.annualized_amount.toLocaleString()}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
