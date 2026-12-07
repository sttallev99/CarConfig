"""Application settings, read from environment variables with safe defaults for local development."""

import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./carconfig.db")

# In production set a long random value, e.g. the output of: python -c "import secrets; print(secrets.token_hex(32))"
SECRET_KEY = os.getenv("SECRET_KEY", "dev-only-secret-change-me-in-production-0123456789")
ALGORITHM = "HS256"
ACCESS_TOKEN_MINUTES = int(os.getenv("ACCESS_TOKEN_MINUTES", "60"))

# The React dev server runs on port 5173
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
