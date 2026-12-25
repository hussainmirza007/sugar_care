import json
import httpx
from .config import GEMINI_API_KEY, GEMINI_MODEL

PROMPT = """You read a sugar mill "fake buyer" report (English, Urdu or mixed).
Return ONLY a JSON object, no text before or after it, with these keys:
report_date (YYYY-MM-DD or ""), mill_name, bilty_no, vehicle_no,
bags (integer or null), 
fake_name, fake_cnic, fake_mobile,
real_name, real_cnic, real_mobile, real_city.
If a value is not in the report, use "" (or null for bags). Never guess or invent.
Report:
"""


class ExtractionError(Exception):
    pass


def extract_fields(report_text: str) -> dict:
    if not GEMINI_API_KEY or not GEMINI_MODEL:
        raise ExtractionError("AI extraction is not configured")
    url = (f"https://generativelanguage.googleapis.com/v1beta/models/"
           f"{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}")
    body = {
        "contents": [{"parts": [{"text": PROMPT + report_text}]}],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0},
    }
    try:
        r = httpx.post(url, json=body, timeout=60)
        r.raise_for_status()
        text = r.json()["candidates"][0]["content"]["parts"][0]["text"]
        return json.loads(text)
    except Exception as exc:  # network, quota, bad JSON
        raise ExtractionError("Could not read the report, please try again") from exc
