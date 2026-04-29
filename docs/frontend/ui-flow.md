# Frontend UI & UX Specification

## 1. Overview

The frontend is responsible for:

- Uploading rental application PDFs
- Displaying extracted data
- Allowing user review and edits
- Showing affordability results
- Generating a clean, copy-ready summary

The UI must follow a **modern SaaS-style design** with clear separation between:

- Internal review data (income breakdown, raw fields)
- Final output (summary)

---

## 2. Tech Stack

- Next.js
- Tailwind CSS
- localStorage (for storing processed result)

---

## 3. Page Structure

```text
/
└── Upload Page

/review
└── Review Page
4. Upload Page (Landing)
Purpose

Allow user to upload a PDF and start processing.

Layout
Centered container

[ Header ]
[ Upload Card ]
[ Feature Cards ]
Components
Title: "Rental Application Processor"
UploadDropzone
Process Button
Privacy Note
Upload Flow
User uploads PDF
↓
Frontend validates file
↓
POST /api/process-pdf
↓
Show loading state
↓
Receive response
↓
Save to localStorage
↓
Redirect to /review
5. Review Page (Main UI)
Layout (Desktop)
-------------------------------------------------
| Header (Property + Affordability Badge)       |
-------------------------------------------------
| Left Column            | Right Column          |
|------------------------|-----------------------|
| Application Details    | Summary Panel (sticky)|
| Applicant Table        |                       |
| Income Breakdown       |                       |
| Warnings               |                       |
-------------------------------------------------
Layout (Mobile)
Header
Application Details
Applicant Table
Income Breakdown
Warnings
Summary Panel
6. Header Section

Display:

Property Address
Rent
Lease Term
Affordability %
Status Badge

Example:

Affordability: 26%  → Within Threshold
7. Application Details Card

Editable fields:

Property Address
Rent
Lease Term
Lease Start Date
Relationship
Occupants
Pets
TICA Status
8. Applicant Table
Rules
Support 1–6 applicants
Dynamic columns
Editable values
Example
Field | Applicant 1 | Applicant 2
Name  | Abby        | Archie
Age   | 19          | 22
Company | Apave     | Plant & Labour
9. Income Breakdown (INTERNAL ONLY)
Purpose

Display how income was computed.

Display
Net Pay
Frequency
Annualized Income
Source (payslip / fallback)
Payslip reference
Important Rule
This section is for review only.
It must NOT appear in the final summary.
10. Other Income Section

Display:

Label | Amount | Frequency | Annualized

If none:

No other income detected
11. Affordability Section

Display:

Weekly Rent
Total Household Income
Weekly Income
Affordability %
Status Rules
≤33% → Within recommended threshold
>33% → Above recommended threshold
12. Warnings Section

Display system warnings:

Missing payslip
Fallback used
Frequency inferred
OCR used
Applicant limit exceeded
13. Summary Panel (FINAL OUTPUT)
Behavior
Sticky on desktop
Bottom section on mobile
Content

Generated summary (3 paragraphs):

Overview
Income + Employment
Rental + TICA
Actions
Copy Summary
Regenerate Summary (after edits)
Clear Data
Rule
Summary must NOT include:
- net pay
- frequency
- payslip references
- income breakdown

Summary must ONLY include:
- total household income
- affordability %
- employment details
14. localStorage

Key:

rental_application_result

Store:

application
applicants
totals
affordability
warnings
summary

Do NOT store:

PDF file
15. Empty State

If no data:

No processed application found.
Upload a PDF first.
16. Error Handling

Handle:

Invalid file type
Upload failure
Backend error
Extraction failure
17. Design System (Modern Style)

Use Tailwind:

bg-slate-50
bg-white
rounded-2xl
shadow-sm
border border-slate-200
p-6
text-slate-900
text-slate-500
18. UX Principles
Clean and minimal
Fast processing feedback
Editable data before final output
Clear separation:
internal data vs final summary
Copy-ready output
19. Component Structure
components/
├── UploadDropzone.tsx
├── ReviewHeader.tsx
├── ApplicationDetailsCard.tsx
├── ApplicantTable.tsx
├── IncomeBreakdown.tsx
├── OtherIncomeTable.tsx
├── AffordabilityCard.tsx
├── WarningsList.tsx
└── SummaryPanel.tsx
20. Design Principle
Frontend = review + presentation layer

NOT responsible for:
- parsing logic
- income calculation
- business logic

Only:
- display
- edit
- present