from app.services.application_parser import _detect_frequency

MULTIPLIERS = {
    "weekly": 52,
    "fortnightly": 26,
    "monthly": 12,
    "annual": 1,
}


def compute_income(parsed: dict, payslip_result: dict) -> dict:
    warnings: list[str] = []
    applicants = parsed["applicants"]
    payslips = payslip_result["payslips"]
    income_by_applicant: dict[str, dict] = {}

    for applicant in applicants:
        name = applicant["name"]
        applicant_payslips = [payslip for payslip in payslips if payslip["applicant_name"] == name]
        if len(applicant_payslips) > 1:
            warnings.append("Multiple payslips detected, highest used")

        income = _income_from_payslips(applicant_payslips, warnings)
        if income is None:
            warnings.append("No payslip found")
            income = _income_from_stated_application(applicant, warnings)

        annual_salary_reference = income["annualized"] if income["source"] != "none" else applicant.get("annual_salary_reference")
        income_by_applicant[name] = {
            "net_pay_amount": income["amount"],
            "raw_detected_value": income["raw_detected_value"],
            "frequency": income["frequency"],
            "annualized_net_income": income["annualized"],
            "income_source": income["source"],
            "selected_payslip_reference": income["reference"],
            "annual_salary_reference": annual_salary_reference,
            "confidence": income["confidence"],
        }

    other_incomes = _annualize_other_income(parsed["application"].get("other_income_candidates", []), warnings)
    total_household_income = sum(item["annualized_net_income"] or 0 for item in income_by_applicant.values())
    total_household_income += sum(item["annualized_amount"] or 0 for item in other_incomes)
    weekly_income = total_household_income / 52 if total_household_income else 0

    return {
        "income_by_applicant": income_by_applicant,
        "other_incomes": other_incomes,
        "totals": {
            "total_household_income": round(total_household_income, 2),
            "weekly_income": round(weekly_income, 2),
        },
        "warnings": warnings,
    }


def _income_from_payslips(payslips: list[dict], warnings: list[str]) -> dict | None:
    annualized_options: list[dict] = []
    for payslip in payslips:
        annual_salary = payslip.get("annual_salary_reference")
        if annual_salary is not None:
            annualized_options.append(
                {
                    "amount": annual_salary,
                    "raw_detected_value": annual_salary,
                    "frequency": "annual",
                    "annualized": round(annual_salary, 2),
                    "source": "payslip_annual_salary",
                    "reference": payslip.get("payment_date") or payslip.get("pay_period_end"),
                    "confidence": "high",
                }
            )
            continue

        amount = payslip.get("net_pay")
        source = "payslip_net"
        if amount is None:
            amount = payslip.get("total_earnings")
            source = "payslip_total_earnings"
            if amount is not None:
                warnings.append("Net pay missing, used Total Earnings fallback")
        if amount is None:
            amount = payslip.get("gross_pay")
            source = "payslip_gross"
            if amount is not None:
                warnings.append("Net pay missing, used Gross Pay fallback")
        if amount is None:
            continue

        frequency = payslip.get("pay_frequency")
        if frequency == "unknown" or frequency not in MULTIPLIERS:
            warnings.append("Unable to determine pay frequency")
            continue

        annualized = amount * MULTIPLIERS[frequency]
        annualized_options.append(
            {
                "amount": amount,
                "raw_detected_value": amount,
                "frequency": frequency,
                "annualized": round(annualized, 2),
                "source": source,
                "reference": payslip.get("payment_date") or payslip.get("pay_period_end"),
                "confidence": "high" if source == "payslip_net" else "medium",
            }
        )

    if not annualized_options:
        return None

    values = [item["annualized"] for item in annualized_options]
    if min(values) > 0 and max(values) / min(values) > 1.5:
        warnings.append("High variance in payslip values detected")

    return max(annualized_options, key=lambda item: item["annualized"])


def _income_from_stated_application(applicant: dict, warnings: list[str]) -> dict:
    stated = applicant.get("annual_salary_reference")
    if stated is None:
        warnings.append("No valid income found for applicant")
        return {
            "amount": 0,
            "raw_detected_value": None,
            "frequency": "annual",
            "annualized": 0,
            "source": "none",
            "reference": None,
            "confidence": "low",
        }
    warnings.append("Used stated application income fallback")
    return {
        "amount": stated,
        "raw_detected_value": stated,
        "frequency": "annual",
        "annualized": stated,
        "source": "stated_application",
        "reference": None,
        "confidence": "low",
    }


def _annualize_other_income(candidates: list[dict], warnings: list[str]) -> list[dict]:
    results: list[dict] = []
    for candidate in candidates:
        frequency = candidate.get("frequency") or _detect_frequency(candidate.get("label"))
        amount = candidate.get("amount")
        if frequency not in MULTIPLIERS:
            warnings.append("Missing other income frequency")
            annualized = None
        else:
            annualized = round(amount * MULTIPLIERS[frequency], 2)
        results.append(
            {
                "label": candidate.get("label"),
                "amount": amount,
                "frequency": frequency,
                "annualized_amount": annualized,
            }
        )
    return results
