"""The pure builder writes what the TypeScript builder writes, on every shared fixture."""

import pytest
from conftest import CASES, without_generator

import charts


@pytest.mark.parametrize("name,case,expected", CASES, ids=[c[0] for c in CASES])
def test_same_payload_as_typescript(name, case, expected):
    payload = charts.build_payload(case["input"], **charts.options_from_json(case["options"]))
    assert without_generator(payload) == without_generator(expected)
    # and the same JSON text, number for number
    assert charts.to_json(without_generator(payload)) == charts.to_json(without_generator(expected))
    assert payload["meta"]["generator"].startswith("charts-python ")


@pytest.mark.parametrize("name,case,expected", CASES, ids=[c[0] for c in CASES])
def test_typescript_output_matches_the_schema(name, case, expected):
    charts.validate(expected)


def test_field_types_match(field_types):
    for name, case, _ in CASES:
        rows = case["input"]
        keys = list(dict.fromkeys(k for row in rows for k in row))
        found = {key: charts.field_type([row.get(key) for row in rows]) for key in keys}
        assert found == field_types[name], name
