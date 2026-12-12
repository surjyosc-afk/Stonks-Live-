# Security Policy & Audit Notes — STONKS™

## Scope & Architecture

STONKS™ consists of a FastAPI backend (`src/api/app.py`) and a React + TypeScript frontend (`frontend/`).

---

## 1. Security Controls Implemented

### Frontend (`frontend/`)
- **No Dangerous HTML Sinks:** Zero uses of `dangerouslySetInnerHTML`, `eval()`, `innerHTML`, or `document.write` across `frontend/src/`.
- **URL Validation (`sanitizeApiBaseUrl`):** API base URLs configured via `VITE_API_BASE_URL` are validated via `new URL()` and restricted strictly to `http:` and `https:` protocols (`frontend/src/api/client.ts`).
- **No Exposed Connection Controls or Client Secrets:** The public UI does not expose backend URL or API key inputs to end users, and no API keys (`ALPHAVANTAGE_API_KEY`, `API_KEY`) are bundled in client code. If `API_KEY` is enabled on the backend in production, inject it server-side via a reverse proxy / BFF.

### Backend (`src/api/app.py` & `config/config.yaml`)
- **API Key Authentication:** Setting `API_KEY` in `.env` (or `api.require_api_key: true`) enforces `X-API-Key` header verification on all endpoints except `/health`, `/docs`, `/redoc`, and `/openapi.json`.
- **Rate Limiting:** Sliding-window per-IP rate limiter (`api.rate_limit_per_minute`, default `120`) returns HTTP `429` on excess traffic.
- **CORS Allow-List:** Restricted by default to `http://localhost:3000` and `http://127.0.0.1:3000` (`config/config.yaml` → `api.cors_origins`, overridable via `CORS_ORIGINS`).
- **Secrets Exclusion:** `.env` and `.venv/` are excluded from Git tracking via `.gitignore`.

---

## 2. Pre-Deployment Checklist

Before exposing STONKS™ on a public server:
1. Set a strong random `API_KEY` (`python -c "import secrets; print(secrets.token_urlsafe(32))"`) and restrict `CORS_ORIGINS` to your production frontend origin.
2. Serve both frontend and backend behind HTTPS (e.g., Caddy, Nginx, or managed TLS).
3. Never commit `.env` or expose `ALPHAVANTAGE_API_KEY` to client-side code.
4. Keep dependencies patched (`pip list --outdated`, `npm --prefix frontend audit`).

---

## 3. Reporting Security Issues

Please report vulnerabilities directly to the project maintainers (**Ojyrus & HASHR**) rather than opening a public issue with exploit details.

---

## 4. Dependency Audit Summary

- **Frontend Production Bundle (`npm --prefix frontend audit --omit=dev`):** `0 vulnerabilities`.
- **Frontend Dev Tooling (`npm --prefix frontend audit`):** 3 advisories in `vitest` (`@vitest/mocker` / `tinypool`, dev-test-runner only, not included in `frontend/dist/`). Upgrading requires a major bump to `vitest@5.x`.
