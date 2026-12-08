"""Remove migration files (for development resets only)."""

from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

for migration in (ROOT / "apps").glob("*/migrations/*.py"):
    if migration.name != "__init__.py":
        migration.unlink(missing_ok=True)

print("Removed migration files.")
