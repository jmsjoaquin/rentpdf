import re
from datetime import date, datetime

MAX_APPLICANTS = 6

MULTIPLIERS = {
    "weekly": 52,
    "fortnightly": 26,
    "monthly": 12,
    "annual": 1,
}

APPFOLIO_INCOME_LABELS = {
    "salary": "Salary",
    "existing rental income": "Existing rental income",
    "rental income": "Rental income",
    "dividend income": "Dividend income",
    "investment income": "Investment income",
    "centrelink": "Centrelink",
    "government benefit": "Government benefit",
    "benefits": "Benefits",
    "family allowance": "Family allowance",
    "child support": "Child support",
    "pension": "Pension",
    "other income": "Other income",
}

APPLICATION_LABELS = [
    "Applicant's Name",
    "Property Address",
    "Inspected the property",
    "Application Rent",
    "Lease Term",
    "Lease Start Date",
    "Age of Occupant(s)",
    "Other Adult Occupant(s)",
    "Child Occupant(s)",
    "Relationship of Occupant(s)",
    "Pet(s)",
    "Total Household Income",
    "Affordability Percentage",
    "Employment Confirmed",
    "Employment Company Name",
    "Occupation/Position",
    "Nature of Employment",
    "Length of Employment",
    "Annual Salary",
    "Most Recent Tenancy Reference Status",
    "Most Recent Rental History",
    "TICA Status",
    "Biography",
    "Summary",
]


def parse_application(raw_text: str) -> dict:
    warnings: list[str] = []
    text = normalize_text(raw_text)

    if _looks_like_appfolio_application(text):
        return _parse_appfolio_application(text, warnings)

    applicants = _parse_applicants(text, warnings)
    application = {
        "property_address": _field(text, "Property Address") or None,
        "rent": _parse_rent(_field(text, "Application Rent"), warnings),
        "lease_term": _field(text, "Lease Term") or None,
        "lease_start_date": _field(text, "Lease Start Date") or None,
        "inspected": _field(text, "Inspected the property") or None,
        "relationship": _field(text, "Relationship of Occupant(s)") or None,
        "other_adult_occupants": _field(text, "Other Adult Occupant(s)") or None,
        "child_occupants": _field(text, "Child Occupant(s)") or None,
        "pets": _field(text, "Pet(s)") or None,
        "tica_status": _parse_tica(_field(text, "TICA Status")),
        "rental_history": _field(text, "Most Recent Rental History") or None,
        "rental_reference_status": _field(text, "Most Recent Tenancy Reference Status") or None,
        "biography": _parse_biography(text),
    }

    applicant_fields = {
        "age": _split_applicant_values(_field(text, "Age of Occupant(s)"), len(applicants), warnings, "Age of Occupant(s)"),
        "employment.confirmed": _split_applicant_values(_field(text, "Employment Confirmed"), len(applicants), warnings, "Employment Confirmed"),
        "employment.company": _split_applicant_values(_field(text, "Employment Company Name"), len(applicants), warnings, "Employment Company Name"),
        "employment.position": _split_applicant_values(_field(text, "Occupation/Position"), len(applicants), warnings, "Occupation/Position"),
        "employment.type": _split_applicant_values(_field(text, "Nature of Employment"), len(applicants), warnings, "Nature of Employment"),
        "employment.length": _split_applicant_values(_field(text, "Length of Employment"), len(applicants), warnings, "Length of Employment"),
        "annual_salary_reference": _split_currency_values(_field(text, "Annual Salary"), len(applicants), warnings),
    }

    for index, applicant in enumerate(applicants):
        applicant["age"] = applicant_fields["age"][index]
        applicant["employment"] = {
            "confirmed": applicant_fields["employment.confirmed"][index],
            "company": applicant_fields["employment.company"][index],
            "position": applicant_fields["employment.position"][index],
            "type": applicant_fields["employment.type"][index],
            "length": applicant_fields["employment.length"][index],
        }
        applicant["annual_salary_reference"] = applicant_fields["annual_salary_reference"][index]

    application["stated_total_household_income"] = _parse_money(_field(text, "Total Household Income"))
    application["stated_affordability_percentage"] = _parse_percentage(_field(text, "Affordability Percentage"))
    application["other_income_candidates"] = _parse_other_incomes(text, warnings)

    return {
        "application": application,
        "applicants": applicants,
        "warnings": warnings,
        "raw_text": text,
    }


