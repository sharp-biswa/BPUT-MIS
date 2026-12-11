# BPUT Training & Placement Cell — Management Information System (MIS)

Full-stack Management Information System built for the Directorate of Training & Placement (CUPGS, BPUT), enabling end-to-end management of student placement cohorts, recruitment drives, internships, corporate partners, training programs, circulars, communications, and analytics.

## Tech Stack

- **Frontend:** React 19, Vite, React Router, Chart.js, SheetJS (`xlsx`), jsPDF, `docx`
- **Backend:** Node.js, Express, Drizzle ORM, PostgreSQL (`pg`), JWT (`jsonwebtoken`), `bcryptjs`, Multer and Nodemailer.

## Project Structure

```text
MIS/
├── Asset-Pictues/       # Institutional branding assets
├── mis-backend/         # Express + Drizzle ORM + PostgreSQL API server
│   ├── drizzle/         # SQL migrations and snapshots
│   └── src/             # Config, schema, controllers, routes, middleware, utils
└── react-app/           # React + Vite frontend application
    ├── public/          # Static assets
    └── src/             # Pages, components, context, services, utilities
```

## Prerequisites

- **Node.js** (v18+ recommended)
- **PostgreSQL** (v14+ recommended)

## Setup & Installation

### 1. Backend Setup

```bash
cd MIS/mis-backend
npm install
```

Create a `.env` file in `MIS/mis-backend/` based on `.env.example`:

```bash
cp .env.example .env
```

Update `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, and `JWT_SECRET` in `MIS/mis-backend/.env`.

Initialize database tables and optional sample seed data:

```bash
# Sync database schema
node src/syncDb.js

# (Optional) Reset and populate sample demo records
npm run reset
```

Start the backend server (runs on `http://localhost:3000`):

```bash
npm run dev
```

### 2. Frontend Setup

```bash
cd MIS/react-app
npm install
```

Create a `.env` file in `MIS/react-app/` from `.env.example` (default proxies `/api` to `http://localhost:3000` via `vite.config.js`):

```bash
cp .env.example .env
```

Start the frontend dev server (runs on `http://localhost:5173`):

```bash
npm run dev
```

## Production Build

```bash
cd MIS/react-app
npm run build
```

The Express backend serves the production build from `MIS/react-app/dist` when running (`npm start` in `MIS/mis-backend`).

## Default Seeded Demo Account

If you run `node src/syncDb.js` or `npm run reset`, a default administrator account is created for local development:

- **Email:** `admin@mis.com`
- **Password:** `Admin@123`

> Change default credentials before deploying to any shared or production environment.

## Contributors

- **Biswaranjan Sahoo** ([@sharp-biswa](https://github.com/sharp-biswa)) — Project Maintainer
- [@soumitroghosh035-design](https://github.com/soumitroghosh035-design) — Backend Developer

