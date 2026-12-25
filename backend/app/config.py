import os

DATABASE_URL = os.environ["DATABASE_URL"]           # Neon connection string
ADMIN_PASSWORD = os.environ["ADMIN_PASSWORD"]       # set in Render, never in code
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "")   # model name, from env
MAX_WRONG_TRIES = 5
LOCK_MINUTES = 15
