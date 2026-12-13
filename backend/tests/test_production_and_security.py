import sys
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock
from uuid import UUID

import jwt
import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from auth import JWT_ALGORITHM, JWT_SECRET_KEY, create_access_token, get_current_pass_holder
from database import get_db
from main import app
from production import (
    SlidingWindowRateLimiter,
    auth_rate_limiter,
    get_allowed_origins,
    paginate_sequence,
)
from security import hash_password, verify_password


@pytest.fixture(autouse=True)
def reset_rate_limiter():
    auth_rate_limiter.reset()
    yield
    auth_rate_limiter.reset()


@pytest.fixture()
def client():
    mock_db = MagicMock()
    mock_db.scalar.return_value = None
    mock_db.get.return_value = None

    def override_get_db():
        yield mock_db

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def test_root_and_health_endpoints(client: TestClient):
    home_res = client.get("/")
    assert home_res.status_code == 200
    assert home_res.json()["status"] == "running"

    health_res = client.get("/health")
    assert health_res.status_code == 200
    assert health_res.json() == {"status": "healthy", "service": "entrivia-api"}


def test_security_headers_present(client: TestClient):
    res = client.get("/health")
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"
    assert res.headers.get("referrer-policy") == "strict-origin-when-cross-origin"
    assert "camera=()" in (res.headers.get("permissions-policy") or "")


def test_password_hashing_and_verification():
    raw = "EntriviaStrongPass@2026"
    hashed = hash_password(raw)
    assert hashed != raw
    assert verify_password(raw, hashed) is True
    assert verify_password("WrongPassword", hashed) is False


def test_jwt_token_creation_and_invalid_token_rejection(client: TestClient):
    user_id = UUID("00000000-0000-0000-0000-000000000001")
    token = create_access_token(SimpleNamespace(id=user_id))
    assert isinstance(token, str) and len(token) > 20

    decoded = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
    assert decoded["sub"] == str(user_id)
    assert decoded["type"] == "access"
    assert "password_hash" not in decoded

    res = client.get(
        "/auth/employee/me",
        headers={"Authorization": "Bearer invalid.jwt.token"},
    )
    assert res.status_code == 401
    assert res.headers.get("cache-control") == "no-store"


@pytest.mark.parametrize(
    "path",
    [
        "/auth/super-admin/me",
        "/auth/organization-admin/me",
        "/auth/employee/me",
        "/auth/resident/me",
        "/auth/security-guard/me",
        "/access-passes/me",
        "/visitors/me",
        "/entry-exit/me",
        "/notifications/me",
        "/organization-admin/employees",
        "/organization-admin/flats",
        "/organization-admin/residents",
        "/organization-admin/security-guards",
    ],
)
def test_protected_endpoints_require_authentication(client: TestClient, path: str):
    res = client.get(path)
    assert res.status_code in (401, 403)


def test_auth_rate_limiting_triggers_429(client: TestClient, monkeypatch):
    monkeypatch.setattr(auth_rate_limiter, "max_requests", 3)
    monkeypatch.setattr(auth_rate_limiter, "window_seconds", 60)

    payload = {"email": "nobody@entrivia.com", "password": "WrongPassword123"}
    for _ in range(3):
        res = client.post("/auth/employee/login", json=payload)
        assert res.status_code == 401

    blocked = client.post("/auth/employee/login", json=payload)
    assert blocked.status_code == 429
    assert "Retry-After" in blocked.headers


def test_sliding_window_rate_limiter_unit():
    limiter = SlidingWindowRateLimiter(max_requests=2, window_seconds=60)
    assert limiter.is_allowed("127.0.0.1:/auth/employee/login")[0] is True
    assert limiter.is_allowed("127.0.0.1:/auth/employee/login")[0] is True
    allowed, retry_after = limiter.is_allowed("127.0.0.1:/auth/employee/login")
    assert allowed is False
    assert retry_after >= 1


def test_cors_origins_helper(monkeypatch):
    monkeypatch.delenv("CORS_ORIGINS", raising=False)
    defaults = get_allowed_origins()
    assert "http://localhost:5173" in defaults

    monkeypatch.setenv(
        "CORS_ORIGINS",
        "https://app.entrivia.io/, https://admin.entrivia.io ",
    )
    configured = get_allowed_origins()
    assert configured == ["https://app.entrivia.io", "https://admin.entrivia.io"]


def test_pagination_helper():
    items = [1, 2, 3, 4, 5]
    assert paginate_sequence(items, limit=2, offset=0) == [1, 2]
    assert paginate_sequence(items, limit=2, offset=2) == [3, 4]
    assert paginate_sequence(items, limit=10, offset=4) == [5]


def test_pagination_query_validation(client: TestClient):
    app.dependency_overrides[get_current_pass_holder] = lambda: SimpleNamespace(
        id=UUID("00000000-0000-0000-0000-000000000001"),
        organization_id=UUID("00000000-0000-0000-0000-000000000002"),
        role="employee",
    )
    try:
        res = client.get("/visitors/me?limit=0")
        assert res.status_code == 422
        res_neg = client.get("/visitors/me?offset=-1")
        assert res_neg.status_code == 422
    finally:
        app.dependency_overrides.pop(get_current_pass_holder, None)
