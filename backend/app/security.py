import hmac
from datetime import datetime, timedelta, timezone
from fastapi import Header, HTTPException
from .config import ADMIN_PASSWORD, MAX_WRONG_TRIES, LOCK_MINUTES


def check_admin(x_admin_password: str = Header(default="")):
    if not hmac.compare_digest(x_admin_password, ADMIN_PASSWORD):
        raise HTTPException(401, "Wrong admin password")


def is_locked(conn, key: str):
    row = conn.execute("SELECT locked_until FROM login_attempts WHERE key=%s", (key,)).fetchone()
    if row and row["locked_until"] and row["locked_until"] > datetime.now(timezone.utc):
        return row["locked_until"]
    return None


def record_failure(conn, key: str):
    conn.execute(
        """INSERT INTO login_attempts (key, failed) VALUES (%s, 1)
           ON CONFLICT (key) DO UPDATE SET
             failed = CASE WHEN login_attempts.locked_until IS NOT NULL
                           AND login_attempts.locked_until <= now() THEN 1
                           ELSE login_attempts.failed + 1 END,
             locked_until = CASE WHEN login_attempts.failed + 1 >= %s
                                 THEN now() + make_interval(mins => %s)
                                 ELSE login_attempts.locked_until END""",
        (key, MAX_WRONG_TRIES, LOCK_MINUTES),
    )


def clear_failures(conn, key: str):
    conn.execute("DELETE FROM login_attempts WHERE key=%s", (key,))
