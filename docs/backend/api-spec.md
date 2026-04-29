# API Specification

## 1. Overview

This API handles rental application PDF processing.

Responsibilities:
- Accept PDF uploads
- Extract application and payslip data
- Compute income and affordability
- Generate structured data and summary
- Return processed result as JSON

No database is used. Files are processed temporarily only.

---

## 2. Base URL

```text
http://localhost:8000
3. Endpoints
POST /api/process-pdf
Description

Uploads a rental application PDF and returns extracted data, income breakdown, affordability calculation, and generated summary.

Request
Content-Type
multipart/form-data
Body
file: PDF file (required)
Example Request (cURL)
curl -X POST http://localhost:8000/api/process-pdf \
  -F "file=@application.pdf"
4. Response
Status: 200 OK
{
  "application": {
    "property_address": "90/7 Angela Way, Pimpama, Qld 4209",
    "rent": {
      "amount": 745,
      "frequency": "weekly"
    },
    "lease_term": "6 Months",
    "lease_start_date": "26 May 2026",
    "inspected": "Yes",
    "relationship": "Defacto",
    "other_adult_occupants": "None",
    "child_occupants": "None",
    "pets": "None",
    "tica_status": "Clear"
  },

  "applicants": [
    {
      "name": "Abby Baumann",
      "age": "19 years old",
      "employment": {
        "confirmed": "Confirmed",
        "company": "Apave NDT",
        "position": "NDT Technicians Trainee",
        "type": "Full-Time",
        "length": "11 Months, Commenced on May 2025"
      },
      "income": {
        "net_pay_amount": 983.00,
        "frequency": "weekly",
        "annualized_net_income": 51180.48,
        "income_source": "payslip_net",
        "selected_payslip_reference": "2026-02-17",
        "annual_salary_reference": 51180.48
      }
    }
  ],

  "other_incomes": [
    {
      "label": "Family Allowance",
      "amount": 200,
      "frequency": "weekly",
      "annualized_amount": 10400
    }
  ],

  "totals": {
    "total_household_income": 147744.48,
    "weekly_income": 2841.24
  },

  "affordability": {
    "percentage": 26,
    "status": "within_threshold"
  },

  "structured_data": {
    "table": {
      "headers": ["Field", "Applicant 1", "Applicant 2"],
      "rows": [...]
    }
  },

  "summary": "Abby Baumann and Archie Bond have applied for the property...",

  "warnings": [
    "Frequency inferred from pay period",
    "Multiple payslips detected, highest used"
  ]
}
5. Response Fields
application

General application details.

applicants[]

Applicant-specific data.

applicants[].income

Income details derived from payslips.

other_incomes[]

Additional income sources.

totals

Aggregated household income.

affordability

Computed affordability result.

structured_data

Table-ready format for frontend rendering.

summary

Narrative summary.

warnings

List of issues or assumptions.

6. Error Responses
400 Bad Request
{
  "error": "Invalid file type. Only PDF is allowed."
}
422 Unprocessable Entity
{
  "error": "Unable to extract text from PDF"
}
500 Internal Server Error
{
  "error": "Unexpected server error"
}
7. File Handling
Uploaded PDFs are stored temporarily
Files are deleted:
After processing OR
Within 24 hours
8. Limits
Max file size: 10 MB (configurable)
Max applicants: 6
9. Future Endpoints (Optional)
GET /api/health
{
  "status": "ok"
}
POST /api/recompute

Used when user edits values on frontend.

{
  "rent": 745,
  "income": 147744.48
}

Response:

{
  "affordability": {
    "percentage": 26,
    "status": "within_threshold"
  }
}
10. Design Principles
Stateless API
No database dependency
Deterministic parsing (no AI guessing)
Clear error handling
Transparent warnings
Fast response (1–3 seconds typical)
11. Security
Accept only PDF files
Validate file size
Do not persist sensitive documents
Do not expose file paths
