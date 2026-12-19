# MedNexus

Medical platform for **patients** (find a doctor, book a 20-minute slot, request urgent help), **doctors** (daily schedule, medical history, follow-ups, AI assistant) and **medical staff** (real-time urgent-request queue, hospital services, response dispatch).

> All doctors, hospitals and availability are **illustrative**. MedNexus is not an emergency service — in an emergency, call your local emergency number (190 in Tunisia).

## Architecture

```
 Browser ──► web (nginx :8081) ──► /        Angular SPA
                               ├─► /api/*   api (Laravel 13, Sanctum)  ──► db (PostgreSQL 17 + PostGIS)
                               │                 │   │                 ──► redis (cache + queues)
                               │                 │   └─► ai (FastAPI :8001) ──► qdrant (vectors) + Claude API
                               └─► /app/*   reverb (Laravel Reverb WebSockets :8080)
                                             queue (queue:work) · scheduler (schedule:work)
```

| Folder | Stack | Role |
|---|---|---|
| `mednexus/` | Angular 22, TypeScript (strict), Tailwind 4, Leaflet, laravel-echo | UI, reactive forms, role guards, i18n (EN/FR/AR + RTL), real-time |
| `mednexus-backend/` | PHP 8.4, Laravel 13, Sanctum, Eloquent, Reverb, Redis queues | REST API, auth & roles, booking, urgent requests, broadcasting |
| `ai-service/` | Python 3.12, FastAPI, LangGraph, LangChain splitters, Qdrant, fastembed, Anthropic SDK | RAG medical assistant grounded in guideline summaries |
| `docker-compose.yml` | Docker Compose | Runs the 10 services together |

### Key behaviours
- **Distance search (PostGIS)**: `hospitals.location geography(Point,4326)` kept in sync by a trigger, GiST index, `ST_DWithin`/`ST_Distance` (falls back to Haversine on SQLite).
- **No double booking**: row lock (`SELECT … FOR UPDATE`) + status check in a transaction, *and* a partial unique index `appointments(slot_id) WHERE status <> 'Cancelled'`. A lost race returns **409**.
- **Caching**: doctor lists, slot lists, calendars and day counts are cached in Redis under a version key that is bumped on every booking/cancellation.
- **Queues**: appointment confirmation e-mails, hourly reminders (`appointments:send-reminders`), urgent-photo processing (re-encode → strips EXIF/GPS, resize, thumbnail), broadcasts.
- **Real time (Reverb)**: `staff.urgent` (private, staff only) receives new/updated requests; the patient follows `urgent.{uuid}` (unguessable id, patient-safe payload); `doctor.{id}` (private) refreshes "Patients for Today".
- **AI assistant**: LangGraph `retrieve → generate`. Qdrant + multilingual embeddings for retrieval; Claude (`claude-opus-5-5`, server-side refusal fallback) writes an answer that cites the passages. Without `ANTHROPIC_API_KEY` it returns the quoted reference passages instead (extractive mode), so it always works. Proxied through Laravel (`POST /api/ai/chat`) so auth, roles and rate limits stay in one place.

## Online demo (GitHub Pages)

