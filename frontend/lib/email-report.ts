import type { Applicant, ApplicationResult } from "./types";

export function buildEmailReportText(result: ApplicationResult) {
  const applicantNames = joinNames(result.applicants.map((applicant) => applicant.name).filter(Boolean));
  const primaryApplicant = result.applicants[0] ?? null;
  const propertyAddress = result.application.property_address || "the property";
  const rentText = rentLabel(result);
  const leaseTerm = result.application.lease_term || "Not stated";
  const leaseStartDate = result.application.lease_start_date || "Not stated";
  const employment = employmentParagraph(primaryApplicant, result);
  const rentalHistory = rentalHistoryParagraph(result);
  const additionalInfo = additionalInfoParagraph(result);
  const recommendation = recommendationParagraph(result);

  return [
    "I hope you're well.",
    `I am pleased to present a proposed application for your consideration at ${propertyAddress}.`,
    [
      "APPLICATION SUMMARY",
      `Applicant: ${applicantNames || "Not stated"}`,
      `Requested lease term: ${leaseTerm}`,
      `Preferred start date: ${leaseStartDate}`,
      `Rent offered: ${rentText}`,
    ].join("\n"),
    ["EMPLOYMENT & INCOME", employment].join("\n"),
    ["RENTAL HISTORY", rentalHistory].join("\n"),
    ["ADDITIONAL INFORMATION", additionalInfo].join("\n"),
    ["SUMMARY & RECOMMENDATION", recommendation].join("\n"),
    "Please let me know your decision at your earliest convenience, or if you require any further information.",
  ].join("\n\n");
}

function employmentParagraph(applicant: Applicant | null, result: ApplicationResult) {
  if (!applicant) {
    return "Employment details were not stated.";
  }

  const position = applicant.employment.position ? ` works as ${article(applicant.employment.position)} ${applicant.employment.position}` : " has employment recorded";
  const company = applicant.employment.company ? ` at ${applicant.employment.company}` : "";
  const income = result.totals.total_household_income ? ` His annual income is ${formatMoney(result.totals.total_household_income)}.` : "";
  const support = result.affordability.status === "within_threshold" ? " This comfortably supports the rental amount." : "";

  return `The applicant is in stable full-time employment. ${firstName(applicant.name)}${position}${company}.${income}${support}`.replaceAll("..", ".");
}

function rentalHistoryParagraph(result: ApplicationResult) {
  const history = result.application.rental_history || "their current address";
  const referenceStatus = (result.application.rental_reference_status || "").toLowerCase();
  const pendingReference = referenceStatus.includes("pending") || referenceStatus.includes("no reference");
  const note = pendingReference
    ? " Please note, the rental reference is currently pending and will be provided as soon as it becomes available."
    : "";

  return `The applicants are currently renting at ${history}.${note}`;
}

function additionalInfoParagraph(result: ApplicationResult) {
  const adults = result.application.other_adult_occupants;
  const children = result.application.child_occupants;
  const pets = result.application.pets;
  const details = [adults ? `with ${adults}` : "", children ? `with ${children}` : "", pets && pets !== "None" ? `with ${pets}` : ""].filter(Boolean);

  if (!details.length) {
    return "No additional occupants or pets were noted.";
  }
  return `He will be living in the property ${details.join(" and ")}.`;
}

function recommendationParagraph(result: ApplicationResult) {
  const affordability = result.affordability.status;
  if (affordability === "above_threshold") {
    return "Overall, this application has supporting information, but the affordability is above the preferred threshold. We recommend reviewing the supporting documents before making a final decision.";
  }

  const referenceStatus = (result.application.rental_reference_status || "").toLowerCase();
  const referenceNote = referenceStatus.includes("pending") || referenceStatus.includes("no reference")
    ? " subject to the pending rental reference"
    : "";
  return `Overall, this is a strong application with stable employment and supporting information${referenceNote}. We will update you as soon as any outstanding reference information has been received.`;
}

function rentLabel(result: ApplicationResult) {
  const amount = result.application.rent?.amount;
  const frequency = result.application.rent?.frequency || "weekly";
  return amount == null ? "Not stated" : `${formatMoney(amount)} per ${frequency.replace(/ly$/, "")}`;
}

function firstName(name: string) {
  return name.split(" ")[0] || "The applicant";
}

function joinNames(names: string[]) {
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function article(value: string) {
  return /^[aeiou]/i.test(value.trim()) ? "an" : "a";
}

function formatMoney(value: number) {
  return `$${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