def normalize_text(text: str) -> str:
    text = text.replace("\t", " ")
    lines = [re.sub(r"[ ]{2,}", " ", line).strip() for line in text.splitlines()]
    compact_lines = [line for line in lines if line]
    return "\n".join(compact_lines)


def _parse_applicants(text: str, warnings: list[str]) -> list[dict]:
    value = _field(text, "Applicant's Name")
    names = [line.strip() for line in (value or "").splitlines() if line.strip()]
    if not names and value:
        names = [part.strip() for part in re.split(r"\s{2,}", value) if part.strip()]
    if not names:
        warnings.append("Missing applicant name")
        names = ["Applicant 1"]
    if len(names) > MAX_APPLICANTS:
        warnings.append("More than 6 applicants detected")
        names = names[:MAX_APPLICANTS]
    return [{"name": name} for name in names]


def _field(text: str, label: str) -> str | None:
    escaped_label = re.escape(label)
    next_labels = [re.escape(item) for item in APPLICATION_LABELS if item != label]
    pattern = rf"(?is){escaped_label}\s*:?\s*(.*?)(?=\n(?:{'|'.join(next_labels)})\s*:|\Z)"
    match = re.search(pattern, text)
    if not match:
        return None
    return match.group(1).strip()


def _parse_rent(value: str | None, warnings: list[str]) -> dict:
    amount = _parse_money(value)
    frequency = _detect_frequency(value)
    if amount is None:
        warnings.append("Missing rent")
    if amount is not None and frequency is None:
        frequency = "weekly"
        warnings.append("Rent frequency assumed as weekly")
    return {"amount": amount, "frequency": frequency}


def _split_applicant_values(value: str | None, count: int, warnings: list[str], label: str) -> list[str | None]:
    if not value:
        return [None] * count
    lines = [line.strip() for line in value.splitlines() if line.strip()]
    values = lines if len(lines) > 1 else [value.strip()]
    if len(values) == count:
        return values
    if count == 1:
        return [value.strip()]

    tokens = re.split(r"\s{2,}", value.strip())
    values = [token.strip() for token in tokens if token.strip()]
    if len(values) != count:
        warnings.append(f"Applicant field count mismatch for {label}")
    return (values + [None] * count)[:count]


def _split_currency_values(value: str | None, count: int, warnings: list[str]) -> list[float | None]:
    if not value:
        return [None] * count
    amounts = [_parse_money(match.group(0)) for match in re.finditer(r"\$?\d[\d,]*(?:\.\d{2})?", value)]
    clean_amounts = [amount for amount in amounts if amount is not None]
    if len(clean_amounts) not in (0, count):
        warnings.append("Applicant field count mismatch for Annual Salary")
    return (clean_amounts + [None] * count)[:count]


def _parse_money(value: str | None) -> float | None:
    if not value:
        return None
    match = re.search(r"\$?\s*(\d[\d,]*(?:\.\d{1,2})?)", value)
    if not match:
        return None
    return float(match.group(1).replace(",", ""))


def _parse_percentage(value: str | None) -> float | None:
    if not value:
        return None
    match = re.search(r"(\d+(?:\.\d+)?)\s*%", value)
    return float(match.group(1)) if match else None


def _detect_frequency(value: str | None) -> str | None:
    if not value:
        return None
    lowered = value.lower()
    if "fortnight" in lowered:
        return "fortnightly"
    if "week" in lowered:
        return "weekly"
    if "month" in lowered:
        return "monthly"
    if "annual" in lowered or "year" in lowered:
        return "annual"
    return None


