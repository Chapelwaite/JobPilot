# JobPilot

> **Track every job application from applied to hired.**

JobPilot is a full-stack **job application tracker & interview CRM**. It helps you manage
applications, companies, contacts, interviews, CV versions, notes, follow-up tasks, reminders,
and analytics in one clean, dark, SaaS-style dashboard — so your job hunt feels organized
instead of chaotic.

<p align="center">
  <img src="screenshots/dashboard.png" alt="JobPilot dashboard" width="800" />
</p>

---

## ✨ Features

- **Application tracker** — full pipeline from `SAVED` → `APPLIED` → `SCREENING` → `INTERVIEW` → `TECHNICAL_TEST` → `OFFER` / `REJECTED` / `WITHDRAWN`, with search, filters, sorting & pagination.
- **Kanban board** — visual pipeline; move applications between stages.
- **Company CRM** — track companies, industries, sizes, and how many applications you sent each.
- **Contacts** — recruiters & hiring managers linked to companies and applications.
- **Interview schedule** — HR screens, technical, final & culture-fit interviews with results.
- **CV version tracking** — know exactly which CV you sent for which application; mark a default.
- **Tasks & follow-up reminders** — priorities, due dates, overdue highlighting.
- **Notes** — research notes & interview feedback, linked to applications/companies, with tags.
- **Analytics** — response rate, interview conversion, offer/rejection rates, applications over time, top companies.
- **Timeline events** — automatic activity history per application.
- **CSV export** — export applications, interviews & tasks for reporting.
- **Auth** — JWT + bcrypt, rate limiting, input validation, per-user data isolation.

---

## 🧰 Tech stack

| Layer        | Technology                                            |
| ------------ | ----------------------------------------------------- |
| Frontend     | React 18, Vite, Tailwind CSS, React Router, Recharts, Lucide icons, Axios |
| Backend      | Node.js, Express.js (ESM)                             |
| Database     | PostgreSQL + Prisma ORM                               |
| Auth         | JWT (jsonwebtoken) + bcryptjs                         |
| Security     | helmet, cors, express-rate-limit, zod validation      |
| Export       | @json2csv/plainjs                                     |
| Tooling      | ESLint, Prettier-friendly, Docker Compose             |

---

## 🏗️ Architecture

```
Browser (React SPA)
   │  Axios + JWT (Authorization: Bearer)
   ▼
Express API (/api/*)
   │  requireAuth → controllers → services
   ▼
Prisma ORM → PostgreSQL
```

- **Layered backend:** `routes → controllers → services → prisma`, with shared `middleware` (auth, validation, rate-limit, error handling) and `utils`.
- **Per-user isolation:** every query is scoped to the authenticated `userId`.
- **Timeline service:** important actions (status change, interview scheduled, etc.) record `TimelineEvent` rows for an activity feed.
- **Stateless auth:** JWT stored client-side; protected routes guard the SPA.

---

## 🔐 Environment variables

**`server/.env`**

```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/jobpilot"
JWT_SECRET="change_this_secret"
JWT_EXPIRES_IN="7d"
PORT=5000
CLIENT_URL="http://localhost:5173"
NODE_ENV="development"
```

**`client/.env`**

```
VITE_API_URL="http://localhost:5000/api"
```

(See `.env.example` in each folder.)

---

## 🚀 Getting started

### 1. Database (Docker)

```bash
docker compose up -d
```

This starts PostgreSQL 16 on `localhost:5432` (db `jobpilot`, user/password `postgres`).

> No Docker? Use any local PostgreSQL and point `DATABASE_URL` at it.

### 2. Backend

```bash
cd server
npm install
cp .env.example .env        # then edit if needed
npx prisma migrate dev      # creates tables
npx prisma db seed          # loads demo data
npm run dev                 # http://localhost:5000
```

### 3. Frontend

```bash
cd client
npm install
cp .env.example .env
npm run dev                 # http://localhost:5173
```

Open **http://localhost:5173** and log in with the demo account.

---

## 🧪 Demo account

```
Email:    demo@jobpilot.dev
Password: password123
```

The seed script creates this user with 5 companies, 4 CV versions, 25+ applications across
every status, interviews, tasks, notes and timeline events.

---

## 🧬 Prisma commands

```bash
npx prisma migrate dev          # create/apply a migration in dev
npx prisma generate             # regenerate the Prisma client
npx prisma db seed              # run the seed script
npx prisma studio               # browse the database in a GUI
```

---

## 📡 API examples

**Register**

```http
POST /api/auth/register
Content-Type: application/json

{ "fullName": "John Doe", "email": "john@example.com", "password": "password123" }
```

**Login**

```http
POST /api/auth/login
{ "email": "demo@jobpilot.dev", "password": "password123" }
→ { "token": "<jwt>", "user": { ... } }
```

**List applications (protected)**

```http
GET /api/applications?status=INTERVIEW&search=react&page=1&limit=20
Authorization: Bearer <jwt>
→ { "data": [ ... ], "pagination": { "page": 1, "limit": 20, "total": 7, "totalPages": 1 } }
```

**Dashboard analytics**

```http
GET /api/analytics/dashboard
Authorization: Bearer <jwt>
```

**Export CSV**

```http
GET /api/reports/applications.csv
Authorization: Bearer <jwt>
```

All errors use a consistent shape:

```json
{ "message": "Human readable message", "errors": [] }
```

---

## 📁 Folder structure

```
jobpilot/
├── README.md
├── docker-compose.yml
├── LICENSE
├── .gitignore
├── screenshots/
├── client/                 # React + Vite + Tailwind SPA
│   └── src/
│       ├── api/            # axios instance + per-resource API modules
│       ├── components/     # layout, ui, dashboard, applications, kanban, charts
│       ├── context/        # AuthContext, ToastContext
│       ├── hooks/          # useAuth, useToast, useDebounce
│       ├── pages/          # Landing, Dashboard, Applications, Board, ...
│       └── utils/          # formatDate, formatCurrency, statusColor, constants
└── server/                 # Express + Prisma API
    ├── prisma/             # schema.prisma + seed.js
    └── src/
        ├── config/         # env, prisma client
        ├── middleware/     # auth, validation, rate-limit, error handler
        ├── routes/         # one router per resource
        ├── controllers/    # request handlers
        ├── services/       # auth, analytics, csv, timeline
        └── utils/          # asyncHandler, hash, normalize
```

---

## 🛣️ Future improvements

- Email reminders & notification system
- Google Calendar integration for interviews
- CV file upload (and parsing)
- AI cover-letter helper
- Browser extension to save jobs while browsing
- Public job-hunt progress page
- Import from LinkedIn CSV
- Full drag-and-drop Kanban
- Production Docker deployment

---

## 📝 License

[MIT](LICENSE)

---

## 💼 CV bullet point

> Built **JobPilot**, a full-stack job application tracker and interview CRM using React, Vite,
> Tailwind CSS, Express.js, PostgreSQL, Prisma, and JWT authentication — featuring application
> pipeline tracking, interviews, tasks, CV version management, analytics dashboards, timeline
> events, and CSV exports.
