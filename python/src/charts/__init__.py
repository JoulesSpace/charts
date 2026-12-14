"""charts: build chart payloads in Python for the charts React library.

    import charts

    payload = charts.build_payload(df, "line", index="time", series=["value"], points=1000)
    charts.to_json(payload)   # what the browser's useChartData reads

Rows, columns, pandas and Polars DataFrames and DuckDB relations are accepted; large frames and relations are
reduced inside their engine first. The payload format is versioned and described by a JSON Schema shared with the
TypeScript builder.
"""

from ._models import CHART_NAMES, DATA_TYPES, PAYLOAD_VERSION, SCHEMA_URL, ChartPayload
from .build import __version__, build_from_columns, build_payload, field_type, options_from_json, safe_key
from .errors import PayloadError, catalogue
from .export import from_arrow, payload_bytes, schema, to_arrow, to_json, validate

__all__ = [
    "CHART_NAMES",
    "DATA_TYPES",
    "PAYLOAD_VERSION",
    "SCHEMA_URL",
    "ChartPayload",
    "PayloadError",
    "__version__",
    "build_from_columns",
    "build_payload",
    "catalogue",
    "field_type",
    "from_arrow",
    "options_from_json",
    "payload_bytes",
    "safe_key",
    "schema",
    "to_arrow",
    "to_json",
    "validate",
]
