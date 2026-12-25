import io
import secrets
from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from openpyxl import Workbook
from pydantic import BaseModel, Field

from . import normalize as n
from .db import connect
from .security import check_admin

router = APIRouter(prefix="/api/admin", dependencies=[Depends(check_admin)])


def ser(rows):
    return [{k: (float(v) if isinstance(v, Decimal) else v) for k, v in r.items()} for r in rows]


def dclause(col, frm, to):
    sql = (f"(%(f)s::date IS NULL OR {col} >= %(f)s::date) AND "
           f"(%(t)s::date IS NULL OR {col} <= %(t)s::date)")
    return sql, {"f": frm, "t": to}


def q_real_buyers(frm, to):
    clause, p = dclause("report_date", frm, to)
    with connect() as c:
        return ser(c.execute(f"""
            SELECT person_key, max(name) AS name, max(cnic) AS cnic, max(mobile) AS mobile,
                   max(city) AS city, count(*) AS purchases,
                   coalesce(sum(bags), 0) AS total_bags, max(report_date) AS last_date
            FROM purchases WHERE {clause}
            GROUP BY person_key ORDER BY total_bags DESC""", p).fetchall())


def q_real_profile(key, frm, to):
    clause, p = dclause("report_date", frm, to)
    p["k"] = key
    with connect() as c:
        return ser(c.execute(f"""
            SELECT * FROM purchases WHERE person_key = %(k)s AND {clause}
            ORDER BY report_date NULLS LAST, id""", p).fetchall())


def q_fake_buyers(frm, to):
    clause, p = dclause("report_date", frm, to)
    with connect() as c:
        return ser(c.execute(f"""
            SELECT person_key, max(name) AS name, max(cnic) AS cnic, max(mobile) AS mobile,
                   count(*) AS attempts, coalesce(sum(bags), 0) AS bags_tried,
                   count(DISTINCT mill_name) AS mills, max(report_date) AS last_date
            FROM entries WHERE role = 'fake' AND {clause}
            GROUP BY person_key ORDER BY attempts DESC""", p).fetchall())


def q_fake_profile(key, frm, to):
    clause, p = dclause("report_date", frm, to)
    p["k"] = key
    with connect() as c:
        return ser(c.execute(f"""
            SELECT * FROM entries WHERE role = 'fake' AND person_key = %(k)s AND {clause}
            ORDER BY report_date NULLS LAST, id""", p).fetchall())


def q_reports(frm, to):
    clause, p = dclause("r.report_date", frm, to)
    with connect() as c:
        return ser(c.execute(f"""
            SELECT r.id, r.report_date, r.mill_name, r.bilty_no, r.vehicle_no, r.bags,
                   r.original_text, r.created_at, c.person_name AS added_by,
                   c.zone, c.mill AS code_mill
            FROM reports r JOIN access_codes c ON c.id = r.code_id
            WHERE {clause} ORDER BY r.created_at DESC LIMIT 1000""", p).fetchall())


def q_alerts():
    with connect() as c:
        return ser(c.execute("""
            SELECT a.id, a.matched_on, a.seen, a.created_at, p.role, p.name, p.cnic, p.mobile,
                   r.report_date, r.mill_name, r.bilty_no, r.bags
            FROM alerts a JOIN parties p ON p.id = a.party_id JOIN reports r ON r.id = p.report_id
            ORDER BY a.created_at DESC""").fetchall())


@router.get("/search")
def search(q: str = Query(..., min_length=1)):
    term = q.strip()
    d = n.digits(term) or "-"
    where = "(cnic = %(d)s OR mobile = %(d)s OR name ILIKE %(p)s)"
    params = {"d": d, "p": f"%{term}%"}
    with connect() as c:
        real = ser(c.execute(f"SELECT * FROM purchases WHERE {where} ORDER BY report_date NULLS LAST, id", params).fetchall())
        fake = ser(c.execute(f"SELECT * FROM entries WHERE role = 'fake' AND {where} ORDER BY report_date NULLS LAST, id", params).fetchall())
    return {"real": real, "fake": fake, "found": bool(real or fake)}


@router.get("/real-buyers")
def real_buyers(frm: Optional[date] = Query(None, alias="from"), to: Optional[date] = None):
    return q_real_buyers(frm, to)


@router.get("/real-buyers/{key}")
def real_buyer_profile(key: str, frm: Optional[date] = Query(None, alias="from"), to: Optional[date] = None):
    return q_real_profile(key, frm, to)


