from pathlib import Path
from tempfile import NamedTemporaryFile

from fastapi import HTTPException, UploadFile

MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024


async def save_temporary_pdf(file: UploadFile) -> str:
    size = 0
    with NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
        while chunk := await file.read(1024 * 1024):
            size += len(chunk)
            if size > MAX_FILE_SIZE_BYTES:
                Path(tmp.name).unlink(missing_ok=True)
                raise HTTPException(status_code=400, detail={"error": "PDF exceeds the 10 MB file size limit."})
            tmp.write(chunk)
        return tmp.name
