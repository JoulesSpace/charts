"""A payload endpoint with zoom round trips, for useChartData in the browser. Not part of the package.

    pip install -e "python[duckdb]" fastapi uvicorn
    uvicorn examples.fastapi_app:app --reload          (from the python/ folder)

    GET /api/readings                          the whole series, 1000 points
    GET /api/readings?from=...&to=...&points=  the visible window at the detail the chart can show
    GET /api/sensors                           daily mean per sensor

In React:

    const chart = useChartData("http://localhost:8000/api/readings", { width: 800 })
    <LineChart index="time" {...chart.props} />
"""

from __future__ import annotations

import duckdb
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

import charts

app = FastAPI(title="charts payload example")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["GET"])

# ten million made-up readings, one per second; in a real app this is your table, Parquet file or query
con = duckdb.connect()
con.execute(
    """
    CREATE TABLE readings AS
    SELECT TIMESTAMP '2026-01-01' + to_seconds(i) AS time,
           sin(i / 400000.0) * 20 + sin(i / 13751.0) * 5 + (hash(i) % 1000) / 250.0 AS value,
           ['north', 'south', 'east', 'west'][1 + (i % 4)::INTEGER] AS sensor
    FROM range(10000000) r(i)
    """
)


def answer(payload: dict) -> Response:
    return Response(charts.to_json(payload), media_type="application/json", headers={"Cache-Control": "public, max-age=60"})


@app.get("/api/readings")
def readings(start: str | None = Query(None, alias="from"), end: str | None = Query(None, alias="to"), points: int = 1000):
    window = [start, end] if start and end else None
    try:
        payload = charts.build_payload(
            con.table("readings"),
            "line",
            index="time",
            series=["value"],
            window=window,
            points=max(50, min(points, 4000)),
            digits=2,
            fields={"value": {"label": "Value", "unit": "kW"}},
            props={"title": "Ten million readings", "source": "Made-up data"},
        )
    except charts.PayloadError as error:
        raise HTTPException(status_code=400, detail=error.to_dict()) from error
    return answer(payload)


@app.get("/api/sensors")
def sensors():
    payload = charts.build_payload(
        con.table("readings"), "line", index="time", series="value", group_by="sensor", time_unit="day", aggregate="mean", digits=2
    )
    return answer(payload)
