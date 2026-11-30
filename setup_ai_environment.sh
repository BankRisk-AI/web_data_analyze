#!/usr/bin/env bash
set -euo pipefail

# Run from the React project root.
ROOT="$(pwd)"

python3 - <<'PY'
from pathlib import Path

ROOT = Path.cwd()

files = {
    "AGENTS.md": r"""
# AI Agent Instructions

## Project
This repository contains the React frontend of EBA Analyst.

## General rules
- Read docs/memory/CURRENT.md before starting work.
- Follow the architecture documented in PROJECT.md.
- Follow technical decisions in DECISIONS.md.
- Keep changes focused and minimal.
- Never rewrite unrelated files.
- Never overwrite existing user work.
- Do not commit or push without explicit approval.
- Never expose secrets or environment variables.

## Code quality
- Maximum 80 characters per line.
- Prefer maximum 300 lines per source file.
- Split files when responsibility becomes too large.
- Do not split files artificially.
- Avoid duplicated code and logic.
- Prefer existing dependencies and conventions.
- Avoid unnecessary abstractions.
- Keep functions and components focused.

## React rules
- Extract genuinely reusable components.
- Pass data and callbacks through props.
- Keep presentation separate from business logic.
- Extract reusable logic into custom hooks.
- Avoid unnecessary state and effects.
- Use stable keys when rendering lists.
- Avoid prop drilling when context is justified.
- Prefer composition over complex conditional components.
- Preserve existing API contracts.
- Follow existing TypeScript conventions.

## Token efficiency
- Read only files relevant to the task.
- Prefer targeted searches over full directory dumps.
- Use diffs instead of printing entire files.
- Avoid repeating project documentation.
- Keep explanations and reports concise.
- Do not perform redundant analysis or tests.

## Testing
- Run relevant tests after modifications.
- Run lint and type checks when available.
- Never claim a test passed if it was not executed.
- Do not hide errors by disabling rules.

## Memory
- Update CURRENT.md after completed tasks.
- Update PROJECT.md only when stable facts change.
- Record significant decisions in DECISIONS.md.
- Create a concise session report after each task.
- Never invent project state or test results.

## Execution report
At the end of every task report:
1. Completed
2. Modified files
3. Created files
4. Tests and results
5. Remaining issues
6. Next recommended step
7. Memory updates
""".strip() + "\n",

    "CLAUDE.md": r"""
# Claude Code Instructions

Read and follow `AGENTS.md`.

## Before work
1. Read `docs/memory/CURRENT.md`.
2. Read relevant sections of `PROJECT.md`.
3. Check relevant decisions in `DECISIONS.md`.
4. Inspect only files related to the task.

## During work
- Minimize token consumption.
- Prefer small, targeted changes.
- Reuse existing components and utilities.
- Avoid unnecessary dependencies.
- Keep lines at or below 80 characters.
- Prefer files with at most 300 lines.
- Do not artificially fragment code.
- Preserve existing architecture and API contracts.

## After work
1. Review the actual diff.
2. Run relevant tests and checks.
3. Update `CURRENT.md`.
4. Update stable project documentation if needed.
5. Record important technical decisions.
6. Create a session report.
7. Present the execution report.

## Restrictions
- No commit or push without approval.
- No destructive operations without approval.
- No unrelated refactoring.
- No fabricated test results.
- Do not expose secrets.

## Memory priority
CURRENT.md is the source of truth for current progress.
PROJECT.md describes stable architecture.
DECISIONS.md records accepted decisions.

Avoid duplicating information between these files.
""".strip() + "\n",

    "GEMINI.md": r"""
# Gemini Instructions

Follow `AGENTS.md` as the common project instruction source.

Before working:
- Read `docs/memory/CURRENT.md`.
- Consult `PROJECT.md` for relevant architecture.
- Consult `DECISIONS.md` for applicable decisions.

Follow the same coding, React, testing, security and
token-efficiency rules defined in AGENTS.md.

After each task:
- Update CURRENT.md.
- Create a concise session report.
- Record significant technical decisions.
- Report modified files, tests, issues and next steps.

Do not commit, push or perform destructive operations
without explicit approval.
""".strip() + "\n",

    "docs/memory/CURRENT.md": r"""
# Current Project State

## Current work
Initial AI development environment setup.

## Completed
- Memory structure initialized.
- AI agent instructions created.
- Memory validator created.

## In progress
- Initial analysis of the existing React application.

## Known issues
Not yet assessed.

## Last verification
Not yet executed.

## Next step
Analyze the existing frontend architecture and document it.

## Important constraints
- Maximum 80 characters per line.
- Prefer maximum 300 lines per source file.
- Preserve existing implementation.
- Minimize token consumption.
""".strip() + "\n",

    "docs/memory/PROJECT.md": r"""
# Project Overview

## Purpose
Frontend interface for EBA Analyst.

## Technology stack
To be identified from the existing repository.

## Architecture
To be documented after initial project analysis.

## Directory structure
To be documented after initial project analysis.

## Frontend conventions
To be documented after initial project analysis.

## Backend integration
The frontend communicates with the EBA Analyst backend.
Existing API contracts must be preserved.

## Dependencies
Document only relevant direct dependencies.

## Development commands
Document commands from the existing package.json.

## Important constraints
Do not assume technologies or architecture without
inspecting the repository.
""".strip() + "\n",

    "docs/memory/DECISIONS.md": r"""
# Technical Decisions

Record important accepted technical decisions here.

Each decision should contain:

- Date
- Context
- Decision
- Reason
- Consequences

## Decisions

No technical decisions recorded yet.

Do not record temporary implementation details here.
Do not record suggestions as accepted decisions.
""".strip() + "\n",

    "docs/memory/sessions/README.md": r"""
# Development Session Reports

Create one concise Markdown report for each completed task.

Naming convention:

YYYY-MM-DD-short-task-name.md

Each report must contain:

- Objective
- Completed work
- Modified files
- Created files
- Tests and actual results
- Remaining issues
- Next step
- Memory updates

Do not copy complete conversation histories.
Avoid duplicating the entire CURRENT.md content.
""".strip() + "\n",

    ".github/prompts/prompt.txt": r"""
# EBA Analyst Frontend Development Task

Read AGENTS.md, CLAUDE.md and CURRENT.md first.

## Task
[Describe the requested change.]

## Requirements
- Understand the existing implementation first.
- Reuse existing components where appropriate.
- Extract reusable components when justified.
- Pass data and callbacks through props.
- Keep business logic separate from presentation.
- Avoid duplicated code.
- Preserve existing API contracts.
- Keep lines at or below 80 characters.
- Prefer maximum 300 lines per source file.
- Minimize token consumption.
- Modify only relevant files.

## Execution
1. Inspect relevant implementation.
2. Identify the smallest suitable change.
3. Implement the change.
4. Run relevant tests and checks.
5. Review the diff.
6. Update project memory.
7. Create a session report.

## Final report
Provide:
- Completed work
- Modified and created files
- Tests and results
- Remaining issues
- Next recommended step
- Memory updates

Do not commit or push without explicit approval.
""".strip() + "\n",

    "scripts/validate_memory.py": r'''
#!/usr/bin/env python3

from pathlib import Path
import sys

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
'''.strip() + "\n",

    "tests/test_memory_validation.py": r'''
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

from validate_memory import validate


def test_memory_structure_is_valid():
    assert validate() == []


def test_required_files_exist():
    required = [
        "AGENTS.md",
        "CLAUDE.md",
        "GEMINI.md",
        "docs/memory/CURRENT.md",
        "docs/memory/PROJECT.md",
        "docs/memory/DECISIONS.md",
    ]

    for relative in required:
        assert (ROOT / relative).is_file()


def test_current_memory_has_next_step():
    path = ROOT / "docs/memory/CURRENT.md"
    content = path.read_text(encoding="utf-8")

    assert "## Next step" in content
'''.strip() + "\n",
}

created = 0
skipped = 0

for relative, content in files.items():
    path = ROOT / relative

    if path.exists():
        print(f"SKIP: {relative}")
        skipped += 1
        continue

    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    print(f"CREATE: {relative}")
    created += 1

print()
print(f"Created: {created}")
print(f"Skipped: {skipped}")
print("Setup completed.")
PY

echo
echo "Running memory validation..."
python3 scripts/validate_memory.py

echo
echo "Setup finished in: $ROOT"
