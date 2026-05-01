import logging

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import JSONResponse

from app.services.affordability_engine import compute_affordability
from app.services.application_parser import parse_application
from app.services.cleanup_service import delete_file
from app.services.income_engine import compute_income
from app.services.payslip_parser import parse_payslips
from app.services.pdf_extractor import extract_pdf_text
from app.services.structured_formatter import build_structured_table
from app.services.summary_generator import generate_summary
from app.services.upload_service import save_temporary_pdf

router = APIRouter()
logger = logging.getLogger(__name__)


@router.post("/api/process-pdf")
async def process_pdf(file: UploadFile = File(...)) -> dict:
    filename = file.filename or ""
    if file.content_type != "application/pdf" or not filename.lower().endswith(".pdf"):
        return JSONResponse(status_code=400, content={"error": "Invalid file type. Only PDF is allowed."})

    path = None
    try:
        path = await save_temporary_pdf(file)
        extraction = extract_pdf_text(path)
        if not extraction.text.strip():
            return JSONResponse(status_code=422, content={"error": "Unable to extract text from PDF"})

        parsed = parse_application(extraction.text)
        payslips = parse_payslips(extraction.text, parsed["applicants"])
        income = compute_income(parsed, payslips)
        affordability = compute_affordability(parsed["application"].get("rent"), income["totals"])

        application = parsed["application"]
        applicants = parsed["applicants"]
        for applicant in applicants:
            applicant_income = income["income_by_applicant"].get(applicant["name"])
            applicant["income"] = applicant_income
            if applicant_income and applicant_income.get("annual_salary_reference") is not None:
                applicant["annual_salary_reference"] = applicant_income["annual_salary_reference"]

        warnings = [
            *extraction.warnings,
            *parsed["warnings"],
            *payslips["warnings"],
            *income["warnings"],
            *affordability["warnings"],
        ]
        warnings = list(dict.fromkeys(warnings))

        response = {
            "application": application,
            "applicants": applicants,
            "other_incomes": income["other_incomes"],
            "totals": income["totals"],
            "affordability": affordability["affordability"],
            "structured_data": {
                "table": build_structured_table(application, applicants),
            },
            "summary": generate_summary(application, applicants, income["totals"], affordability["affordability"]),
            "warnings": warnings,
        }
        return response
    except HTTPException as exc:
        detail = exc.detail if isinstance(exc.detail, dict) else {"error": str(exc.detail)}
        return JSONResponse(status_code=exc.status_code, content=detail)
    except Exception:
        logger.exception("Unexpected error while processing PDF")
        return JSONResponse(status_code=500, content={"error": "Unexpected server error"})
    finally:
        if path:
            delete_file(path)
