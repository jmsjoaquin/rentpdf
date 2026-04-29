from pathlib import Path


def delete_file(path: str) -> None:
    Path(path).unlink(missing_ok=True)
