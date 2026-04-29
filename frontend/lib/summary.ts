import type { ApplicationResult } from "./types";

export function regenerateSummary(result: ApplicationResult) {
  const names = joinNames(result.applicants.map((applicant) => applicant.name).filter(Boolean));
  const application = result.application;
  const rentAmount = application.rent?.amount;
  const rentText = rentAmount ? `$${rentAmount.toLocaleString()} ${application.rent.frequency ?? "weekly"}` : "the stated rent";
  const employment = result.applicants
    .map((applicant) => {
      const parts = [
        applicant.name,
        applicant.employment.position,
        applicant.employment.company,
        applicant.employment.type,
        applicant.employment.length,
      ].filter(Boolean);
      return parts.join(", ");
    })
    .filter(Boolean)
    .join("; ");
  const status =
    result.affordability.status === "within_threshold"
      ? "within the recommended threshold"
      : result.affordability.status === "above_threshold"
        ? "above the recommended threshold"
        : "unknown based on the extracted data";

  return [
    `${names || "The applicants"} have applied for ${application.property_address || "the property"}. The application lists rent at ${rentText}, with a lease term of ${application.lease_term || "not stated"} starting ${application.lease_start_date || "on a date not stated"}.`,
    `Employment details recorded: ${employment || "Employment details were not stated."}. Total household income is $${result.totals.total_household_income.toLocaleString()} annually, and affordability is ${result.affordability.percentage}%, which is ${status}.`,
    `The most recent rental history is ${application.rental_history || application.rental_reference_status || "not stated"}. The TICA status is ${application.tica_status || "Unknown"}.`,
  ].join("\n\n");
}

function joinNames(names: string[]) {
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