def _parse_tica(value: str | None) -> str:
    if not value:
        return "Unknown"
    lowered = value.lower()
    if "not clear" in lowered:
        return "Not Clear"
    if "clear" in lowered:
        return "Clear"
    if "pending" in lowered:
        return "Pending"
    return "Unknown"


def _parse_biography(text: str) -> str | None:
    match = re.search(r"(?is)Biography\s*:?\s*(.*?)(?=\nSummary\s*:|\Z)", text)
    return match.group(1).strip() if match else None


def _parse_other_incomes(text: str, warnings: list[str]) -> list[dict]:
    labels = [
        "pension",
        "family allowance",
        "allowance",
        "benefits",
        "government benefit",
        "child support",
        "other income",
        "centrelink",
    ]
    results: list[dict] = []
    for line in text.splitlines():
        lowered = line.lower()
        if not any(label in lowered for label in labels):
            continue
        if not re.search(r"\b(per\s+week|weekly|per\s+fortnight|fortnightly|per\s+month|monthly|per\s+year|annual|annually)\b", lowered):
            continue
        amount = _parse_money(line)
        if amount is None:
            continue
        frequency = _detect_frequency(line)
        if frequency is None:
            warnings.append("Missing other income frequency")
        label = line.split(":")[0].strip() if ":" in line else line.strip()
        results.append({"label": label, "amount": amount, "frequency": frequency})
    return results


def _parse_appfolio_application(text: str, warnings: list[str]) -> dict:
    applicant_blocks = _appfolio_applicant_blocks(text)
    applicants = []

    for block in applicant_blocks[:MAX_APPLICANTS]:
        applicant = _parse_appfolio_applicant(block)
        applicants.append(applicant)

    if len(applicant_blocks) > MAX_APPLICANTS:
        warnings.append("More than 6 applicants detected")
    if not applicants:
        warnings.append("Missing applicant name")
        applicants = [{"name": "Applicant 1", "age": None, "employment": _empty_employment(), "annual_salary_reference": None}]

    rent_amount = _parse_appfolio_weekly_rent(text)
    if rent_amount is None:
        warnings.append("Missing rent")

    lease_start_date = _first_match(
        r"(?i)(\d{1,2}\s+[A-Z][a-z]+\s+\d{4})\s+\$?\d[\d,]*(?:\.\d{2})?\s*\n+Lease start date\s+Rent offer per week",
        text,
    )
    if lease_start_date is None:
        lease_start_date = _first_match(r"(?i)(\d{1,2}\s+[A-Z][a-z]+\s+\d{4})\s+\$?\d[\d,]*(?:\.\d{2})?\s*\nRent offer per week", text)
    if lease_start_date is None:
        lease_start_date = _first_match(r"(?i)(\d{1,2}\s+[A-Z][a-z]+\s+\d{4})\s*\n+Lease start date", text)
    lease_length = _first_match(r"(?i)(?:Yes|Arranged)[^\n]*\s+(\d{1,2})\s*\n+Inspected property", text)
    if lease_length is None:
        lease_length = _first_match(r"(?i)(\d{1,2})\s+\d{1,2}\s+[A-Z][a-z]+\s+\d{4}\s*\nLease length", text)
    if lease_length is None:
        lease_length = _first_match(r"(?is)(?:Yes|No|Arranged)[^\n]*?\s+(\d{1,2})\s+Inspected\s*(?:property|operty)\s+Lease length", text)

    application = {
        "property_address": _parse_appfolio_property_address(text),
        "rent": {"amount": rent_amount, "frequency": "weekly" if rent_amount is not None else None},
        "lease_term": f"{lease_length} Months" if lease_length else None,
        "lease_start_date": lease_start_date,
        "inspected": _parse_appfolio_inspected(text),
        "relationship": None,
        "other_adult_occupants": _parse_other_adult_occupants(text),
        "child_occupants": None,
        "pets": _parse_pets(text),
        "tica_status": "Unknown",
        "rental_history": _parse_rental_history(text),
        "rental_reference_status": _parse_rental_reference_status(text),
        "biography": _parse_meet_section(text),
        "stated_total_household_income": _first_match_money(r"(?is)total income per year\s+\$?([\d,]+(?:\.\d{2})?)", text),
        "stated_affordability_percentage": None,
        "stated_income_sources": _parse_appfolio_income_sources(text, include_salary=True),
        "other_income_candidates": [],
    }

    return {
        "application": application,
        "applicants": applicants,
        "warnings": warnings,
        "raw_text": text,
    }


