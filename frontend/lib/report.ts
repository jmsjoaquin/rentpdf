import type { Applicant, ApplicationResult } from "./types";

export type ReportRow = {
  label: string;
  values: string[];
  shared?: boolean;
  emphasis?: boolean;
  tall?: boolean;
};

export function buildReportRows(result: ApplicationResult): ReportRow[] {
  const rent = result.application.rent.amount == null ? "" : formatMoney(result.application.rent.amount);
  const totalIncome = totalIncomeLabel(result);
  const applicants = result.applicants.length ? result.applicants : [null];

  return [
    applicantRow("Applicant's Name:", applicants, (applicant) => applicant?.name || "", true),
    sharedRow("Property Address:", result.application.property_address || ""),
    sharedRow("Inspected the property:", result.application.inspected || "", true),
    sharedRow("Application Rent:", rent),
    sharedRow("Lease Term:", normaliseLeaseTerm(result.application.lease_term)),
    sharedRow("Lease Start Date:", result.application.lease_start_date || "", true),
    applicantRow("Age of Occupant(s):", applicants, (applicant) => applicant?.age || ""),
    sharedRow("Other Adult Occupant(s):", result.application.other_adult_occupants || ""),
    sharedRow("Child Occupant(s):", result.application.child_occupants || "None"),
    sharedRow("Relationship of Occupant(s):", result.application.relationship || ""),
    sharedRow("Pet(s): Notes about pet have been provided by the applicant", result.application.pets || "None", false, true),
    sharedRow("Total Household Income:", totalIncome, false, true),
    {
      label: "Affordability Percentage\n(We recommend an affordability percentage of 33% or less):",
      values: [`${result.affordability.percentage || 0}%`],
      shared: true,
      tall: true,
    },
    applicantRow("Employment Confirmed:", applicants, (applicant) => applicant?.employment.confirmed || "", true),
    applicantRow("Employment Company Name:", applicants, (applicant) => applicant?.employment.company || ""),
    applicantRow("Occupation/Position:", applicants, (applicant) => applicant?.employment.position || ""),
    applicantRow("Nature of Employment:", applicants, (applicant) => applicant?.employment.type || ""),
    applicantRow("Length of Employment:", applicants, (applicant) => applicant?.employment.length || ""),
    applicantRow("Annual Salary:", applicants, (applicant) => {
      const salary = applicant?.income?.annual_salary_reference ?? applicant?.annual_salary_reference ?? applicant?.income?.annualized_net_income ?? null;
      return salary == null ? "" : formatMoney(salary);
    }),
    sharedRow("Most Recent Tenancy Reference Status:", result.application.rental_reference_status || "", true),
    sharedRow("Most Recent Rental History:", result.application.rental_history || "", false, true),
    sharedRow("TICA Status:", result.application.tica_status || "Unknown"),
    sharedRow("Biography:", result.application.biography || "", false, true),
  ];
}

export function buildReportHtml(result: ApplicationResult) {
  const rows = buildReportRows(result);
  const applicantCount = Math.max(result.applicants.length, 1);
  const labelWidth = applicantCount > 1 ? 30 : 47;
  const valueWidth = applicantCount > 1 ? (70 / applicantCount).toFixed(2) : 53;
  const tableRows = rows
    .map((row) => {
      const minHeight = row.tall ? "72px" : "32px";
      const label = escapeHtml(row.label).replaceAll("\n", "<br>");
      const valueCells = row.shared
        ? [htmlCell(row.values[0] || "", row.emphasis, valueWidth, applicantCount)]
        : row.values.map((value) => htmlCell(value, row.emphasis, valueWidth));
      return `<tr>
  <td style="border:2px solid #111;padding:4px;font-weight:700;font-family:Arial,sans-serif;font-size:16px;vertical-align:middle;white-space:pre-line;min-height:${minHeight};width:${labelWidth}%;">${label}</td>
  ${valueCells.join("\n  ")}
</tr>`;
    })
    .join("");

  return `<table style="border-collapse:collapse;width:100%;table-layout:fixed;color:#222;">${tableRows}</table>`;
}

export function buildReportText(result: ApplicationResult) {
  return buildReportRows(result)
    .map((row) => `${row.label.replaceAll("\n", " ")} ${row.values.join(" | ")}`)
    .join("\n");
}

function totalIncomeLabel(result: ApplicationResult) {
  const labels = ["Salary", ...result.other_incomes.map((income) => income.label).filter(Boolean)];
  const labelText = labels.length > 1 ? `${labels.join(" + ")}\n= ` : "";
  return `${labelText}${formatMoney(result.totals.total_household_income)}`;
}

function sharedRow(label: string, value: string, emphasis = false, tall = false): ReportRow {
  return { label, values: [value], shared: true, emphasis, tall };
}

function applicantRow(
  label: string,
  applicants: Array<Applicant | null>,
  getter: (applicant: Applicant | null) => string,
  emphasis = false,
): ReportRow {
  return { label, values: applicants.map(getter), emphasis };
}

function normaliseLeaseTerm(value: string | null) {
  if (!value) return "";
  return value.replace(/^(\d+)\s+Months$/i, "$1  Months");
}

function formatMoney(value: number) {
  return `$${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function htmlCell(value: string, emphasis: boolean | undefined, width: string | number, colSpan?: number) {
  const escapedValue = escapeHtml(value).replaceAll("\n", "<br>");
  const valueHtml = emphasis ? `<strong><em>${escapedValue}</em></strong>` : escapedValue;
  const colSpanAttribute = colSpan && colSpan > 1 ? ` colspan="${colSpan}"` : "";
  return `<td${colSpanAttribute} style="border:2px solid #111;padding:4px;text-align:center;font-family:Arial,sans-serif;font-size:16px;vertical-align:middle;width:${width}%;">${valueHtml}</td>`;
}
