"""Writing and checking payloads: JSON as the browser expects it, Arrow IPC when pyarrow is installed, and a check
against the JSON Schema (full with the optional `jsonschema` package, structural without it)."""

from __future__ import annotations

import json
import math
from importlib import resources
from typing import Any

from ._models import CHART_NAMES, PAYLOAD_VERSION
from .errors import PayloadError

ARROW_PAYLOAD_KEY = "charts.payload"


def _plain(value: Any) -> Any:
    """Whole floats as integers and NaN or infinity as null, as JavaScript's JSON.stringify writes them."""
    if isinstance(value, float):
        if not math.isfinite(value):
            return None
        if value.is_integer() and abs(value) < 2**53:
            return int(value)
        return value
    if isinstance(value, dict):
        return {k: _plain(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [_plain(v) for v in value]
    return value


def to_json(payload: dict[str, Any], indent: int | None = None) -> str:
    """The payload as JSON text, byte for byte what the TypeScript builder writes for the same data."""
    separators = (",", ":") if indent is None else (",", ": ")
    return json.dumps(_plain(payload), ensure_ascii=False, separators=separators, indent=indent, allow_nan=False)


def schema() -> dict[str, Any]:
    """The JSON Schema of the payload (the file the models are generated from)."""
    return json.loads(resources.files("charts").joinpath("schema/payload.v1.schema.json").read_text(encoding="utf-8"))


def _fields(data: dict[str, Any]) -> set[str]:
    if "columns" in data:
        return set(data["columns"])
    return {key for row in data.get("rows", []) for key in row}


def validate(payload: Any) -> dict[str, Any]:
    """Checks a payload and returns it; raises PayloadError (DATA_E_PAYLOAD_INVALID or DATA_E_PAYLOAD_VERSION)."""
    if not isinstance(payload, dict):
        raise PayloadError("DATA_E_PAYLOAD_INVALID", {"problem": f"expected an object, got {type(payload).__name__}"})
    if payload.get("version") != PAYLOAD_VERSION:
        raise PayloadError("DATA_E_PAYLOAD_VERSION", {"found": payload.get("version"), "supported": PAYLOAD_VERSION})
    try:
        import jsonschema  # type: ignore[import-not-found]
    except ImportError:
        jsonschema = None
    if jsonschema is not None:
        errors = sorted(jsonschema.Draft202012Validator(schema()).iter_errors(_plain(payload)), key=lambda e: list(e.path))
        if errors:
            where = "/".join(str(p) for p in errors[0].path) or "payload"
            raise PayloadError("DATA_E_PAYLOAD_INVALID", {"problem": f"{where}: {errors[0].message}"})
    else:
        if payload.get("chart") not in CHART_NAMES:
            raise PayloadError("DATA_E_PAYLOAD_INVALID", {"problem": f'"chart" must be one of {", ".join(CHART_NAMES)}'})
        data = payload.get("data")
        if not isinstance(data, dict) or ("rows" not in data and "columns" not in data):
            raise PayloadError("DATA_E_PAYLOAD_INVALID", {"problem": '"data" must hold "rows" or "columns"'})
    fields = _fields(payload["data"])
    for channel, target in payload.get("encoding", {}).items():
        names = [target] if isinstance(target, str) else list(target.values()) if isinstance(target, dict) else list(target)
        for name in names:
            if fields and name not in fields:
                raise PayloadError("DATA_E_PAYLOAD_INVALID", {"problem": f'"encoding.{channel}" names "{name}", which is not in the data'})
    return payload


def _columns(payload: dict[str, Any]) -> dict[str, list[Any]]:
    data = payload["data"]
    if "columns" in data:
        return data["columns"]
    rows = data["rows"]
    keys = list(dict.fromkeys(key for row in rows for key in row))
    return {key: [row.get(key) for row in rows] for key in keys}


def to_arrow(payload: dict[str, Any]) -> bytes:
    """The payload as Arrow IPC (stream format): the data as columns, everything else as JSON in the schema
    metadata under "charts.payload". Read it in the browser with `tableFromIPC` and `payloadFromArrowTable`.
    Needs pyarrow (`pip install "charts[arrow]"`)."""
    import pyarrow as pa  # type: ignore[import-not-found]

    columns = _columns(payload)
    arrays = {}
    for key, values in columns.items():
        if any(isinstance(v, (list, tuple)) for v in values):
            arrays[key] = pa.array([None if v is None else [float(p) for p in v] for v in values], type=pa.list_(pa.float64()))
        elif all(v is None or (isinstance(v, (int, float)) and not isinstance(v, bool)) for v in values):
            arrays[key] = pa.array(
                [None if v is None or (isinstance(v, float) and not math.isfinite(v)) else float(v) for v in values], type=pa.float64()
            )
        else:
            arrays[key] = pa.array(values)
    head = {k: v for k, v in payload.items() if k != "data"}
    table = pa.table(arrays).replace_schema_metadata({ARROW_PAYLOAD_KEY: to_json(head)})
    sink = pa.BufferOutputStream()
    with pa.ipc.new_stream(sink, table.schema) as writer:
        writer.write_table(table)
    return sink.getvalue().to_pybytes()


def from_arrow(data: bytes) -> dict[str, Any]:
    """Reads what `to_arrow` wrote back into a payload (data as columns)."""
    import pyarrow as pa  # type: ignore[import-not-found]

    table = pa.ipc.open_stream(data).read_all()
    meta = table.schema.metadata or {}
    head = json.loads(meta[ARROW_PAYLOAD_KEY.encode()].decode("utf-8"))
    columns = {name: table.column(name).to_pylist() for name in table.column_names}
    return validate({**head, "data": {"columns": columns}})


def payload_bytes(payload: dict[str, Any]) -> int:
    """Size of the payload as compact JSON, in bytes."""
    return len(to_json(payload).encode("utf-8"))