def _appfolio_applicant_blocks(text: str) -> list[dict]:
    matches = list(re.finditer(r"(?im)^(.+?)\nApplicant\s+(\d+)\s+of\s+(\d+)", text))
    blocks = []
    if matches:
        for index, match in enumerate(matches):
            start = match.start()
            end = matches[index + 1].start() if index + 1 < len(matches) else _payslip_start(text)
            blocks.append({"name": match.group(1).strip(), "text": text[start:end]})
        return blocks

    name = _first_match(r"(?is)Application details\s+([A-Z][A-Za-z' -]+)\s*\n", text)
    if name:
        start = text.find(name)
        blocks.append({"name": name, "text": text[start:_payslip_start(text)]})
    return blocks


def _parse_appfolio_applicant(block: dict) -> dict:
    block_text = block["text"]
    dob = _first_match(r"(?im)^.*?(\d{1,2}\s+[A-Z][a-z]+\s*\d{4})\s*$", block_text)
    employment = _parse_appfolio_employment(block_text)
    stated_income = _parse_appfolio_salary_income(block_text)

    return {
        "name": _clean_name(block["name"]),
        "age": _age_from_dob(dob),
        "employment": employment,
        "annual_salary_reference": None,
        "stated_annual_salary_reference": stated_income,
    }


def _parse_appfolio_employment(block_text: str) -> dict:
    role_match = re.search(
        r"(?is)Employment\s+Current role(?:\s+Current reference)?\s+(.*?)(?:\nFinances|\nSupporting documents|\Z)",
        block_text,
    )
    if not role_match:
        role_match = re.search(
            r"(?is)Current role(?:\s+Current reference)?\s+(.*?)(?:\nFinances|\nSupporting documents|\Z)",
            block_text,
        )
    if not role_match:
        return _empty_employment()

    lines = [_clean_employment_line(line) for line in role_match.group(1).splitlines() if line.strip()]
    lines = [line for line in lines if line]
    position = lines[0] if len(lines) > 0 else None
    company = lines[1] if len(lines) > 1 else None
    length = None
    for index, line in enumerate(lines):
        if "present" in line.lower():
            length_parts = [line]
            if index + 1 < len(lines) and re.search(r"\(\d+", lines[index + 1]):
                length_parts.append(lines[index + 1])
            length = ", ".join(length_parts)
            break

    return {
        "confirmed": "Confirmed" if position or company else None,
        "company": company,
        "position": position,
        "type": None,
        "length": length,
    }


def _parse_appfolio_property_address(text: str) -> str | None:
    before_details = text.split("Application details", 1)[0]
    lines = [_clean_property_line(line) for line in before_details.splitlines() if line.strip()]
    lines = [line for line in lines if line]
    address_lines = []
    for line in lines:
        if re.search(r"(?i)available|rent|\$|\b\d+\s+\d+\s+\d+\b", line):
            break
        address_lines.append(line)
    return ", ".join(address_lines[:2]) if address_lines else (lines[0] if lines else None)


def _parse_appfolio_weekly_rent(text: str) -> float | None:
    weekly_rent = _first_match_money(r"(?is)\$?\s*([\d,]+(?:\.\d{2})?)\s*(?:per\s*)?week\b", text)
    if weekly_rent is not None:
        return weekly_rent

    rent_offer = re.search(
        r"(?is)\$?\s*([\d,]+(?:\.\d{2})?)\s*\n+\s*(?:Lease start date\s+)?Rent offer per week",
        text,
    )
    if rent_offer:
        return float(rent_offer.group(1).replace(",", ""))

    return _first_money_before_label(text, "Rent offer per week")


