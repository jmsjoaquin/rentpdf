def compute_affordability(rent: dict | None, totals: dict) -> dict:
    warnings: list[str] = []
    rent_amount = (rent or {}).get("amount")
    rent_frequency = (rent or {}).get("frequency")

    if rent_amount is None:
        warnings.append("Missing rent")
    if totals.get("weekly_income", 0) <= 0:
        warnings.append("Missing income")

    weekly_rent = _weekly_rent(rent_amount, rent_frequency)
    weekly_income = totals.get("weekly_income") or 0
    percentage = round((weekly_rent / weekly_income) * 100) if weekly_rent and weekly_income else 0

    if not weekly_rent or not weekly_income:
        status = "unknown"
    elif percentage <= 33:
        status = "within_threshold"
    else:
        status = "above_threshold"

    return {
        "affordability": {
            "percentage": percentage,
            "status": status,
            "weekly_rent": weekly_rent,
        },
        "warnings": warnings,
    }


def _weekly_rent(amount: float | None, frequency: str | None) -> float | None:
    if amount is None:
        return None
    if frequency == "fortnightly":
        return round(amount / 2, 2)
    if frequency == "monthly":
        return round((amount * 12) / 52, 2)
    if frequency == "annual":
        return round(amount / 52, 2)
    return amount
