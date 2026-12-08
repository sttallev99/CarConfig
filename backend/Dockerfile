FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
# psycopg is the PostgreSQL driver; locally we use SQLite and don't need it
RUN pip install --no-cache-dir -r requirements.txt "psycopg[binary]>=3.2"
COPY app ./app
EXPOSE 8000
# Seed (does nothing if data exists), then start the API
CMD ["sh", "-c", "python -m app.seed && uvicorn app.main:app --host 0.0.0.0 --port 8000"]
