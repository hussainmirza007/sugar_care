import io
import os
import uuid

import openpyxl
import psycopg
from fastapi.testclient import TestClient

os.environ.setdefault("ADMIN_PASSWORD", "test-pass")
from app import main  # noqa: E402

DB = os.environ["DATABASE_URL"]
client = TestClient(main.app)
H = {"X-Admin-Password": "test-pass"}


def setup_function():
    with psycopg.connect(DB, autocommit=True) as c:
        c.execute("TRUNCATE alerts, parties, reports, login_attempts, access_codes RESTART IDENTITY CASCADE")
        c.execute("INSERT INTO access_codes (code, person_name, zone, mill) VALUES ('100001','Test User','Z','M')")


def submit(bilty, fake_cnic, fake_mobile, real_cnic, real_mobile):
    fields = {"report_date": "2025-12-01", "mill_name": "Test Mill", "bilty_no": bilty,
              "vehicle_no": "ABC-123", "bags": 100,
              "fake": {"name": "Dummy Fake", "cnic": fake_cnic, "mobile": fake_mobile},
              "real": {"name": "Dummy Real", "cnic": real_cnic, "mobile": real_mobile, "city": "Test City"}}
    return client.post("/api/reports", json={"submission_id": str(uuid.uuid4()), "name": "Test User",
                                            "code": "100001", "original_text": "dummy", "fields": fields})


def seed():
    assert submit("B1", "1111111111111", "03000000001", "2222222222222", "03000000002").status_code == 200
    # the fake CNIC from B1 now shows up as a real buyer in B2
    assert submit("B2", "5555555555555", "03000000005", "1111111111111", "03000000006").status_code == 200


def test_admin_pages_need_password():
    assert client.get("/api/admin/reports").status_code == 401


def test_search_finds_real_and_fake():
    seed()
    real_only = client.get("/api/admin/search", params={"q": "2222222222222"}, headers=H).json()
    assert real_only["found"] and len(real_only["real"]) == 1 and real_only["fake"] == []
    both = client.get("/api/admin/search", params={"q": "1111111111111"}, headers=H).json()
    assert len(both["real"]) == 1 and len(both["fake"]) == 1
    none = client.get("/api/admin/search", params={"q": "9999999999999"}, headers=H).json()
    assert none["found"] is False


def test_buyer_lists_and_profile_running_total():
    seed()
    rb = client.get("/api/admin/real-buyers", headers=H).json()
    assert len(rb) == 2 and sum(x["total_bags"] for x in rb) == 200
    fb = client.get("/api/admin/fake-buyers", headers=H).json()
    assert len(fb) == 2
    prof = client.get("/api/admin/real-buyers/2222222222222", headers=H).json()
    assert prof[0]["till_date_total"] == 100


def test_alert_listed_for_admin():
    seed()
    alerts = client.get("/api/admin/alerts", headers=H).json()
    assert any(a["matched_on"] == "CNIC" for a in alerts)


def test_generate_codes_and_block():
    r = client.post("/api/admin/codes", json={"count": 3, "zone": "Z2", "mill": "M2", "person_name": "Ali"},
                    headers=H).json()
    assert len(r["created"]) == 3 and all(len(c) == 6 and c.isdigit() for c in r["created"])
    codes = client.get("/api/admin/codes", headers=H).json()
    cid = next(c["id"] for c in codes if c["code"] == "100001")
    assert client.patch(f"/api/admin/codes/{cid}", json={"is_active": False}, headers=H).status_code == 200
    assert client.post("/api/verify", json={"name": "Test User", "code": "100001"}).status_code == 401


def test_export_has_four_sheets():
    seed()
    r = client.get("/api/admin/export", headers=H)
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("application/vnd")
    wb = openpyxl.load_workbook(io.BytesIO(r.content))
    assert wb.sheetnames == ["Reports", "Real buyers", "Fake buyers", "Alerts"]
