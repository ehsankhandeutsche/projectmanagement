# ProjectHub — Pearls Project Management System

A full-stack, enterprise project-management dashboard implementing the **Pearls Project Management System** design from Claude Design. The interface was recreated pixel-faithfully from the original HTML/CSS mockup and is now backed by a real database.

- **Frontend** — React + TypeScript + Vite + Tailwind CSS (icons via `lucide-react`)
- **Backend** — Laravel 13 REST API (PHP 8.4)
- **Database** — MySQL 8 using the provided 57-table `ProjectManagementSystem` schema, with seeded "dashboard-slice" data
- Every screen reads **live data from MySQL** through the API — nothing is hard-coded.

> The original design bundle (chat transcript, HTML prototype, assets) is preserved under `project/` and `chats/`. The coding-agent handoff note is at `docs/DESIGN_HANDOFF.md`.

---

## Architecture

```
┌─────────────────────┐      HTTP/JSON      ┌──────────────────────┐      SQL      ┌──────────────┐
│  React (Vite)       │  ───────────────▶   │  Laravel API         │  ─────────▶   │  MySQL 8     │
│  app/  :5173        │   GET /api/...      │  backend/  :8000     │   PDO         │  projecthub  │
│  Tailwind + lucide  │  ◀───────────────   │  Controllers + SQL   │  ◀─────────   │  57 tables   │
└─────────────────────┘                     └──────────────────────┘               └──────────────┘
```

## Repository layout

| Path | What it is |
|------|------------|
| `app/` | React + TypeScript + Vite + Tailwind frontend |
| `backend/` | Laravel 13 API (controllers under `app/Http/Controllers/Api`, helpers under `app/Support`) |
| `database/schema.sql` | The provided 57-table MySQL schema (canonical DDL) |
| `database/seed.sql` | Dashboard-slice seed data (org, users, projects, tasks, milestones, sprints, notifications, activity) |
| `docker-compose.yml` | MySQL 8 (+ optional Adminer); auto-loads schema & seed |
| `.env.example` | DB credentials shared by Docker and the backend |
| `project/`, `chats/` | Original Claude Design export (mockup + transcript) |

---

## Quick start

### 1. Database (Docker)

```bash
cp .env.example .env            # tweak credentials if you wish
docker compose up -d            # MySQL on :3306 (+ Adminer on :8080)
```

The schema and seed are mounted into the MySQL image's init directory and run automatically the first time the volume is created.

> **No Docker?** Use any local MySQL 8 and load the SQL manually:
> ```bash
> mysql -uroot -e "CREATE DATABASE projecthub CHARACTER SET utf8mb4;"
> mysql -uroot projecthub < database/schema.sql
> mysql -uroot projecthub < database/seed.sql
> ```
> To point at an **external** MySQL, just set the `DB_*` values in `.env` and `backend/.env` accordingly — the connection is fully env-driven.

### 2. Backend (Laravel API)

```bash
cd backend
composer install
cp .env.example .env            # DB_* already point at the projecthub DB
php artisan key:generate
php artisan serve               # http://localhost:8000
```

Sanity check: `curl http://localhost:8000/api/health` → `{"status":"ok"}`

### 3. Frontend (React)

```bash
cd app
npm install
cp .env.example .env            # VITE_API_URL=http://localhost:8000/api
npm run dev                     # http://localhost:5173
```

Open **http://localhost:5173**.

---

## Signing in

The sign-in screen authenticates seeded users against the API. **Every account's password is `password`.** Quick-pick buttons (and the in-app role switcher) cover the three primary roles:

| Role | Email | Password |
|------|-------|----------|
| Super Admin | `admin@pearls.test` | `password` |
| Project Manager | `morgan@pearls.test` | `password` |
| Team Member | `jordan@pearls.test` | `password` |

(Plus Sarah, John, Alex, Mike, Emma and Raj as team members — see `database/seed.sql`.)

---

## What's implemented

- **Sign-in** featuring the full Pearls logo; authenticates against the `users` table.
- **Dashboard** — stat cards, "My Tasks" (toggle persists to MySQL), activity feed, color-coded Project Health Meter, Workload Distribution (with *You* highlighted).
- **Projects** — cards with derived progress, milestone timelines (active milestone pulses), budget trackers and team rosters.
- **Kanban** — drag a card between columns and the move is persisted via `PATCH /api/tasks/{id}/move`; live counts.
- **Team** — directory with availability, role, capacity and active-task counts.
- **Reports** — burndown, velocity, budget-vs-spend and task-distribution charts computed from DB rows.
- **User Guide** — the full ProjectHub user documentation embedded in-app (sidebar → *User Guide*).
- **Role switcher / notifications / sidebar collapse** — all wired to the API.

## API reference

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `POST` | `/api/login` | Authenticate a user |
| `GET` | `/api/users` | Role-switcher accounts |
| `GET` | `/api/dashboard?user_id=` | Dashboard metrics, my-tasks, activity, health, workload |
| `GET` | `/api/projects` | Project cards with milestones, budget, team |
| `GET` | `/api/tasks?project_id=` | Kanban board grouped by status |
| `PATCH` | `/api/tasks/{id}/move` | Move a task to another column |
| `PATCH` | `/api/tasks/{id}/toggle` | Toggle a personal task done/undone |
| `GET` | `/api/team` | Team directory + summary |
| `GET` | `/api/reports` | Analytics series |
| `GET` | `/api/notifications?user_id=` | Notification feed |

---

## Notes

- The full 57-table schema is applied as-is; the API and seed cover the **dashboard slice** the UI surfaces (auth, projects, tasks, milestones, sprints, team, notifications, activity). Metrics like project progress and health are derived from real rows (task progress, milestones, budget) so numbers stay coherent.
- CORS allows the Vite dev origin; override with `FRONTEND_URL` in `backend/.env`.
- This repo was developed in an ephemeral cloud container — commit & push to keep it.
