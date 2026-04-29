# System Design

## 1. Overview

Rental Application PDF Processor is a web application that allows users to upload rental application PDFs, extract application details, calculate affordability, and generate a structured table plus narrative summary.

The system is separate from the existing affordability calculator.

## 2. Tech Stack

- Frontend: Next.js, Tailwind CSS
- Backend: FastAPI, Python
- PDF Processing: pdfplumber, OCR fallback
- Storage: No database for MVP
- Frontend Persistence: localStorage
- Backend File Storage: temporary only

## 3. Main Architecture

User
  ↓
Next.js Frontend
  ↓ upload PDF
FastAPI Backend
  ↓
PDF Extractor
  ↓
Application Parser
  ↓
Payslip Parser
  ↓
Income Engine
  ↓
Affordability Engine
  ↓
Structured Formatter + Summary Generator
  ↓
JSON Response
  ↓
Next.js Review Screen
  ↓
localStorage

## 4. Core Flow
User uploads a rental application PDF.
Frontend sends the PDF to FastAPI.
Backend temporarily stores the PDF.
PDF text is extracted.
Application details are parsed.
Payslip details are parsed per applicant.
Income is calculated using net pay.
Other income is included if available.
Total household income is calculated.
Affordability percentage is calculated.
Structured table data is generated.
Narrative summary is generated.
Result is returned to the frontend.
Frontend stores the result in localStorage.
PDF is deleted after processing or within 24 hours.

## 5. Main Components

## Frontend

Responsible for:

PDF upload
Displaying extracted data
Review/edit screen
Showing affordability result
Showing warnings
Displaying generated summary
Saving result in localStorage
Backend

Responsible for:

Receiving PDF upload
Temporary file handling
PDF text extraction
Parsing application data
Parsing payslips
Computing income
Computing affordability
Generating structured data
Generating summary
Returning JSON result

## 6. Backend Services
upload_service.py
pdf_extractor.py
application_parser.py
payslip_parser.py
income_engine.py
affordability_engine.py
structured_formatter.py
summary_generator.py
cleanup_service.py


## 7. Data Storage

No database will be used for MVP.

Stored in frontend localStorage
Extracted application details
Income breakdown
Other income breakdown
Affordability result
Warnings
Generated summary
Not stored
PDF file
Sensitive document images
Long-term applicant records

## 8. PDF File Handling

Uploaded PDFs are stored temporarily only.

Rules:

PDF is used only for processing.
PDF must not be stored permanently.
PDF must not be saved in localStorage.
Temporary PDF should be deleted after processing or within 24 hours.

## 9. Applicant Limit

The system supports a maximum of 6 applicants.

If more than 6 applicants are detected:

Process only the first 6
Add a warning

## 10. Income Calculation Strategy

The system uses payslip-based net pay as the primary income source.

## Priority:

Payslip net pay
Stated application income as fallback

If multiple payslips exist for one applicant:

Detect frequency
Annualize each payslip
Use the highest annualized net income

Other income such as pension, allowance, benefits, or child support must be included if stated in the PDF.

## 11. Affordability Calculation
total_household_income =
sum(applicant annualized net income)
+
sum(other annualized income)

weekly_income = total_household_income / 52

affordability_percentage =
weekly_rent / weekly_income * 100

Threshold:

33% or less = within recommended threshold
Above 33% = above recommended threshold

## 12. Output Design

The backend returns two main outputs:

Structured Data

Used for table display.

Example:

Field | Applicant 1 | Applicant 2 | ... Applicant 6
Narrative Summary

Generated from structured data.

Summary format:

Overview paragraph
Income and employment paragraph
Rental history and TICA paragraph

## 13. Error and Warning Handling

Warnings may include:

No payslip found
Used stated income fallback
Frequency inferred
Missing rent
Missing income
More than 6 applicants detected
OCR was used
Salary mismatch detected

## 14. Security and Privacy
No permanent PDF storage
No database for MVP
Processed data is stored only in user browser localStorage
User can clear processed result
Backend deletes temporary files

## 15. MVP Scope

Included:

PDF upload
PDF extraction
Application parsing
Payslip net pay logic
Affordability computation
Structured table
Narrative summary
localStorage persistence

Not included:

User accounts
Database
Admin dashboard
Long-term history
Email sending