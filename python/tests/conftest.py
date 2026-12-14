import json
from pathlib import Path

import pytest

# the shared fixtures live next to the TypeScript tests, one level above the package
FIXTURES = Path(__file__).resolve().parents[2] / "tests" / "payload-fixtures"


def load_cases() -> list[tuple[str, dict, dict]]:
    cases = []
    for path in sorted((FIXTURES / "cases").glob("*.json")):
        case = json.loads(path.read_text(encoding="utf-8"))
        expected = json.loads((FIXTURES / "expected" / path.name).read_text(encoding="utf-8"))
        cases.append((path.stem, case, expected))
    return cases


CASES = load_cases()


def without_generator(payload: dict) -> dict:
    out = json.loads(json.dumps(payload))
    out["meta"].pop("generator", None)
    return out


@pytest.fixture(scope="session")
def field_types() -> dict:
    return json.loads((FIXTURES / "expected" / "field-types.json").read_text(encoding="utf-8"))