The repository publishes a **browser-only demo** at `https://<owner>.github.io/<repo>/` (for this repo: https://yt976-design.github.io/project1/). GitHub Pages can only host static files, so in the demo the API is emulated in the browser with the same illustrative data; bookings and urgent requests are saved only in the visitor's browser (a **Reset demo** button is shown). Open the staff dashboard in a second tab to see urgent requests and responses arrive in real time. The AI assistant answers from the built-in reference library. The full stack (Laravel, PostGIS, Reverb, Claude) runs with Docker, below.

**One-time setup after pushing:**
1. Repository **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Push to `main` (or run *Actions → Deploy demo to GitHub Pages → Run workflow*). It takes about 2 minutes.
3. On the repository home page, click ⚙ next to **About** and tick **Use your GitHub Pages website** — the link appears in the sidebar.

## Quick start (new computer)

**You need:** [Docker Desktop](https://www.docker.com/products/docker-desktop/) (running) and Git. Nothing else — no PHP, Node or Python to install, and **no account or API key is required**.

```bash
git clone https://github.com/YT976-design/project1.git
cd project1
```

| Windows | macOS / Linux |
|---|---|
| Right-click `start.ps1` → *Run with PowerShell* (or `powershell -ExecutionPolicy Bypass -File start.ps1`) | `./start.sh` |

That's it. The first build takes a few minutes; then open **http://localhost:8081**. The scripts create `.env` from `.env.example` and run `docker compose up --build -d`. (Equivalent by hand: `cp .env.example .env && docker compose up --build`.)

On first start the API migrates the database, loads the illustrative demo data and creates appointment slots for the next 45 days.

| URL | What |
|---|---|
| http://localhost:8081 | **The web app** |
| http://localhost:8000/api | Laravel API |
| http://localhost:8001/docs | AI service (interactive API docs) |

### Demo accounts (password `Password123`)
| Email | Role |
|---|---|
| `doctor@mednexus.test` | Doctor (Dr. Sarah Mitchell, cardiology) |
| `pediatrics@mednexus.test` | Doctor (Dr. Nadia Chaabane) |
| `staff@mednexus.test` | Medical staff (Riverside Medical Center) |

Patients need no account: **Continue as a patient** on the login page. Try the real-time flow with two browser windows: send a request from **Urgent** as a patient, answer it from the staff dashboard, and watch the reply arrive on the patient page.

### Everyday commands
| Task | Command |
|---|---|
| Stop | `docker compose down` |
| Start again | `docker compose up -d` |
| See logs | `docker compose logs -f api` (or `web`, `ai`, `reverb`, `queue`) |
| Reset all data (fresh demo) | `docker compose down -v` then start again |
| Approve a new professional account | `docker compose exec api php artisan mednexus:approve-user someone@example.com` |
| Read password-reset e-mails (written to the log, not sent) | `docker compose exec api tail -n 60 storage/logs/laravel.log` |

### Troubleshooting
- **"port is already allocated"** — another program uses 8081, 8000, 8001, 8080, 5432, 6379 or 6333. Stop it, or change the left-hand number in `ports:` of `docker-compose.yml` (e.g. `"8082:80"` for the web app).
- **Blank page / "Cannot reach the server" right after starting** — the API is still migrating; wait a minute (`docker compose logs -f api`).
- **Map not showing** — the map tiles come from OpenStreetMap and need an internet connection.

## What is included, and what needs an account

| Part | Runs where | Account / key needed? |
|---|---|---|
| Web app, Laravel API, queue worker, scheduler | Docker containers | No |
| PostgreSQL + PostGIS, Redis, Qdrant (vector DB) | Docker containers | No (local passwords in `.env`) |
| Laravel Reverb (real-time WebSockets) | Docker container | No |
| Embedding model for the AI search (multilingual MiniLM) | Downloaded into the AI image at build time | No |
| Map tiles | OpenStreetMap (internet) | No |
| E-mails (confirmations, reminders, password reset) | Written to the Laravel log | No (configure `MAIL_*` for real sending) |
| **AI answers written by Claude** | Anthropic API | **Optional** — your own `ANTHROPIC_API_KEY` |

## AI assistant (optional API key)

The doctor and staff dashboards include the MedNexus AI assistant. It searches a built-in library of guideline summaries (hypertension, diabetes, COVID-19, pneumonia, asthma, chest pain, stroke, fever, fractures, triage).

- **Without a key (default):** the assistant answers by quoting the most relevant reference passages, with their sources. No external calls, no cost.
- **With a key:** Claude reads those passages and writes a short answer that cites them. The service uses **only** the key you put in `.env` — it never looks for other credentials on the computer.

To enable it:
1. Create an account in the Anthropic Console at **https://platform.claude.com** (formerly console.anthropic.com) and add billing/credits under *Plans & Billing* (API usage is pay-as-you-go and separate from any Claude.ai subscription).
2. Go to **API Keys → Create Key** and copy it (starts with `sk-ant-`).
3. Open `.env` (next to `docker-compose.yml`) and set `ANTHROPIC_API_KEY=sk-ant-...`.
4. Apply it: `docker compose up -d ai`. Check http://localhost:8001/health — `"answers"` should say `claude (...)`.

Keep the key private: `.env` is git-ignored — never paste the key into any other file. To turn the AI off again, empty the value and run `docker compose up -d ai`.

## Run without Docker (development)

Only needed if you don't use Docker. Requirements: PHP 8.3+ (`pdo_sqlite` or `pdo_pgsql`, `gd`), Composer, Node 22+, Python 3.11–3.13.

```bash
# 1) API  (SQLite quick start; PostGIS features fall back to Haversine)
cd mednexus-backend
composer install
cp .env.example .env && php artisan key:generate
#   in .env set:  DB_CONNECTION=sqlite  CACHE_STORE=file  QUEUE_CONNECTION=sync
#   and DELETE the DB_HOST / DB_PORT / DB_DATABASE / DB_USERNAME / DB_PASSWORD lines
#   (or keep pgsql + redis if you run PostgreSQL/PostGIS and Redis yourself)
touch database/database.sqlite
php artisan migrate --seed
php artisan serve                 # :8000
php artisan reverb:start          # :8080  (second terminal)
php artisan queue:work            # only if QUEUE_CONNECTION is not "sync"

# 2) AI service
cd ../ai-service
python -m venv .venv && . .venv/bin/activate     # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
AI_SERVICE_KEY=change-me-internal-key uvicorn app.main:app --port 8001
#   optional: ANTHROPIC_API_KEY=<your key>  QDRANT_URL=http://localhost:6333

# 3) Web app (proxies /api → :8000 and /app → :8080, see proxy.conf.json)
cd ../mednexus
npm install
npm start                          # http://localhost:4200
```

Set the same `AI_SERVICE_KEY` in `mednexus-backend/.env` and in the AI service environment.

### Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `DB_*` | backend | PostgreSQL/PostGIS connection (`DB_CONNECTION=sqlite` for a quick start) |
| `REDIS_*`, `CACHE_STORE`, `QUEUE_CONNECTION` | backend | Redis cache and queues (`predis` client, no PHP extension needed) |
| `BROADCAST_CONNECTION=reverb`, `REVERB_APP_ID/KEY/SECRET`, `REVERB_HOST/PORT/SCHEME` | backend | Reverb; the key must match `reverb.key` in `mednexus/public/config.js` |
| `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS` | backend | Password-reset links and allowed browser origins |
| `AI_SERVICE_URL`, `AI_SERVICE_KEY` | backend | Where Laravel reaches the AI service + shared secret |
| `EMERGENCY_HOTLINE` | backend | Number shown on the Urgent page (default `190`) |
| `ANTHROPIC_API_KEY`, `AI_MODEL`, `AI_EFFORT` | ai-service | Claude answers — optional, empty by default (= no external AI calls); model `claude-opus-5-5`, effort `low` |
| `QDRANT_URL`, `EMBEDDING_MODEL` | ai-service | Vector store (falls back to keyword search if unreachable) |
| `AI_OFFLINE=1` | ai-service | Force extractive answers (tests/demos, no API calls) |
| `public/config.js` | frontend | Runtime `apiUrl` and Reverb key/host/port (no rebuild needed) |

## Quality checks

```bash
cd mednexus          && npm run lint && npm run typecheck && npm test && npm run build
cd mednexus-backend  && php artisan test && vendor/bin/pint --test
cd ai-service        && pytest && ruff check app tests
```

## Design system
Colours, typography (Inter), 8 px grid, radii (12 px controls / 20 px cards), status badges (always colour **and** text), focus rings, 44 px touch targets, and breakpoints follow *Rapport de conception MedNexus* §3. Tokens live in `mednexus/src/styles.css` (`@theme`). UI strings live in `mednexus/src/app/core/i18n/{en,fr,ar}.ts`; French and Arabic are type-checked against English, so a missing key fails the build.
