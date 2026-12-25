import re


def digits(value: str | None) -> str:
    return re.sub(r"\D", "", value or "")


def cnic(value: str | None) -> str | None:
    d = digits(value)
    return d if len(d) == 13 else None


def mobile(value: str | None) -> str | None:
    d = digits(value)
    return d if len(d) == 11 else None


def clean(value):
    if value is None:
        return ""
    return str(value).strip()