def _parse_appfolio_inspected(text: str) -> str | None:
    if re.search(r"(?is)Yes\s*\([^)]*\).*?Inspected property", text):
        return "Yes"
    if re.search(r"(?is)Arranged\s*\([^)]*\).*?Inspected property", text):
        return "Arranged"
    if re.search(r"(?is)\bNo\b.*?Inspected\s*(?:property|operty)", text):
        return "No"
    return None


def _parse_other_adult_occupants(text: str) -> str | None:
    match = re.search(r"(?i)Rent as percentage\s+(\d+)\s*\(adult\)", text)
    if match:
        return f"{match.group(1)} adult"
    return None


def _parse_pets(text: str) -> str | None:
    if re.search(r"(?is)Did the tenant have a pet.*?\nNo\b", text):
        return "None"
    return None


def _parse_rental_history(text: str) -> str | None:
    match = re.search(r"(?is)Residential history\s+Current address(?:\s+Current reference)?\s+(.*?)(?:\nEmployment|\nReference feedback|\Z)", text)
    if not match:
        return None
    lines = [line.strip() for line in match.group(1).splitlines() if line.strip()]
    return ", ".join(lines[:4]) if lines else None


def _parse_rental_reference_status(text: str) -> str | None:
    if re.search(r"(?is)Would you rent to this tenant again\?.*?\nYes\b", text):
        return "Positive"
    if "No reference was provided" in text:
        return "No reference was provided"
    return None


def _parse_meet_section(text: str) -> str | None:
    match = re.search(r"(?is)Meet\s+\w+\s+(.*?)(?:\nApplication summary|\Z)", text)
    return " ".join(match.group(1).split()) if match else None


def _parse_appfolio_other_incomes(text: str, warnings: list[str]) -> list[dict]:
    results = _parse_appfolio_income_sources(text, include_salary=False)
    return results or _parse_other_incomes(text, warnings)


def _parse_appfolio_salary_income(text: str) -> float | None:
    annual_salary = _first_match_money(r"(?is)\bAnnual Salary\s*:?\s*\$?([\d,]+(?:\.\d{2})?)", text)
    if annual_salary is not None:
        return annual_salary

    for source in _parse_appfolio_income_sources(text, include_salary=True):
        if source["label"] == "Salary" and source["frequency"] in MULTIPLIERS:
            return round(source["amount"] * MULTIPLIERS[source["frequency"]], 2)
    return None


def _parse_appfolio_income_sources(text: str, include_salary: bool) -> list[dict]:
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    results: list[dict] = []
    seen: set[tuple[str, float, str]] = set()

    for index, line in enumerate(lines):
        labels = _appfolio_income_labels(line, include_salary=True)
        if not labels:
            continue

        window = " ".join(lines[index : index + 3])
        amount_matches = list(re.finditer(
            r"\$?\s*([\d,]+(?:\.\d{2})?)\s*(?:per\s+)?(week|weekly|fortnight|fortnightly|month|monthly|year|annual|annually)",
            window,
            flags=re.IGNORECASE,
        ))
        if not amount_matches:
            continue

        for label_index, label in enumerate(labels):
            if label == "Salary" and not include_salary:
                continue

            amount_match = amount_matches[label_index] if label_index < len(amount_matches) else amount_matches[0]
            amount = float(amount_match.group(1).replace(",", ""))
            frequency = _normalise_frequency_word(amount_match.group(2))
            key = (label, amount, frequency)
            if key in seen:
                continue

            seen.add(key)
            results.append({"label": label, "amount": amount, "frequency": frequency})

    return results


def _appfolio_income_label(line: str, include_salary: bool) -> str | None:
    labels = _appfolio_income_labels(line, include_salary)
    return labels[0] if labels else None


def _appfolio_income_labels(line: str, include_salary: bool) -> list[str]:
    lowered = line.lower()
    matches: list[tuple[int, int, str]] = []
    for candidate, display_label in APPFOLIO_INCOME_LABELS.items():
        if candidate == "salary" and not include_salary:
            continue
        match = re.search(rf"\b{re.escape(candidate)}\b", lowered)
        if match:
            start, end = match.span()
            if any(start < existing_end and end > existing_start for existing_start, existing_end, _ in matches):
                continue
            matches.append((start, end, display_label))
    return [label for _, _, label in sorted(matches)]


