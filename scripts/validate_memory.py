#!/usr/bin/env python3

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

REQUIRED_FILES = [
    "AGENTS.md",
    "CLAUDE.md",
    "GEMINI.md",
    "docs/memory/CURRENT.md",
    "docs/memory/PROJECT.md",
    "docs/memory/DECISIONS.md",
    "docs/memory/sessions/README.md",
    ".github/prompts/prompt.txt",
]

REQUIRED_SECTIONS = {
    "docs/memory/CURRENT.md": [
        "# Current Project State",
        "## Current work",
        "## Next step",
    ],
    "docs/memory/PROJECT.md": [
        "# Project Overview",
        "## Technology stack",
        "## Architecture",
    ],
    "docs/memory/DECISIONS.md": [
        "# Technical Decisions",
        "## Decisions",
    ],
}


def validate() -> list[str]:
    errors = []

    for relative in REQUIRED_FILES:
        path = ROOT / relative

        if not path.is_file():
            errors.append(f"Missing file: {relative}")
            continue

        if not path.read_text(encoding="utf-8").strip():
            errors.append(f"Empty file: {relative}")

    for relative, sections in REQUIRED_SECTIONS.items():
        path = ROOT / relative

        if not path.is_file():
            continue

        content = path.read_text(encoding="utf-8")

        for section in sections:
            if section not in content:
                errors.append(
                    f"Missing section '{section}' in {relative}"
                )

    return errors


def main() -> int:
    errors = validate()

    if errors:
        print("Memory validation FAILED:")

        for error in errors:
            print(f"- {error}")

        return 1

    print("Memory validation PASSED.")
    print(f"Validated {len(REQUIRED_FILES)} required files.")
    return 0


if __name__ == "__main__":
    sys.exit(main())