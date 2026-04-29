def build_structured_table(application: dict, applicants: list[dict]) -> dict:
    headers = ["Field", *[f"Applicant {index + 1}" for index in range(len(applicants))]]
    rows = [
        _row("Name", applicants, lambda applicant: applicant.get("name")),
        _row("Age", applicants, lambda applicant: applicant.get("age")),
        _row("Employment Confirmed", applicants, lambda applicant: applicant.get("employment", {}).get("confirmed")),
        _row("Company", applicants, lambda applicant: applicant.get("employment", {}).get("company")),
        _row("Position", applicants, lambda applicant: applicant.get("employment", {}).get("position")),
        _row("Employment Type", applicants, lambda applicant: applicant.get("employment", {}).get("type")),
        _row("Length of Employment", applicants, lambda applicant: applicant.get("employment", {}).get("length")),
        _row("Annualized Net Income", applicants, lambda applicant: _money(applicant.get("income", {}).get("annualized_net_income"))),
        _row("Income Source", applicants, lambda applicant: applicant.get("income", {}).get("income_source")),
    ]
    return {"headers": headers, "rows": rows}


def _row(label: str, applicants: list[dict], getter) -> list[str | None]:
    return [label, *[getter(applicant) for applicant in applicants]]


def _money(value: float | None) -> str | None:
    if value is None:
        return None
    return f"${value:,.2f}"
