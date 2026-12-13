import logging
import os
import threading
import time
from collections import defaultdict, deque

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse


DEFAULT_CORS_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

AUTH_RATE_LIMITED_PATHS = {
    "/auth/super-admin/login",
    "/auth/organization-admin/login",
    "/auth/employee/login",
    "/auth/resident/login",
    "/auth/security-guard/login",
    "/organizations/register",
}


def configure_logging() -> None:
    """Configure structured application logging."""
    level_name = os.getenv("LOG_LEVEL", "INFO").strip().upper()
    level = getattr(logging, level_name, logging.INFO)

    root_logger = logging.getLogger()
    if not root_logger.handlers:
        logging.basicConfig(
            level=level,
            format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
        )
    else:
        root_logger.setLevel(level)


def get_allowed_origins() -> list[str]:
    """Return allowed CORS origins from CORS_ORIGINS env var or safe local defaults."""
    raw = os.getenv("CORS_ORIGINS", "").strip()
    if not raw:
        return list(DEFAULT_CORS_ORIGINS)
    origins = [item.strip().rstrip("/") for item in raw.split(",") if item.strip()]
    return origins or list(DEFAULT_CORS_ORIGINS)


def paginate_sequence(items: list, limit: int = 100, offset: int = 0) -> list:
    """Slice a list deterministically for backward-compatible pagination."""
    return items[offset : offset + limit]


class SlidingWindowRateLimiter:
    """Thread-safe in-memory sliding-window rate limiter for auth endpoints."""

    def __init__(self, max_requests: int = 15, window_seconds: int = 60) -> None:
        self.max_requests = max(1, max_requests)
        self.window_seconds = max(1, window_seconds)
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def is_allowed(self, key: str) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - self.window_seconds

        with self._lock:
            bucket = self._hits[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= self.max_requests:
                retry_after = max(1, int(self.window_seconds - (now - bucket[0])) + 1)
                return False, retry_after

            bucket.append(now)
            return True, 0

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


auth_rate_limiter = SlidingWindowRateLimiter(
    max_requests=int(os.getenv("AUTH_RATE_LIMIT_MAX", "15")),
    window_seconds=int(os.getenv("AUTH_RATE_LIMIT_WINDOW_SECONDS", "60")),
)

request_logger = logging.getLogger("entrivia.http")


def _extract_client_ip(request: Request) -> str:
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        return forwarded_for.split(",")[0].strip()
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def add_production_middleware(app: FastAPI) -> None:
    """Attach auth rate limiting, security headers, and request logging middleware."""

    @app.middleware("http")
    async def production_guard_middleware(request: Request, call_next):
        start = time.perf_counter()
        path = request.url.path

        if request.method == "POST" and path in AUTH_RATE_LIMITED_PATHS:
            client_ip = _extract_client_ip(request)
            allowed, retry_after = auth_rate_limiter.is_allowed(f"{client_ip}:{path}")
            if not allowed:
                request_logger.warning(
                    "Rate limit exceeded for %s %s from %s",
                    request.method,
                    path,
                    client_ip,
                )
                return JSONResponse(
                    status_code=429,
                    content={
                        "detail": "Too many authentication attempts. Please try again later."
                    },
                    headers={
                        "Retry-After": str(retry_after),
                        "X-Content-Type-Options": "nosniff",
                        "X-Frame-Options": "DENY",
                    },
                )

        response = await call_next(request)
        duration_ms = round((time.perf_counter() - start) * 1000, 2)

        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault(
            "Referrer-Policy", "strict-origin-when-cross-origin"
        )
        response.headers.setdefault(
            "Permissions-Policy", "camera=(), microphone=(), geolocation=()"
        )
        if path.startswith("/auth/"):
            response.headers.setdefault("Cache-Control", "no-store")

        request_logger.info(
            "%s %s -> %s (%.2f ms)",
            request.method,
            path,
            response.status_code,
            duration_ms,
        )
        return response
