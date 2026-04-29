def generate_summary(application: dict, applicants: list[dict], totals: dict, affordability: dict) -> str:
    names = _join_names([applicant.get("name") for applicant in applicants if applicant.get("name")])
    applicant_verb = "has" if len(applicants) == 1 else "have"
    property_address = application.get("property_address") or "the property"
    rent = application.get("rent") or {}
    rent_text = f"${rent.get('amount'):,.2f} {rent.get('frequency')}" if rent.get("amount") else "the stated rent"
    affordability_text = _status_label(affordability.get("status"))

    overview = (
        f"{names or 'The applicants'} {applicant_verb} applied for {property_address}. "
        f"The application lists rent at {rent_text}, with a lease term of "
        f"{application.get('lease_term') or 'not stated'} starting "
        f"{application.get('lease_start_date') or 'on a date not stated'}."
    )

    employment_details = []
    for applicant in applicants:
        employment = applicant.get("employment", {})
        parts = [
            applicant.get("name"),
            employment.get("position"),
            employment.get("company"),
            employment.get("type"),
            employment.get("length"),
        ]
        employment_details.append(", ".join(part for part in parts if part))
    employment_text = "; ".join(detail for detail in employment_details if detail) or "Employment details were not stated."
    income = totals.get("total_household_income") or 0
    income_paragraph = (
        f"Employment details recorded: {employment_text}. "
        f"Total household income is ${income:,.2f} annually, and affordability is "
        f"{affordability.get('percentage', 0)}%, which is {affordability_text}."
    )

    rental = application.get("rental_history") or application.get("rental_reference_status") or "not stated"
    tica = application.get("tica_status") or "Unknown"
    rental_paragraph = (
        f"The most recent rental history is {rental}. "
        f"The TICA status is {tica}."
    )

    return "\n\n".join([overview, income_paragraph, rental_paragraph])


def _join_names(names: list[str]) -> str:
    if not names:
        return ""
    if len(names) == 1:
        return names[0]
    return f"{', '.join(names[:-1])} and {names[-1]}"


def _status_label(status: str | None) -> str:
    if status == "within_threshold":
        return "within the recommended threshold"
    if status == "above_threshold":
        return "above the recommended threshold"
    return "unknown based on the extracted data"
