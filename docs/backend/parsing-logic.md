# Parsing Logic Specification

## 1. Overview

The Parsing Logic is responsible for extracting structured rental application data from uploaded PDF files.

It converts raw PDF text into clean fields that can be used by:

- Income Engine
- Affordability Engine
- Structured Table Formatter
- Summary Generator

---

## 2. Parsing Flow

```text
PDF
↓
Extract raw text
↓
Clean / normalize text
↓
Detect application sections
↓
Extract applicant details
↓
Extract property details
↓
Extract employment details
↓
Extract payslip sections
↓
Extract rental history
↓
Extract TICA / biography
↓
Return structured JSON
3. Text Normalization

Before parsing, normalize the text:

Remove extra spaces
Convert repeated newlines into single newlines
Normalize tabs
Normalize currency values
Preserve line breaks where labels are important
Keep URLs

Example:

Application Rent:     $745.00

Should become:

Application Rent: $745.00
4. Application Field Extraction

Extract these fields from the main application section:

Applicant's Name
Property Address
Inspected the property
Application Rent
Lease Term
Lease Start Date
Age of Occupant(s)
Other Adult Occupant(s)
Child Occupant(s)
Relationship of Occupant(s)
Pet(s)
Total Household Income
Affordability Percentage
Employment Confirmed
Employment Company Name
Occupation/Position
Nature of Employment
Length of Employment
Annual Salary
Most Recent Tenancy Reference Status
Most Recent Rental History
TICA Status
Biography
5. Label-Based Parsing

Use label boundaries.

Example:

Applicant's Name:
Abby Baumann
Archie Bond
Property Address:
90/7 Angela Way...

Parser should extract everything between:

Applicant's Name:
Property Address:
6. Applicant Parsing

Rules:

Minimum: 1 applicant
Maximum: 6 applicants
Preserve full names
Ignore empty lines

If more than 6 applicants are detected:

Keep first 6
Add warning

Example:

{
  "applicants": [
    { "name": "Abby Baumann" },
    { "name": "Archie Bond" }
  ]
}
7. Multi-Column Alignment Rule

When parsing multi-applicant fields in one line:

Example:

Employment Confirmed: Confirmed Confirmed

Rules:

Split values by whitespace or alignment
Map values by applicant index
Ensure count matches applicant count

If mismatch:

Assign available values
Fill missing values as null
Add warning
8. Currency Parsing

Convert currency values:

$745.00 → 745.00
$147,744.48 → 147744.48
$1,857.00 → 1857.00
9. Rent Parsing

Default:

frequency = weekly

If frequency not explicitly stated:

Use weekly
Add warning:
"Rent frequency assumed as weekly"

Example:

{
  "rent": {
    "amount": 745.00,
    "frequency": "weekly"
  }
}
10. Payslip Detection

Detect payslips using keywords:

Pay Slip
Payslip
Pay Period
Period Starting
Period Ending
Payment Date
Date Paid
Net Pay
Net Payment
Pay Frequency
Total Earnings
Gross Earnings
11. Payslip Grouping Strategy

Associate payslips with applicants using:

Applicant name near payslip
Employer name consistency
Text proximity

If applicant cannot be determined:

Mark as "unlinked"
Add warning
12. Payslip Field Extraction

Extract:

Applicant name
Employer name
Pay period start
Pay period end
Payment date
Pay frequency
Net Pay / Net Payment
Gross Pay (fallback)
Annual Salary (reference)
13. Frequency Detection

Priority:

Explicit Pay Frequency
Pay period difference

Rules:

7 days → weekly
14 days → fortnightly
28–31 days → monthly

Fallback:

frequency = unknown
Add warning:
"Unable to detect pay frequency"
14. Other Income Detection

Detect using keywords:

pension
family allowance
allowance
benefits
government benefit
child support
other income
Centrelink

Extract:

label
amount
frequency
15. Rental History Parsing

Extract:

Rental reference status
Address
Agent/property manager
Rent amount
Rent frequency
Length of tenancy
Comments
16. TICA Parsing

Detect:

TICA Status:

Values:

Clear
Not Clear
Pending
Unknown
17. Biography Parsing

Extract text after:

Biography:

Until:

Summary:
or end of section
18. Warnings

Return warnings for:

Missing applicant name
More than 6 applicants detected
Missing rent
Missing income
Missing payslip
Unable to detect pay frequency
OCR fallback used
Field mismatch
Unlinked payslip
19. Output Schema
{
  "application": {},
  "applicants": [],
  "payslips": [],
  "other_incomes": [],
  "rental_history": {},
  "warnings": []
}
20. Data Integrity Rule

The parser must not introduce or generate new information.

Allowed:

Extracted data
Clearly derived values

Not allowed:

Assumptions
Enhancements
Generated claims

All outputs must be traceable to the PDF.

21. Design Principles
Deterministic parsing (no guessing)
OCR only as fallback
Keep parsing separate from computation
Always return warnings instead of failing silently