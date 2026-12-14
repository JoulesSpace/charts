import math

import pytest

import charts
from charts.errors import PayloadError


def small():
    return charts.build_payload(
        [{"d": "2026-01-01", "v": 1.0, "e": [0.5, 1.5]}, {"d": "2026-01-02", "v": None, "e": None}], "line", index="d", series=["v"]
    )


def test_json_writes_numbers_as_javascript_does():
    text = charts.to_json({"a": 2.0, "b": float("nan"), "c": 0.1 + 0.2, "d": [1.0, math.inf]})
    assert text == '{"a":2,"b":null,"c":0.30000000000000004,"d":[1,null]}'


def test_arrow_round_trip():
    payload = small()
    back = charts.from_arrow(charts.to_arrow(payload))
    assert back["data"]["columns"]["d"] == ["2026-01-01", "2026-01-02"]
    assert back["data"]["columns"]["v"] == [1.0, None]
    assert back["meta"] == payload["meta"]


def test_validate_names_the_problem():
    payload = small()
    with pytest.raises(PayloadError) as err:
        charts.validate({**payload, "version": 2})
    assert err.value.code == "DATA_E_PAYLOAD_VERSION"
    with pytest.raises(PayloadError) as err:
        charts.validate({**payload, "encoding": {"index": "nope"}})
    assert err.value.code == "DATA_E_PAYLOAD_INVALID"


def test_builder_errors_use_catalogue_codes():
    with pytest.raises(PayloadError) as err:
        charts.build_payload([{"month": "Jan", "sales": 1}], "bar", index="month", series=["sale"])
    assert err.value.code == "CHART_E_FIELD_MISSING"
    assert err.value.params["suggestion"] == "sales"
    assert "docs/data/errors#chart-e-field-missing" in err.value.to_dict()["docs"]
    with pytest.raises(PayloadError) as err:
        charts.build_payload([{"a": 1, "b": 2}], "line", index="a", series=["b"], time_unit="month")
    assert err.value.code == "DATA_E_PAYLOAD_OPTION"
    assert err.value.to_dict(locale="de")["user"].startswith("Dieses Diagramm")
