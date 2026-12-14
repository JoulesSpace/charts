from charts.time import floor_time, format_time, parse_iso_time, time_granularity, utc_ms


def test_parse_iso_in_utc_with_zones():
    assert parse_iso_time("2026-03-01") == utc_ms(2026, 2, 1)
    assert parse_iso_time("2026-03-01T10:00:00+02:00") == utc_ms(2026, 2, 1, 8)
    assert parse_iso_time("2026-03-01 10:00:00.1234Z") == utc_ms(2026, 2, 1, 10, 0, 0, 123)
    assert parse_iso_time("2026-13-01") is None


def test_formats_and_iso_weeks():
    t = utc_ms(2026, 2, 1, 14, 5, 9, 250)
    assert format_time(t, "quarter") == "2026-Q1"
    assert format_time(t, "minute") == "2026-03-01T14:05"
    assert format_time(t, "second", True) == "2026-03-01T14:05:09.250"
    assert format_time(utc_ms(2027, 0, 1), "week") == "2026-W53"
    assert floor_time(utc_ms(2026, 2, 1), "week") == utc_ms(2026, 1, 23)


def test_granularity():
    assert time_granularity([utc_ms(2024, 0, 1), utc_ms(2025, 0, 1)]) == ("year", False)
    assert time_granularity([utc_ms(2024, 0, 1, 1, 1)]) == ("minute", False)
    assert time_granularity([utc_ms(2024, 0, 1, 1, 1, 1, 5)]) == ("second", True)
