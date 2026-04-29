"use client";

import type { Applicant, ApplicationResult } from "@/lib/types";

type Props = {
  result: ApplicationResult;
  onChange: (result: ApplicationResult) => void;
};

export function ApplicantTable({ result, onChange }: Props) {
  function updateApplicant(index: number, updater: (applicant: Applicant) => Applicant) {
    const applicants = result.applicants.map((applicant, applicantIndex) => (applicantIndex === index ? updater(applicant) : applicant));
    onChange({ ...result, applicants });
  }

  const rows = [
    { label: "Name", key: "name" },
    { label: "Age", key: "age" },
    { label: "Employment Confirmed", key: "employment.confirmed" },
    { label: "Company", key: "employment.company" },
    { label: "Position", key: "employment.position" },
    { label: "Employment Type", key: "employment.type" },
    { label: "Length of Employment", key: "employment.length" },
    { label: "Annual Salary", key: "annual_salary_reference" },
  ] as const;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Applicant Table</h2>
      <div className="mt-5 overflow-x-auto">
        <table className="min-w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 border-b border-slate-200 bg-white px-3 py-3 text-left font-semibold text-slate-600">Field</th>
              {result.applicants.map((_, index) => (
                <th key={index} className="border-b border-slate-200 px-3 py-3 text-left font-semibold text-slate-600">
                  Applicant {index + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <td className="sticky left-0 z-10 border-b border-slate-100 bg-white px-3 py-3 font-medium text-slate-600">{row.label}</td>
                {result.applicants.map((applicant, index) => (
                  <td key={`${row.key}-${index}`} className="min-w-56 border-b border-slate-100 px-3 py-2">
                    <input
                      value={readValue(applicant, row.key) ?? ""}
                      onChange={(event) =>
                        updateApplicant(index, (nextApplicant) => writeValue(nextApplicant, row.key, event.target.value))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function readValue(applicant: Applicant, key: string) {
  if (key === "name") return applicant.name;
  if (key === "age") return applicant.age;
  if (key === "employment.confirmed") return applicant.employment.confirmed;
  if (key === "employment.company") return applicant.employment.company;
  if (key === "employment.position") return applicant.employment.position;
  if (key === "employment.type") return applicant.employment.type;
  if (key === "employment.length") return applicant.employment.length;
  if (key === "annual_salary_reference") return applicant.annual_salary_reference?.toString() ?? "";
  return "";
}

function writeValue(applicant: Applicant, key: string, value: string): Applicant {
  if (key === "name") return { ...applicant, name: value };
  if (key === "age") return { ...applicant, age: value || null };
  if (key === "annual_salary_reference") {
    const amount = value === "" ? null : Number(value);
    return {
      ...applicant,
      annual_salary_reference: amount,
      income: applicant.income
        ? {
            ...applicant.income,
            annual_salary_reference: amount,
          }
        : applicant.income,
    };
  }

  const employmentKey = key.replace("employment.", "") as keyof Applicant["employment"];
  return {
    ...applicant,
    employment: {
      ...applicant.employment,
      [employmentKey]: value || null,
    },
  };
}
