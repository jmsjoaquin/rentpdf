"use client";

import type { Applicant, ApplicationResult, Frequency } from "@/lib/types";

type Props = {
  result: ApplicationResult;
  onChange: (result: ApplicationResult) => void;
};

export function IncomeBreakdown({ result, onChange }: Props) {
  function updateApplicantIncome(index: number, updater: (applicant: Applicant) => Applicant) {
    const applicants = result.applicants.map((applicant, applicantIndex) => (applicantIndex === index ? updater(applicant) : applicant));
    onChange({ ...result, applicants });
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Income Breakdown</h2>
          <p className="mt-1 text-sm text-slate-500">Internal review only</p>
        </div>
      </div>
      <div className="mt-5 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-600">
              <th className="py-3 pr-4 font-semibold">Applicant</th>
              <th className="py-3 pr-4 font-semibold">Net Pay</th>
              <th className="py-3 pr-4 font-semibold">Frequency</th>
              <th className="py-3 pr-4 font-semibold">Annualized Income</th>
              <th className="py-3 pr-4 font-semibold">Source</th>
              <th className="py-3 pr-4 font-semibold">Payslip Reference</th>
            </tr>
          </thead>
          <tbody>
            {result.applicants.map((applicant, index) => (
              <tr key={applicant.name} className="border-b border-slate-100">
                <td className="py-3 pr-4 font-medium text-slate-900">{applicant.name}</td>
                <td className="py-3 pr-4 text-slate-700">
                  <NumberInput
                    value={applicant.income?.net_pay_amount}
                    onChange={(value) =>
                      updateApplicantIncome(index, (nextApplicant) => ({
                        ...nextApplicant,
                        income: {
                          ...fallbackIncome(nextApplicant),
                          net_pay_amount: value,
                          raw_detected_value: value,
                        },
                      }))
                    }
                  />
                </td>
                <td className="py-3 pr-4 text-slate-700">
                  <select
                    value={applicant.income?.frequency || "unknown"}
                    onChange={(event) =>
                      updateApplicantIncome(index, (nextApplicant) => ({
                        ...nextApplicant,
                        income: {
                          ...fallbackIncome(nextApplicant),
                          frequency: event.target.value as Frequency,
                        },
                      }))
                    }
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
                  <NumberInput
                    value={applicant.income?.annualized_net_income}
                    onChange={(value) =>
                      updateApplicantIncome(index, (nextApplicant) => ({
                        ...nextApplicant,
                        income: {
                          ...fallbackIncome(nextApplicant),
                          annualized_net_income: value,
                        },
                      }))
                    }
                  />
                </td>
                <td className="py-3 pr-4 text-slate-700">
                  <TextInput
                    value={applicant.income?.income_source}
                    onChange={(value) =>
                      updateApplicantIncome(index, (nextApplicant) => ({
                        ...nextApplicant,
                        income: {
                          ...fallbackIncome(nextApplicant),
                          income_source: value || "manual",
                        },
                      }))
                    }
                  />
                </td>
                <td className="py-3 pr-4 text-slate-700">
                  <TextInput
                    value={applicant.income?.selected_payslip_reference}
                    onChange={(value) =>
                      updateApplicantIncome(index, (nextApplicant) => ({
                        ...nextApplicant,
                        income: {
                          ...fallbackIncome(nextApplicant),
                          selected_payslip_reference: value || null,
                        },
                      }))
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function NumberInput({ value, onChange }: { value: number | null | undefined; onChange: (value: number) => void }) {
  return (
    <input
      type="number"
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value === "" ? 0 : Number(event.target.value))}
      className="w-36 rounded-lg border border-slate-200 px-2 py-2 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
    />
  );
}

function TextInput({ value, onChange }: { value: string | null | undefined; onChange: (value: string) => void }) {
  return (
    <input
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value)}
      className="w-40 rounded-lg border border-slate-200 px-2 py-2 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
    />
  );
}

function fallbackIncome(applicant: Applicant) {
  return (
    applicant.income || {
      net_pay_amount: 0,
      raw_detected_value: null,
      frequency: "unknown" as Frequency,
      annualized_net_income: 0,
      income_source: "manual",
      selected_payslip_reference: null,
      annual_salary_reference: applicant.annual_salary_reference ?? null,
      confidence: "low",
    }
  );
}
