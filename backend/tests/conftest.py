import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import seed as seed_module
from app.database import Base, get_db
from app.main import app


@pytest.fixture
def client(monkeypatch):
    # A brand-new in-memory database for every test
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    TestSession = sessionmaker(bind=engine, autoflush=False)
    Base.metadata.create_all(engine)

    # Reuse the real seed script, pointed at the test database
    monkeypatch.setattr(seed_module, "engine", engine)
    monkeypatch.setattr(seed_module, "SessionLocal", TestSession)
    seed_module.seed()

    def override_get_db():
        with TestSession() as db:
            yield db

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
def admin_headers(client):
    r = client.post("/api/auth/login", data={"username": "admin@carconfig.dev", "password": "admin12345"})
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest.fixture
def user_headers(client):
    client.post("/api/auth/register", json={"email": "anna@example.com", "password": "password123"})
    r = client.post("/api/auth/login", data={"username": "anna@example.com", "password": "password123"})
    return {"Authorization": f"Bearer {r.json()['access_token']}"}
