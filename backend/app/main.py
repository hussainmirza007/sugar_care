from datetime import datetime, timezone
from typing import Optional
import uuid

from fastapi import Depends, FastAPI, HTTPException
from pydantic import BaseModel
from psycopg import errors

from . import normalize as n
from .db import connect
from .extract import ExtractionError, extract_fields
from .security import check_admin, clear_failures, is_locked, record_failure

import os
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Sugar Record System")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in os.environ.get("FRONTEND_ORIGINS", "http://localhost:5173").split(",")],
    allow_methods=["GET", "POST", "PATCH"],
    allow_headers=["Content-Type", "X-Admin-Password"],
)


class Login(BaseModel):
    name: str
    code: str


class Submit(BaseModel):
    submission_id: uuid.UUID
    name: str
    code: str
    original_text: str
    fields: dict


def verify_code(conn, name: str, code: str):
    """Returns the access_codes row or raises. Name + active code must both match."""
    key = (name or "").strip().lower()  # lock by typed name, so wrong codes count too
    locked = is_locked(conn, key)
    if locked:
        raise HTTPException(423, "Too many wrong attempts. Try again later.")
    row = conn.execute(
        """SELECT * FROM access_codes WHERE code=%s AND is_active
           AND lower(person_name)=lower(%s)""",
        ((code or "").strip(), (name or "").strip()),
    ).fetchone()
    if not row:
        record_failure(conn, key)
        conn.commit()
        raise HTTPException(401, "Name or code is wrong")
    clear_failures(conn, key)
    return row


@app.post("/api/verify")
def verify(body: Login):
    with connect() as conn:
        verify_code(conn, body.name, body.code)
        conn.commit()
    return {"ok": True}


@app.post("/api/extract")
def extract(body: dict):
    """Body: name, code, text. Reads the report; nothing is saved yet."""
    with connect() as conn:
        verify_code(conn, body.get("name"), body.get("code"))
        conn.commit()
    try:
        raw = extract_fields(body.get("text", ""))
    except ExtractionError as exc:
        raise HTTPException(502, str(exc))
    return {"fields": {
        "report_date": n.clean(raw.get("report_date")),
        "mill_name": n.clean(raw.get("mill_name")),
        "bilty_no": n.clean(raw.get("bilty_no")),
        "vehicle_no": n.clean(raw.get("vehicle_no")),
        "bags": raw.get("bags"),
        "fake": {"name": n.clean(raw.get("fake_name")),
                 "cnic": n.clean(raw.get("fake_cnic")),
                 "mobile": n.clean(raw.get("fake_mobile"))},
        "real": {"name": n.clean(raw.get("real_name")),
                 "cnic": n.clean(raw.get("real_cnic")),
                 "mobile": n.clean(raw.get("real_mobile")),
                 "city": n.clean(raw.get("real_city"))},
    }}


@app.post("/api/reports")
def submit(body: Submit):
    f = body.fields
    with connect() as conn:
        code_row = verify_code(conn, body.name, body.code)
        # double tap or retry: same submission_id returns the existing report
        existing = conn.execute("SELECT id FROM reports WHERE submission_id=%s",
                                (body.submission_id,)).fetchone()
        if existing:
            conn.commit()
            return {"ok": True, "report_id": existing["id"], "duplicate": True}
        try:
            report_date = datetime.strptime(f.get("report_date") or "", "%Y-%m-%d").date()
        except ValueError:
            report_date = None
        bags = f.get("bags")
        bags = int(bags) if str(bags or "").isdigit() else None
        try:
            with conn.transaction():
                rep = conn.execute(
                    """INSERT INTO reports (submission_id, code_id, report_date, mill_name,
                       bilty_no, vehicle_no, bags, original_text)
                       VALUES (%s,%s,%s,%s,%s,%s,%s,%s) RETURNING id""",
                    (body.submission_id, code_row["id"], report_date,
                     n.clean(f.get("mill_name")), n.clean(f.get("bilty_no")),
                     n.clean(f.get("vehicle_no")), bags, body.original_text),
                ).fetchone()
                for role in ("fake", "real"):
                    p = f.get(role) or {}
                    cnic = n.cnic(p.get("cnic"))
                    mobile = n.mobile(p.get("mobile"))
                    if not (p.get("name") or cnic or mobile):
                        continue
                    conn.execute(
                        """INSERT INTO parties (report_id, role, name, cnic, mobile, city)
                           VALUES (%s,%s,%s,%s,%s,%s)""",
                        (rep["id"], role, n.clean(p.get("name")), cnic, mobile,
                         n.clean(p.get("city"))),
                    )
        except errors.UniqueViolation:
            conn.commit()
            raise HTTPException(409, "This mill and bilty number is already recorded")
        conn.commit()
    return {"ok": True, "report_id": rep["id"], "duplicate": False}


@app.post("/api/admin/login", dependencies=[Depends(check_admin)])
def admin_login():
    return {"ok": True}


@app.get("/api/admin/overview", dependencies=[Depends(check_admin)])
def overview():
    with connect() as conn:
        row = conn.execute("""
          SELECT (SELECT count(*) FROM reports) AS total_reports,
                 (SELECT coalesce(sum(bags),0) FROM reports r
                    WHERE EXISTS (SELECT 1 FROM parties p WHERE p.report_id=r.id AND p.role='real')) AS bags_sold,
                 (SELECT count(DISTINCT coalesce(cnic, mobile)) FROM parties WHERE role='real') AS real_buyers,
                 (SELECT count(*) FROM parties WHERE role='fake') AS fake_attempts,
                 (SELECT count(*) FROM alerts WHERE NOT seen) AS repeat_alerts
        """).fetchone()
    return row


from . import admin  # noqa: E402

app.include_router(admin.router)
