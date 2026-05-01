import re
from datetime import datetime

from app.services.application_parser import _detect_frequency, _parse_money


def parse_payslips(text: str, applicants: list[dict]) -> dict:
    sections = _payslip_sections(text)
    warnings: list[str] = []
    payslips: list[dict] = []

    for section in sections:
        payslip_name = _label_value(section, ["Pay Slip For", "Employee Name", "Name"])
        applicant_name = _match_applicant(section, applicants, payslip_name)
        if applicant_name is None:
            warnings.append("Payslip could not be linked to an applicant")

        frequency, frequency_warning = _frequency(section)
        if frequency_warning:
            warnings.append(frequency_warning)

        payslips.append(
            {
                "applicant_name": applicant_name,
                "employer_name": _label_value(section, ["Employer", "Employer Name", "Company"]),
                "pay_period_start": _date_value(section, ["Period Starting", "Pay Period Start"]),
                "pay_period_end": _date_value(section, ["Period Ending", "Pay Period End"]),
                "payment_date": _date_value(section, ["Payment Date", "Date Paid", "Paid Date", "Pay Date"]),
                "pay_frequency": frequency,
                "net_pay": _money_value(section, ["Net Pay", "Net Payment", "Net Pa"]),
                "total_earnings": _money_value(section, ["Total Earnings"]),
                "gross_pay": _money_value(section, ["Gross Earnings", "Gross Pay", "GROSS PAY"]),
                "annual_salary_reference": _money_value(section, ["Annual Salary", "FTE Salary PA"]),
            }
        )

    return {"payslips": payslips, "warnings": warnings}


def _payslip_sections(text: str) -> list[str]:
    starts = [match.start() for match in re.finditer(r"(?im)^PAYSLIP\b", text)]
    if not starts:
        pattern = re.compile(
            r"(?im)^(?:.*\bPay Slip For\s*:|.*\bPeriod Starting\s*:|Employee\s*:|Pay Period\s*:)"
        )
        starts = [match.start() for match in pattern.finditer(text)]
    if not starts and re.search(r"(?i)\b(net pay|net payment)\b", text):
        return _net_pay_sections(text)
    sections: list[str] = []
    for index, start in enumerate(starts):
        end = starts[index + 1] if index + 1 < len(starts) else len(text)
        sections.append(text[start:end])
    return sections


def _net_pay_sections(text: str) -> list[str]:
    matches = list(re.finditer(r"(?im)\bNET\s+PAY\b[^\n]*", text))
    sections: list[str] = []
    for match in matches:
        start = max(0, text.rfind("\n\n", 0, match.start() - 300))
        if start == 0:
            start = max(0, match.start() - 900)
        end = text.find("\n\n", match.end() + 120)
        if end == -1:
            end = min(len(text), match.end() + 500)
        section = text[start:end].strip()
        if _looks_like_payslip_section(section):
            sections.append(section)
    return sections


def _looks_like_payslip_section(section: str) -> bool:
    lowered = section.lower()
    if "net pay" not in lowered:
        return False
    return any(marker in lowered for marker in ["gross", "taxable income", "superannuation", "banking", "earnings", "pay period"])


def _match_applicant(section: str, applicants: list[dict], payslip_name: str | None = None) -> str | None:
    lowered = section.lower()
    for applicant in applicants:
        name = applicant["name"]
        if _name_matches(name, lowered) or (payslip_name and _name_matches(name, payslip_name.lower())):
            return name
    if payslip_name:
        matched_by_last_name = _match_unique_last_name(payslip_name, applicants)
        if matched_by_last_name:
            return matched_by_last_name
    return None


def _label_value(section: str, labels: list[str]) -> str | None:
    for label in labels:
        pattern = rf"(?im)(?:^|\b){re.escape(label)}[ \t]*:?[ \t]*(.+)$"
        match = re.search(pattern, section)
        if match:
            return _trim_label_value(match.group(1).strip())
    return None


def _money_value(section: str, labels: list[str]) -> float | None:
    for label in labels:
        value = _label_value(section, [label])
        amount = _parse_money(value)
        if amount is not None:
            if label.lower() in {"annual salary", "fte salary pa"} and not re.search(r"\$|,\d{3}|\d{4,}", value or ""):
                continue
            return _correct_payslip_amount(amount, value, label)
    return None


