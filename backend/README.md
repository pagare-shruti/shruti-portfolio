# Backend

Node.js + Express API using Mongoose. Install dependencies with
`npm install --prefix backend`, then run `npm --prefix backend run dev`.

Copy `.env.example` to `.env` (or edit the local `.env`) and set your own
`MONGODB_URI` and `PORT`. Restart the backend after changing environment
values. Do not commit `.env`; the root `.gitignore` excludes it. The example
contains placeholders only. If Atlas is used, allow your development IP
address in Atlas Network Access and use the connection string from the Atlas
connection dialog.

## Important files

- `src/server.js` — loads the backend `.env`, waits for the database connection
  before starting Express, and handles graceful shutdown.
- `src/app.js` — Express middleware, local frontend CORS allowlist, and API
  routes.
- `src/config/db.js` — Mongoose connection using `MONGODB_URI`.
- `src/routes/healthRoutes.js` — registers `GET /api/health`.
- `src/controllers/healthController.js` — reports API and database connection
  state; returns HTTP 503 while the database is disconnected.
- `src/middleware/` — not-found and sanitized error responses.
- `src/models/` — Mongoose models for projects, skills, education,
  certifications, messages, and admins. The schemas define validation,
  timestamps, indexes, skill references, and password-hash protection.

If `MONGODB_URI` is missing or the database cannot be reached, the server logs
a sanitized connection message and does not start listening. `GET /api/health`
returns HTTP 200 when MongoDB is connected and HTTP 503 otherwise; the response
includes server and database status without exposing connection details.

Run backend tests with `npm --prefix backend test`.

The six model schemas define 12 custom indexes in total (two per schema).
MongoDB's automatic `_id` index is separate from this schema-defined count.

## Public projects API

- `GET /api/projects` — returns published projects ordered newest-first. Optional
  query parameters: `page` (default `1`), `limit` (default `10`, maximum `100`),
  `category` (a project category), `featured` (`true` or `false`), and `search`
  (a literal keyword matched against title and description).
- `GET /api/projects/:slug` — returns one published project; missing and
  unpublished slugs both return HTTP 404.

Successful list responses have the shape
`{ "success": true, "data": { "projects": [], "pagination": { "page": 1, "limit": 10, "total": 0, "totalPages": 0 } } }`.
Successful detail responses have the shape
`{ "success": true, "data": { "project": {} } }`. Invalid list parameters
return HTTP 400 with a sanitized error object. These routes are read-only and
return allowlisted project and skill fields.
