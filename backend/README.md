# Backend

Use Python 3.12 for the backend when PaddleOCR is enabled. PaddlePaddle does not currently install in the Python 3.14 virtual environment on this machine.

```bash
python3.12 -m venv .venv312
source .venv312/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
