import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from main import app  # noqa: E402


pytestmark = pytest.mark.skipif(
    os.getenv("RUN_STAGING_TESTS") != "1",
    reason="Set RUN_STAGING_TESTS=1 to run live staging database integration tests.",
)


def test_live_database_health_and_tables():
    with TestClient(app) as client:
        health = client.get("/health")
        assert health.status_code == 200
        assert health.json()["status"] == "healthy"

        db_res = client.get("/db-test")
        assert db_res.status_code == 200
        payload = db_res.json()
        assert payload["status"] == "connected"
        assert payload["database"]
