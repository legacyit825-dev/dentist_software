"""Remove all __pycache__ folders in the project."""

import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

for cache in ROOT.rglob("__pycache__"):
    shutil.rmtree(cache, ignore_errors=True)

print("Removed all __pycache__ folders.")
