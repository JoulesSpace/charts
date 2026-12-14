"""Errors with the codes of the library's error catalogue (the same codes and messages as the TypeScript side;
`schema/catalogue.json` is generated from it)."""

from __future__ import annotations

import difflib
import json
from functools import cache
from importlib import resources
from typing import Any

DOCS_URL = "https://joulesspace.github.io/charts/docs/data/errors"


@cache
def catalogue() -> dict[str, Any]:
    """Every error code with severity, parameters and the user, developer and fix messages in English and German."""
    text = resources.files("charts").joinpath("schema/catalogue.json").read_text(encoding="utf-8")
    return json.loads(text)


def _fill(template: str, params: dict[str, Any]) -> str:
    out = template
    for key, value in params.items():
        out = out.replace("{" + key + "}", "" if value is None else str(value))
    return out


def message(code: str, params: dict[str, Any] | None = None, locale: str = "en", kind: str = "dev") -> str:
    """The message of a code with its parameters filled in: kind "user", "dev" or "fix"."""
    entry = catalogue()[code]
    return _fill(entry[kind][locale], params or {})


def docs_link(code: str) -> str:
    return f"{DOCS_URL}#{code.lower().replace('_', '-')}"


class PayloadError(ValueError):
    """A builder or reader problem with a code of the error catalogue."""

    def __init__(self, code: str, params: dict[str, Any], detail: str | None = None) -> None:
        self.code = code
        self.params = params
        text = message(code, params) if code in catalogue() else detail or code
        super().__init__(f"{code}: {text}")

    def to_dict(self, locale: str = "en") -> dict[str, Any]:
        """The issue as JSON for an API answer: code, messages and the docs link."""
        return {
            "code": self.code,
            "params": self.params,
            "user": message(self.code, self.params, locale, "user"),
            "dev": message(self.code, self.params, locale, "dev"),
            "fix": message(self.code, self.params, locale, "fix"),
            "docs": docs_link(self.code),
        }


def option_error(option: str, problem: str) -> PayloadError:
    return PayloadError("DATA_E_PAYLOAD_OPTION", {"option": option, "problem": problem})


def closest(name: str, allowed: list[str]) -> str | None:
    match = difflib.get_close_matches(name, allowed, n=1, cutoff=0.6)
    return match[0] if match else None
