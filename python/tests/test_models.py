"""The generated models and the shipped schema stay in step with the schema the TypeScript side writes."""

import json
from pathlib import Path

import charts
from charts import _models

REPO_SCHEMA = Path(__file__).resolve().parents[2] / "schema" / "payload.v1.schema.json"


def test_shipped_schema_is_the_repo_schema():
    assert charts.schema() == json.loads(REPO_SCHEMA.read_text(encoding="utf-8"))


def test_models_follow_the_schema():
    schema = charts.schema()
    assert list(_models.CHART_NAMES) == schema["$defs"]["ChartName"]["enum"]
    assert list(_models.DATA_TYPES) == schema["$defs"]["DataType"]["enum"]
    assert list(_models.CHANNELS) == schema["$defs"]["Channel"]["enum"]
    assert _models.PAYLOAD_VERSION == schema["properties"]["version"]["const"]
    assert set(_models.ChartPayload.__annotations__) == set(schema["properties"])


def test_catalogue_has_the_payload_codes():
    for code in (
        "DATA_E_PAYLOAD_INVALID",
        "DATA_E_PAYLOAD_VERSION",
        "DATA_E_PAYLOAD_FETCH",
        "DATA_E_PAYLOAD_OPTION",
        "CHART_E_FIELD_MISSING",
    ):
        assert code in charts.catalogue()
