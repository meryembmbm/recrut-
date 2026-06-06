import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import io

from main import app
from app.database import Base, get_db
from app.models.user import User
from app.auth.jwt_handler import hash_password, create_access_token

# ── Base de données de test en mémoire ────────────────────────────────────────
SQLALCHEMY_TEST_URL = "sqlite:///./test.db"
engine_test = create_engine(SQLALCHEMY_TEST_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine_test)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine_test)
    # Créer un utilisateur de test
    db = TestingSessionLocal()
    user = User(
        email="test@recrutement.com",
        hashed_password=hash_password("testpass123"),
        full_name="Test Recruteur",
        role="recruiter",
    )
    db.add(user)
    db.commit()
    db.close()
    yield
    Base.metadata.drop_all(bind=engine_test)


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def auth_headers():
    token = create_access_token({"sub": "1", "role": "recruiter"})
    return {"Authorization": f"Bearer {token}"}


# ── Tests ─────────────────────────────────────────────────────────────────────

def test_health_check(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_login(client):
    response = client.post("/api/auth/login", data={
        "username": "test@recrutement.com",
        "password": "testpass123",
    })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"


def test_login_wrong_password(client):
    response = client.post("/api/auth/login", data={
        "username": "test@recrutement.com",
        "password": "wrongpass",
    })
    assert response.status_code == 401


def test_list_candidates_unauthorized(client):
    response = client.get("/api/candidates/")
    assert response.status_code == 401


def test_list_candidates_authorized(client, auth_headers):
    response = client.get("/api/candidates/", headers=auth_headers)
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_upload_cv_invalid_type(client, auth_headers):
    fake_file = io.BytesIO(b"not a pdf")
    response = client.post(
        "/api/candidates/upload-cv",
        files={"file": ("cv.txt", fake_file, "text/plain")},
        headers=auth_headers,
    )
    assert response.status_code == 400


def test_get_nonexistent_candidate(client, auth_headers):
    response = client.get("/api/candidates/9999", headers=auth_headers)
    assert response.status_code == 404


def test_dashboard_stats(client, auth_headers):
    response = client.get("/api/reports/dashboard", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "total_candidates" in data
    assert "score_distribution" in data
