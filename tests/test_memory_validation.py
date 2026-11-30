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
