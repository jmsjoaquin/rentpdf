# Rental Application PDF Processor

Separate MVP app for processing rental application PDFs.

## Structure

- `frontend/`: Next.js + Tailwind UI
- `backend/`: FastAPI PDF processing API
- `docs/`: source-of-truth product and engineering docs

## Backend

```bash
cd backend
python3.12 -m venv .venv312
source .venv312/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.
