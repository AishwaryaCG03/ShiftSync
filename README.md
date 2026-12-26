# ShiftSync

ShiftSync is a workforce-scheduling application. Phase 1 establishes a dependable MERN foundation: a React landing page that reports the live service state, and an Express API that truthfully reports MongoDB connectivity.

## Phase 1 scope

This foundation includes:

- a Vite + React client styled with Tailwind CSS;
- an Express + Mongoose API with secure defaults;
- `GET /api/health`, which reports API and database availability;
- an automated Jest/Supertest health-route test; and
- local configuration templates and workspace scripts.

Authentication, people, shifts, matching, notifications, and dashboard business features are intentionally deferred to later phases.

## Architecture

```text
Browser (React/Vite on :5173)
        |
        | GET /api/health
        v
Express API (server on :5000) ---- Mongoose ---- MongoDB
```

The root project is an npm workspace:

| Workspace | Purpose |
| --- | --- |
| `client` | React/Vite UI, Axios health client, Tailwind styling |
| `server` | Express API, Mongoose connection status, Jest/Supertest tests |

The API stays online when MongoDB is unavailable. In that state, the health endpoint returns HTTP `503` with `status: "degraded"`; this is expected until a valid MongoDB connection is configured.

## Prerequisites

- Node.js 20 or later
- npm (use `npm.cmd` in Windows PowerShell)
- MongoDB, if you want the database portion of the health response to become connected

## Installation

From the repository root in Windows PowerShell:

```powershell
npm.cmd install
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Edit `server/.env` before using a database. `MONGODB_URI` is the only setting that needs a private value. Do not put credentials in `client/.env`: all variables prefixed with `VITE_` are included in the browser bundle.

### Environment variables

`server/.env` is copied from `server/.env.example`:

| Variable | Default/template value | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | API listening port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/shiftsync` | MongoDB connection string |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed browser origin; comma-separate multiple origins |
| `NODE_ENV` | `development` | Runtime environment |

`client/.env` is copied from `client/.env.example`:

| Variable | Default/template value | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:5000/api` | Public API base URL used by the browser |

## Development

Start both services from the repository root:

```powershell
npm.cmd run dev
```

- Client: [http://localhost:5173](http://localhost:5173)
- API health check: [http://localhost:5000/api/health](http://localhost:5000/api/health)

With no `server/.env` or no reachable MongoDB, the client should show a degraded database state and the health endpoint should return a structured HTTP `503` response. That response confirms the API is working while accurately reporting the unavailable dependency.

To run only the production API process after building or installing dependencies:

```powershell
npm.cmd run start
```

## Test and build

Run the automated API test without needing a MongoDB instance:

```powershell
npm.cmd run test
```

Build the frontend production bundle:

```powershell
npm.cmd run build
```

The client bundle is written to `client/dist/`, which is ignored by Git.

## Health response

When MongoDB is unavailable, `GET /api/health` responds with this shape and HTTP `503`:

```json
{
  "status": "degraded",
  "timestamp": "2026-01-01T00:00:00.000Z",
  "api": { "status": "available" },
  "database": {
    "status": "disconnected",
    "message": "MongoDB is not connected."
  }
}
```

When Mongoose is connected, the same endpoint returns HTTP `200`, `status: "ok"`, and `database.status: "connected"`.

## Repository hygiene

Real environment files, dependency directories, generated output, coverage, logs, npm cache files, and internal `.code0/` task-tracking files are ignored. No secrets should be committed.