@router.get("/fake-buyers")
def fake_buyers(frm: Optional[date] = Query(None, alias="from"), to: Optional[date] = None):
    return q_fake_buyers(frm, to)


@router.get("/fake-buyers/{key}")
def fake_buyer_profile(key: str, frm: Optional[date] = Query(None, alias="from"), to: Optional[date] = None):
    return q_fake_profile(key, frm, to)


@router.get("/reports")
def reports(frm: Optional[date] = Query(None, alias="from"), to: Optional[date] = None):
    return q_reports(frm, to)


@router.get("/alerts")
def alerts():
    return q_alerts()


@router.post("/alerts/{alert_id}/seen")
def mark_seen(alert_id: int):
    with connect() as c:
        c.execute("UPDATE alerts SET seen = true WHERE id = %s", (alert_id,))
        c.commit()
    return {"ok": True}


@router.get("/codes")
def codes():
    with connect() as c:
        return ser(c.execute("""
            SELECT c.id, c.code, c.person_name, c.zone, c.mill, c.is_active,
                   (SELECT count(*) FROM reports r WHERE r.code_id = c.id) AS reports
            FROM access_codes c ORDER BY c.id DESC""").fetchall())


class NewCodes(BaseModel):
    count: int = Field(1, ge=1, le=500)
    zone: str = Field(..., min_length=1)
    mill: str = Field(..., min_length=1)
    person_name: str = ""


@router.post("/codes")
def create_codes(body: NewCodes):
    made = []
    tries = 0
    with connect() as c:
        while len(made) < body.count and tries < 20000:
            tries += 1
            code = str(secrets.randbelow(900000) + 100000)
            row = c.execute(
                """INSERT INTO access_codes (code, person_name, zone, mill)
                   VALUES (%s, %s, %s, %s) ON CONFLICT (code) DO NOTHING RETURNING code""",
                (code, body.person_name.strip(), body.zone.strip(), body.mill.strip()),
            ).fetchone()
            if row:
                made.append(row["code"])
        c.commit()
    return {"created": made}


class CodeChange(BaseModel):
    person_name: Optional[str] = None
    zone: Optional[str] = None
    mill: Optional[str] = None
    is_active: Optional[bool] = None


@router.patch("/codes/{code_id}")
def change_code(code_id: int, body: CodeChange):
    changes = {k: v for k, v in body.model_dump().items() if v is not None}
    if not changes:
        raise HTTPException(400, "Nothing to change")
    # column names come from the fixed model fields above, never from user input
    cols = ", ".join(f"{k} = %s" for k in changes)
    with connect() as c:
        row = c.execute(f"UPDATE access_codes SET {cols} WHERE id = %s RETURNING id",
                        (*changes.values(), code_id)).fetchone()
        c.commit()
    if not row:
        raise HTTPException(404, "Code not found")
    return {"ok": True}


def safe(v):
    if isinstance(v, datetime) and v.tzinfo is not None:
        v = v.replace(tzinfo=None)
    if isinstance(v, str) and v[:1] in ("=", "+", "-", "@"):
        return "'" + v  # stop spreadsheet formula injection
    return v


def add_sheet(wb, title, cols, rows):
    ws = wb.create_sheet(title)
    ws.append(cols)
    for r in rows:
        ws.append([safe(r.get(c)) for c in cols])


REPORT_COLS = ["id", "report_date", "mill_name", "bilty_no", "vehicle_no", "bags",
               "added_by", "zone", "code_mill", "created_at", "original_text"]
REAL_COLS = ["person_key", "name", "cnic", "mobile", "city", "purchases", "total_bags", "last_date"]
FAKE_COLS = ["person_key", "name", "cnic", "mobile", "attempts", "bags_tried", "mills", "last_date"]
ALERT_COLS = ["id", "matched_on", "seen", "role", "name", "cnic", "mobile",
              "report_date", "mill_name", "bilty_no", "bags", "created_at"]


@router.get("/export")
def export(frm: Optional[date] = Query(None, alias="from"), to: Optional[date] = None):
    wb = Workbook()
    wb.remove(wb.active)
    add_sheet(wb, "Reports", REPORT_COLS, q_reports(frm, to))
    add_sheet(wb, "Real buyers", REAL_COLS, q_real_buyers(frm, to))
    add_sheet(wb, "Fake buyers", FAKE_COLS, q_fake_buyers(frm, to))
    add_sheet(wb, "Alerts", ALERT_COLS, q_alerts())
    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=sugar-records.xlsx"},
    )
