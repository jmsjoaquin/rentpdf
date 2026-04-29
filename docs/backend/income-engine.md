# Income Engine Specification

## 1. Overview

The Income Engine is responsible for determining the **accurate household income** of applicants based on rental application PDFs.

It prioritizes **payslip-derived net income** over stated income and ensures all income sources are normalized into annual values before affordability calculation.

---

## 2. Core Responsibilities

- Extract income from payslips
- Detect income frequency
- Convert income to annual values
- Select the most representative income per applicant
- Apply safe fallback strategies when data is incomplete
- Include other income sources (e.g., pension, allowance)
- Provide a transparent income breakdown for internal processing

---

## 3. Income Source Priority

```text
1. Net Pay (primary)
2. Total Earnings
3. Gross Pay (last resort)
4. Stated application income (final fallback)

Annual salary found in the application is treated as reference only, unless no payslip data exists.

4. Applicant Income Logic
Step 1: Detect Payslips

For each applicant:

Collect all payslips found in the PDF
Group payslips by applicant
Step 2: Extract Income Fields

From each payslip, extract:

Net Pay / Net Payment
Total Earnings
Gross Pay
Pay Period (start and end dates)
Pay Frequency (if explicitly stated)
Payment Date
Step 3: Detect Frequency

Priority:

Use explicit "Pay Frequency" field if present
Infer from Pay Period:
7 days → weekly
14 days → fortnightly
28–31 days → monthly

Fallback:

If frequency cannot be determined:
set frequency = "unknown"
do not compute annualized income
add warning:
"Unable to determine pay frequency"
Step 4: Annualize Income

Convert to annual:

weekly × 52
fortnightly × 26
monthly × 12

If frequency = unknown:

do not annualize
add warning
Step 5: Select Best Payslip

If multiple payslips exist:

Annualize each valid payslip
Select the highest annualized value ONLY IF:
values are within reasonable range

If large variance detected:

add warning:
"High variance in payslip values detected"
Step 6: Fallback Logic

If no valid payslip income is available:

Use stated application income
Mark:
income_source = "stated_application"
confidence = "low"
Step 7: Zero Income Handling

If no income is found:

annualized_net_income = 0
add warning:
"No valid income found for applicant"
5. Other Income Handling

Include additional income only if:

clearly stated in the PDF
recurring
has identifiable frequency
Supported Types
Pension
Family allowance
Government benefits
Child support
Other recurring income
Required Fields

Each entry must include:

label
amount
frequency
Conversion
weekly × 52
fortnightly × 26
monthly × 12
annual × 1

If frequency is missing:

do not annualize
add warning
6. Total Household Income
total_household_income =
sum(applicant annualized net income)
+
sum(other annualized income)
7. Output Schema
Per Applicant
{
  "name": "Applicant Name",
  "net_pay_amount": 1857.00,
  "raw_detected_value": 1857.00,
  "frequency": "weekly",
  "annualized_net_income": 96564.00,
  "income_source": "payslip_net",
  "selected_payslip_reference": "2026-04-22",
  "annual_salary_reference": 96564.00,
  "confidence": "high"
}
Other Income
{
  "label": "Family Allowance",
  "amount": 200,
  "frequency": "weekly",
  "annualized_amount": 10400
}
Final Output
{
  "applicant_incomes": [...],
  "other_incomes": [...],
  "total_household_income": 182503.10
}
8. Edge Cases
Multiple Payslips
Select highest valid annualized value
Detect abnormal variance
Missing Net Pay

Fallback order:

Net Pay → Total Earnings → Gross Pay → Stated Income

Add warning when fallback used.

Missing Frequency
Do not assume silently
Set as unknown
Add warning
No Income Found
Set income = 0
Add warning
9. Warnings

The Income Engine must produce warnings when:

No payslip found
Used fallback income
Frequency inferred
Frequency unknown
Net pay missing
Multiple payslips detected
High variance detected
Missing other income frequency
10. Data Integrity Rule

The Income Engine must NOT introduce or assume income values.

Allowed:

extracted values
computed annualization

Not allowed:

guessed values
inferred income without basis

All outputs must be traceable to extracted data.

11. Summary Output Rule

Detailed income breakdown must NOT be included in the final summary.

Allowed in summary:

total household income
affordability percentage
employment details

Not allowed in summary:

net pay values
pay frequency
payslip references
income breakdown
12. Design Principles
Use NET PAY primarily
Avoid underestimating income
Never overestimate income without justification
Prefer accuracy over optimism
Always normalize to annual
Keep logic deterministic (no AI guessing)
Make assumptions transparent via warnings
13. Future Enhancements (Optional)
Payslip averaging instead of highest
Confidence scoring improvements
ML-based income classification
Anomaly detection for inconsistent income