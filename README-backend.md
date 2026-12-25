# Backend (Step 2)

Env vars: DATABASE_URL (Neon), ADMIN_PASSWORD, GEMINI_API_KEY, GEMINI_MODEL.

Run locally:  uvicorn app.main:app --reload
Run tests:    pytest -q tests      (needs DATABASE_URL pointing to a TEST database, never production)

Endpoints: POST /api/verify, POST /api/extract, POST /api/reports,
           POST /api/admin/login, GET /api/admin/overview (header X-Admin-Password)
