import os
import uuid
import psycopg
from fastapi.testclient import TestClient

os.environ.setdefault("ADMIN_PASSWORD", "test-pass")
from app import main  # noqa: E402

DB = os.environ["DATABASE_URL"]
client = TestClient(main.app)


def setup_function():
    with psycopg.connect(DB, autocommit=True) as c:
        c.execute("TRUNCATE alerts, parties, reports, login_attempts, access_codes RESTART IDENTITY CASCADE")
        c.execute("INSERT INTO access_codes (code, person_name, zone, mill) VALUES ('100001','Test User','Z','M')")


def fields(mill="Test Mill", bilty="B1", fake_cnic="1111-1111-11111", real_cnic="2222 2222 22222",
           mobile="0300-0000001"):
    return {"report_date": "2025-12-01", "mill_name": mill, "bilty_no": bilty, "vehicle_no": "ABC-123",
            "bags": 100,
            "fake": {"name": "Dummy Fake", "cnic": fake_cnic, "mobile": mobile},
            "real": {"name": "Dummy Real", "cnic": real_cnic, "mobile": "03000000002", "city": "Test City"}}


def submit(fields_, name="Test User", code="100001", sid=None):
    return client.post("/api/reports", json={"submission_id": str(sid or uuid.uuid4()), "name": name,
                                            "code": code, "original_text": "dummy", "fields": fields_})


def test_wrong_name_or_code_rejected():
    assert client.post("/api/verify", json={"name": "Nobody", "code": "100001"}).status_code == 401
    assert client.post("/api/verify", json={"name": "Test User", "code": "999999"}).status_code == 401


def test_lock_after_wrong_tries_and_correct_code_is_blocked_too():
    for _ in range(5):
        client.post("/api/verify", json={"name": "Test User", "code": "000000"})
    assert client.post("/api/verify", json={"name": "Test User", "code": "100001"}).status_code == 423


def test_submit_and_double_tap_creates_one_entry():
    sid = uuid.uuid4()
    r1 = submit(fields(), sid=sid)
    r2 = submit(fields(), sid=sid)
    assert r1.json()["report_id"] == r2.json()["report_id"]
    assert r2.json()["duplicate"] is True


def test_same_mill_and_bilty_not_counted_twice():
    assert submit(fields(bilty="B9")).status_code == 200
    assert submit(fields(mill="test mill", bilty="b 9")).status_code == 409


def test_repeat_fake_buyer_raises_alert():
    submit(fields(bilty="B1", fake_cnic="1111111111111"))
    submit(fields(bilty="B2", real_cnic="1111111111111", fake_cnic="5555555555555"))
    with psycopg.connect(DB) as c:
        rows = [r[0].decode() if isinstance(r[0], bytes) else r[0]
                for r in c.execute("SELECT matched_on FROM alerts").fetchall()]
    assert "CNIC" in rows  # fake CNIC came back as a real buyer


def test_admin_needs_password():
    assert client.get("/api/admin/overview").status_code == 401
    assert client.get("/api/admin/overview", headers={"X-Admin-Password": "test-pass"}).status_code == 200