def _empty_employment() -> dict:
    return {"confirmed": None, "company": None, "position": None, "type": None, "length": None}


def _first_money_before_label(text: str, label: str) -> float | None:
    pattern = rf"(?is)\$?\s*([\d,]+(?:\.\d{{2}})?)\s*\n+{re.escape(label)}"
    return _money_from_match(re.search(pattern, text))


def _first_match_money(pattern: str, text: str) -> float | None:
    return _money_from_match(re.search(pattern, text))


def _money_from_match(match: re.Match | None) -> float | None:
    if not match:
        return None
    return float(match.group(1).replace(",", ""))


def _first_match(pattern: str, text: str) -> str | None:
    match = re.search(pattern, text)
    return match.group(1).strip() if match else None


def _looks_like_appfolio_application(text: str) -> bool:
    return bool(re.search(r"(?is)Application details.*Application summary.*Rent offer per week", text))


def _clean_name(name: str) -> str:
    return " ".join(part.capitalize() for part in name.split())


def _clean_employment_line(line: str) -> str | None:
    line = line.strip()
    line = re.sub(r"(?i)\s+No reference was provided.*$", "", line).strip()
    if not line or "reference was provided" in line.lower():
        return None
    return line


def _clean_property_line(line: str) -> str | None:
    line = line.strip()
    line = re.sub(r"^1/1\s+", "", line)
    line = re.sub(r"\s+Listed(?:\s+Date)?(?:\s+Available)?(?:\s+Rent)?(?:\s+Bond)?\s*$", "", line, flags=re.IGNORECASE)
    line = re.sub(r"\bPimnpaitia\b", "Pimpama", line, flags=re.IGNORECASE)
    line = re.sub(r"\bPirhpartia\b", "Pimpama", line, flags=re.IGNORECASE)
    line = re.sub(r"@ld!?", "Qld ", line, flags=re.IGNORECASE)
    line = re.sub(r"Gldi?", "Qld ", line, flags=re.IGNORECASE)
    line = re.sub(r"\bGldi?\b", "Qld", line, flags=re.IGNORECASE)
    line = re.sub(r"\b(\d{4})1\b", r"\1", line)
    line = re.sub(r"\s+\d{1,2}\s+[A-Z][a-z]+\s+\d{4}\b.*$", "", line)
    line = line.replace("'", " ").replace("’", " ")
    line = re.sub(r"\s+", " ", line).strip(" ,")
    if not line or re.fullmatch(r"\d+\s+\d+\s+\d+", line):
        return None
    return line


def _age_from_dob(dob: str | None) -> str | None:
    if not dob:
        return None
    try:
        normalised_dob = re.sub(r"([A-Za-z])(\d{4})$", r"\1 \2", dob.strip())
        born = datetime.strptime(normalised_dob, "%d %b %Y").date()
    except ValueError:
        try:
            born = datetime.strptime(dob, "%d %B %Y").date()
        except ValueError:
            return None
    today = date.today()
    age = today.year - born.year - ((today.month, today.day) < (born.month, born.day))
    return f"{age} years old"


def _normalise_frequency_word(value: str) -> str:
    lowered = value.lower()
    if lowered in ("week", "weekly"):
        return "weekly"
    if lowered in ("fortnight", "fortnightly"):
        return "fortnightly"
    if lowered in ("month", "monthly"):
        return "monthly"
    if lowered in ("year", "annual", "annually"):
        return "annual"
    return lowered


def _payslip_start(text: str) -> int:
    matches = [
        match.start()
        for match in re.finditer(r"(?im)^(?:PAYSLIP\b|.*\bPay Slip For\s*:|.*\bPeriod Starting\s*:|Pay Period\s*:|Annual Salary\s*:|FTE Salary PA\s*:)", text)
    ]
    return min(matches) if matches else len(text)
