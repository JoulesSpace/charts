"""Points in time for the payload, the same rules as the TypeScript builder (lib/core/payload/time.ts).

Read them (datetime, date, epoch milliseconds, ISO 8601 text), find their step (year to second), round them down
to a calendar unit and write them as ISO text at that step. Everything in UTC.

Written forms: year "2026", quarter "2026-Q1", month "2026-03", week "2026-W09" (ISO week), day "2026-03-01",
hour and minute "2026-03-01T14:00", second "2026-03-01T14:00:05" (".250" added when any value has milliseconds).
"""

from __future__ import annotations

import math
import re
from collections.abc import Iterable
from datetime import UTC, date, datetime, timedelta

EPOCH = datetime(1970, 1, 1, tzinfo=UTC)
_MS = timedelta(milliseconds=1)

_ISO = re.compile(r"^(\d{4})-(\d{2})(?:-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?)?)?(Z|[+-]\d{2}:?\d{2})?$")


def utc_ms(year: int, month0: int, day: int = 1, hour: int = 0, minute: int = 0, second: int = 0, ms: int = 0) -> int:
    """Like JavaScript's Date.UTC: days, hours and so on past their range roll over."""
    year += month0 // 12
    month0 %= 12
    start = datetime(year, month0 + 1, 1, tzinfo=UTC)
    t = start + timedelta(days=day - 1, hours=hour, minutes=minute, seconds=second, milliseconds=ms)
    return (t - EPOCH) // _MS


def parse_iso_time(text: str) -> int | None:
    """An ISO 8601 date or date-time as epoch milliseconds (no zone means UTC); None when it is no such text."""
    m = _ISO.match(text.strip())
    if not m:
        return None
    y, mo, d, h, mi, s, frac, zone = m.groups()
    month = int(mo)
    day = 1 if d is None else int(d)
    if month < 1 or month > 12 or day < 1 or day > 31:
        return None
    ms = 0 if frac is None else int(frac[:3].ljust(3, "0"))
    t = utc_ms(int(y), month - 1, day, int(h or 0), int(mi or 0), int(s or 0), ms)
    if zone and zone != "Z":
        sign = -1 if zone[0] == "-" else 1
        digits = zone[1:].replace(":", "")
        t -= sign * (int(digits[:2]) * 60 + int(digits[2:4])) * 60_000
    return t


def is_time_like(value: object) -> bool:
    """A datetime, a date or ISO text (not a plain number)."""
    if isinstance(value, (datetime, date)):
        return True
    return isinstance(value, str) and _ISO.match(value.strip()) is not None


def time_value(value: object) -> int | None:
    """A value as epoch milliseconds when it is a point in time; numbers count as epoch milliseconds."""
    if isinstance(value, bool):
        return None
    if isinstance(value, datetime):
        dt = value if value.tzinfo is not None else value.replace(tzinfo=UTC)
        return (dt - EPOCH) // _MS
    if isinstance(value, date):
        return utc_ms(value.year, value.month - 1, value.day)
    if isinstance(value, (int, float)):
        return math.floor(value) if math.isfinite(value) else None
    if isinstance(value, str):
        return parse_iso_time(value)
    return None


def _parts(t: int) -> datetime:
    return EPOCH + timedelta(milliseconds=int(t))


def format_time(t: float, granularity: str, with_ms: bool = False) -> str:
    """Epoch milliseconds as ISO text at a step; `with_ms` adds milliseconds to seconds."""
    d = _parts(int(t))
    y = f"{d.year:04d}"
    day = f"{y}-{d.month:02d}-{d.day:02d}"
    if granularity == "year":
        return y
    if granularity == "quarter":
        return f"{y}-Q{(d.month - 1) // 3 + 1}"
    if granularity == "month":
        return f"{y}-{d.month:02d}"
    if granularity == "week":
        iso = d.isocalendar()
        return f"{iso[0]:04d}-W{iso[1]:02d}"
    if granularity == "day":
        return day
    if granularity in ("hour", "minute"):
        return f"{day}T{d.hour:02d}:{d.minute:02d}"
    ms = f".{d.microsecond // 1000:03d}" if with_ms else ""
    return f"{day}T{d.hour:02d}:{d.minute:02d}:{d.second:02d}{ms}"


def floor_time(t: float, unit: str) -> int:
    """Rounds a point in time down to the start of its calendar unit (weeks start on Monday)."""
    d = _parts(int(t))
    mo = d.month - 1
    if unit == "year":
        return utc_ms(d.year, 0, 1)
    if unit == "quarter":
        return utc_ms(d.year, mo - mo % 3, 1)
    if unit == "month":
        return utc_ms(d.year, mo, 1)
    if unit == "week":
        return utc_ms(d.year, mo, d.day - d.weekday())
    if unit == "day":
        return utc_ms(d.year, mo, d.day)
    if unit == "hour":
        return utc_ms(d.year, mo, d.day, d.hour)
    if unit == "minute":
        return utc_ms(d.year, mo, d.day, d.hour, d.minute)
    return utc_ms(d.year, mo, d.day, d.hour, d.minute, d.second)


def granularity_of(flags: dict[str, bool]) -> str:
    """The step from alignment flags: year, month, day, hour, minute (each implies the finer ones)."""
    for name in ("year", "month", "day", "hour", "minute"):
        if flags.get(name):
            return name
    return "second"


def time_granularity(values: Iterable[float]) -> tuple[str, bool]:
    """The coarsest unit every value starts on, and whether any value has milliseconds.

    Quarters and weeks are never guessed; ask for them with `time_unit`.
    """
    year = month = day = hour = minute = True
    with_ms = False
    found = False
    for t in values:
        if t != t or t is None:
            continue
        found = True
        d = _parts(int(t))
        msec = d.microsecond // 1000
        if msec:
            with_ms = True
        if minute and (d.second or msec):
            minute = False
        if hour and (not minute or d.minute):
            hour = False
        if day and (not hour or d.hour):
            day = False
        if month and (not day or d.day != 1):
            month = False
        if year and (not month or d.month != 1):
            year = False
    if not found:
        return "day", False
    return granularity_of({"year": year, "month": month, "day": day, "hour": hour, "minute": minute}), with_ms
