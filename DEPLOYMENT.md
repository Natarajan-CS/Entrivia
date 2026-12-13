# Entrivia Production & Deployment Guide

## 1. Environment Variables

### Backend (`backend/.env`)
Copy [backend/.env.example](backend/.env.example) to `backend/.env` and fill in real secrets:
- `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, `DB_NAME`: Supabase PostgreSQL connection settings (`sslmode=require` is enforced in `database.py`).
- `JWT_SECRET_KEY`: Random secret string of at least 32 characters.
- `ACCESS_TOKEN_EXPIRE_MINUTES`: Token TTL in minutes (default `30`).
- `CORS_ORIGINS`: Comma-separated list of allowed web origins (e.g. `https://app.yourdomain.com`).
- `AUTH_RATE_LIMIT_MAX` / `AUTH_RATE_LIMIT_WINDOW_SECONDS`: Sliding-window rate limit for `/auth/*/login` and `/organizations/register` (default `15` requests per `60` seconds per IP/path).
- `LOG_LEVEL`: `INFO` or `WARNING` in production.

### Web (`web/.env`)
Copy [web/.env.example](web/.env.example) to `web/.env` and set `VITE_API_URL` to your deployed FastAPI HTTPS URL.

---

## 2. Database Migrations & Backups
Run Alembic migrations against the target PostgreSQL database before starting the API:
```powershell
cd C:\Entrivia\backend
.\.venv\Scripts\Activate.ps1
alembic upgrade head
```
Enable automated daily backups and Point-in-Time Recovery (PITR) in Supabase before onboarding production organizations.

---

## 3. Ready-to-Deploy Hosting Configs

### Backend + Web Blueprint (Render / Railway / VPS)
- **Render Blueprint:** [render.yaml](render.yaml) defines both `entrivia-api` (Python web service from `backend/`, health check `/health`) and `entrivia-web` (static site from `web/dist/` with SPA rewrite).
- **Procfile (Railway / Heroku / Render):** [backend/Procfile](backend/Procfile) runs `alembic upgrade head` and `uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}`.
- **VPS / Manual Uvicorn:**
  ```powershell
  cd C:\Entrivia\backend
  .\.venv\Scripts\Activate.ps1
  python -m uvicorn main:app --host 0.0.0.0 --port 8000 --workers 2
  ```

### Web Frontend (`web/dist/`) — Vercel / Netlify
- **Vercel:** [web/vercel.json](web/vercel.json) configures SPA fallback routing to `/index.html`.
- **Netlify:** [web/public/_redirects](web/public/_redirects) configures `/* /index.html 200`.
- Build locally with:
  ```powershell
  cd C:\Entrivia\web
  npm install
  npm run build
  ```

### Mobile App (Expo EAS Build)
- **EAS Profiles:** [mobile/eas.json](mobile/eas.json) provides `development`, `preview` (internal Android `.apk`), and `production` (`.aab` app bundle).
- Update `EXPO_PUBLIC_API_URL` in `mobile/eas.json` to your live HTTPS backend URL, then run:
  ```powershell
  cd C:\Entrivia\mobile
  npx eas-cli login
  npx eas-cli build --platform android --profile preview
  ```

---

## 4. Automated & Staging Verification

### Offline Backend Unit & Security Tests
```powershell
cd C:\Entrivia\backend
.\.venv\Scripts\python.exe -m pytest -p no:cacheprovider -v
```

### Live Staging Database Integration Tests
Set `RUN_STAGING_TESTS=1` against a staging database environment:
```powershell
cd C:\Entrivia\backend
$env:RUN_STAGING_TESTS="1"
.\.venv\Scripts\python.exe -m pytest -p no:cacheprovider -v tests/test_staging_integration.py
```

### Web Production Build
```powershell
cd C:\Entrivia\web
npm run build
```