def _date_value(section: str, labels: list[str]) -> str | None:
    pay_period = re.search(r"(?is)Pay Period From\s*:?\s*(.*?)\s+To\s*:?\s*([^\n]*)", section)
    if pay_period:
        if any(label.lower() in {"period starting", "pay period start"} for label in labels):
            return _first_date(pay_period.group(1))
        if any(label.lower() in {"period ending", "pay period end", "to"} for label in labels):
            end_date = _first_date(pay_period.group(2))
            if end_date:
                return end_date
            after_to = section[pay_period.end() :]
            before_ytd = after_to.split("YTD", 1)[0]
            dates = re.findall(r"\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2}\s+[A-Za-z]+\s+\d{4}", before_ytd)
            if dates:
                return dates[-1]

    if any(label.lower() in {"payment date", "date paid", "paid date", "pay date"} for label in labels):
        pay_date = re.search(r"(?is)(?:Payment Date|Date Paid|Paid Date|Pay Date)\s*:?\s*(?:\n|\s)+(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2}\s+[A-Za-z]+\s+\d{4})", section)
        if pay_date:
            return pay_date.group(1)

    value = _label_value(section, labels)
    if not value:
        return None
    return _first_date(value) or value.strip()


def _correct_payslip_amount(amount: float, value: str | None, label: str) -> float:
    if label.lower() not in {"net pay", "net payment", "net pa", "total earnings", "gross earnings", "gross pay", "gross pay"}:
        return amount
    if amount < 10000 or not value:
        return amount

    ocr_money = re.search(r"\b[5S](\d,\d{3}\.\d{2})\b", value)
    if ocr_money:
        return float(ocr_money.group(1).replace(",", ""))

    return amount


def _frequency(section: str) -> tuple[str | None, str | None]:
    explicit = _label_value(section, ["Pay Frequency", "Frequency", "Pay Period"])
    detected = _detect_frequency(explicit)
    if detected:
        return detected, None

    start = _date_value(section, ["Period Starting", "Pay Period Start"])
    end = _date_value(section, ["Period Ending", "Pay Period End"])
    if start and end:
        days = _date_difference_days(start, end)
        if days is not None:
            if days in (6, 7):
                return "weekly", "Frequency inferred from pay period"
            if days in (13, 14):
                return "fortnightly", "Frequency inferred from pay period"
            if 28 <= days <= 31:
                return "monthly", "Frequency inferred from pay period"
    return "unknown", "Unable to detect pay frequency"


def _date_difference_days(start: str, end: str) -> int | None:
    start_dt = _parse_date(start)
    end_dt = _parse_date(end)
    if not start_dt or not end_dt:
        return None
    return abs((end_dt - start_dt).days)


def _parse_date(value: str) -> datetime | None:
    formats = ["%Y-%m-%d", "%d/%m/%Y", "%d/%m/%y", "%d-%m-%Y", "%d-%m-%y", "%d %B %Y", "%d %b %Y"]
    for fmt in formats:
        try:
            return datetime.strptime(value.strip(), fmt)
        except ValueError:
            continue
    return None


def _trim_label_value(value: str) -> str:
    next_label = re.search(
        r"\s+(Annual Salary|Reference Number|Hourly Rate|Payment Date|Pay Date|Pay Period|Pay Period From|GROSS PAY|Gross Pay|Gross Earnings|NET PAY|Net Pay|Net Payment|Superannuation Fund|ABN|Period Starting|Period Ending|Date Paid|Employee Id|Job Title|Hours Paid|Super Payments|Name)\s*:",
        value,
        flags=re.IGNORECASE,
    )
    if next_label:
        return value[: next_label.start()].strip()
    return value.strip()


def _first_date(value: str) -> str | None:
    match = re.search(r"\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2}\s+[A-Za-z]+\s+\d{4}", value)
    return match.group(0) if match else None


def _name_matches(applicant_name: str, text: str) -> bool:
    normalized_applicant = _normalize_name(applicant_name)
    normalized_text = _normalize_name(text)
    if normalized_applicant in normalized_text:
        return True

    parts = normalized_applicant.split()
    if len(parts) >= 2:
        reversed_name = " ".join(reversed(parts))
        if reversed_name in normalized_text:
            return True
    return False


def _match_unique_last_name(payslip_name: str, applicants: list[dict]) -> str | None:
    payslip_parts = _normalize_name(payslip_name).split()
    if not payslip_parts:
        return None
    payslip_last_name = payslip_parts[-1]
    matches = []
    for applicant in applicants:
        applicant_parts = _normalize_name(applicant["name"]).split()
        if applicant_parts and applicant_parts[-1] == payslip_last_name:
            matches.append(applicant["name"])
    return matches[0] if len(matches) == 1 else None


def _normalize_name(value: str) -> str:
    value = value.lower().replace(",", " ")
    return " ".join(re.sub(r"[^a-z\s]", " ", value).split())
