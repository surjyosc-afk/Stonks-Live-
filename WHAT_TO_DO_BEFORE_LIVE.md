# WHAT TO DO BEFORE LIVE — Pre-Deployment Checklist

Everything that must be done before exposing this API publicly. Work top to bottom.

---

## 1. Git — commit the working state

All changes are currently **uncommitted**. Commit first so deploys are reproducible:

```bash
git add -A
git status          # review — make sure .env is NOT staged
git commit -m "Pre-deployment: tests, API hardening, AV-primary data source"
```

> ⚠️ Verify `.env` is in `.gitignore` before committing. It contains your Alpha Vantage key.

---

## 2. Secrets — set environment variables on the host

Never hardcode keys. Set these in your platform's secret/env settings:

| Variable | Required | Purpose |
|---|---|---|
| `ALPHAVANTAGE_API_KEY` | ✅ Yes | Market data — app fails without it |
| `API_KEY` | ✅ Yes (recommended) | Enables `X-API-Key` auth — **set a long random string** |
| `CORS_ORIGINS` | Recommended | Comma-separated allowed origins, e.g. `https://yourapp.com`. `*` only for demos |

Generate a strong API key:

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

---

## 3. API hardening — verify config

In `config/config.yaml` → `api:` (or env overrides):

- `require_api_key: true` — or simply having `API_KEY` set enables auth
- `cors_origins` — restrict to your real frontend domains
- `rate_limit_per_minute` — keep at 120 or lower for public exposure
- `cache_ttl_seconds` — 300 is fine

Smoke-test auth locally before deploying:

```bash
set API_KEY=test123 && python -m uvicorn src.api.app:app --port 8000
curl http://localhost:8000/health                                  # → 200 (exempt)
curl -X POST http://localhost:8000/sentiment -H "Content-Type: application/json" -d "{\"texts\":[\"hi\"]}"
# → 401 without key; add -H "X-API-Key: test123" → 200
```

---

## 4. Dependencies — use a slim requirements file

`requirements.txt` includes notebook/jupyter/testing deps (~heavy). For the API host, create `requirements-api.txt`:

```
fastapi==0.168.0
uvicorn==0.56.0
numpy==2.5.4
pandas==3.1.2
scikit-learn==1.10.0
scipy==1.18.1
torch==2.14.1
transformers==5.27.1
ta==0.11.0
joblib==1.6.0
requests==2.34.2
python-dotenv==1.2.4
PyYAML==6.0.3
yfinance==1.8.0
safetensors
huggingface-hub
```

> `torch` + `transformers` ≈ 2–3 GB — expect slow first build. Free tiers (Render/Railway) may hit disk/memory limits; a small VPS or Fly.io is safer.

---

## 5. Python version — pin 3.12

You run **Python 3.12.10**. pandas 3.x / numpy 2.x are version-sensitive — set the deploy target to **Python 3.12** explicitly (Dockerfile `FROM python:3.12-slim`, or platform setting).

---

## 6. Start command

```
python -m uvicorn src.api.app:app --host 0.0.0.0 --port $PORT
```

(`$PORT` is injected by Railway/Render/Fly; use `8000` on a VPS + reverse proxy.)

---

## 7. Post-deploy smoke tests

```bash
curl https://your-domain/health                                   # → {"status":"ok"}
curl https://your-domain/predict -X POST ...                       # with X-API-Key
curl "https://your-domain/universe/scan?use_mock=true&max_tickers=2"
```

Then check `/docs` loads and one live `/predict` returns sane prices.

---

## 8. Known limitations to communicate

- **AV free tier = 25 req/day, ~100 daily bars.** Heavy use will hit quota — budget accordingly or upgrade key / enable `data.allow_yahoo_fallback: true`.
- **`/filings` is slow** first call (~30s), cached 5 min after.
- **Cold start**: FinBERT + PyTorch load ~3–5s.
- **Predictions are demo-grade**, not financial advice — say so in any UI.

---

## 9. Optional but recommended

- [ ] Add a `Dockerfile` (python:3.12-slim + requirements-api.txt + uvicorn CMD)
- [ ] Add CI: GitHub Action running `pytest tests -q`
- [ ] Persistent cache for filings/universe (currently in-memory, resets on restart)
- [ ] HTTPS via platform or Caddy/nginx in front of uvicorn
