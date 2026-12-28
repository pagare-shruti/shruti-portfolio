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

## Public skills, education, and certifications APIs

All three modules are read-only and return only explicitly selected public
fields. Success responses use `{ "success": true, "data": ... }`; validation,
not-found, and server errors use `{ "success": false, "message": "..." }`.

### Skills

- `GET /api/skills` — sorted by `displayOrder` ascending, then name. Optional
  `category` filters by an exact category name.
- `GET /api/skills/:id` — fetches one skill by a 24-character hexadecimal
  MongoDB ID.
- `GET /api/skills/categories` — returns unique category names in alphabetical
  order.

Example list response:
`{ "success": true, "data": { "skills": [{ "_id": "...", "name": "...", "category": "...", "description": "...", "displayOrder": 0 }] } }`.

### Education

- `GET /api/education` — returns education ordered by `startYear` descending.
- `GET /api/education/:id` — fetches one record by a 24-character hexadecimal
  MongoDB ID. Current records include `isCurrent: true` and `endYear: null`.

Example response:
`{ "success": true, "data": { "education": [{ "_id": "...", "institution": "...", "degree": "...", "fieldOfStudy": "...", "startYear": 2024, "endYear": null, "isCurrent": true, "description": "..." }] } }`.

### Certifications

- `GET /api/certifications` — sorted by `issueDate` descending. Supports
  `page` (default `1`), `limit` (default `10`, maximum `100`), and exact
  `issuer` filtering.
- `GET /api/certifications/:id` — fetches one record by a 24-character
  hexadecimal MongoDB ID.
- `GET /api/certifications/latest` — returns newest first; optional `limit`
  defaults to `3` and must be between `1` and `100`.
- `GET /api/certifications/featured` returns HTTP 404 because the existing
  schema has no `featured` field; no featured filter or database query is
  exposed until the schema supports it.

Example paginated response:
`{ "success": true, "data": { "certifications": [], "pagination": { "page": 1, "limit": 10, "total": 0, "totalPages": 0 } } }`.

Malformed IDs or query parameters return HTTP 400, missing records return HTTP
404, and unexpected errors return HTTP 500 with a generic safe message. Run
the complete backend suite, including mocked API tests, with
`npm --prefix backend test`.

## Public contact information

Configure these values in the backend environment. `.env.example` leaves them
blank intentionally; no personal values are supplied by the project.

- `PUBLIC_CONTACT_EMAIL`
- `PUBLIC_CONTACT_PHONE` (kept and returned as a string)
- `PUBLIC_CONTACT_GITHUB_URL`
- `PUBLIC_CONTACT_LINKEDIN_URL`

`GET /api/contact` returns only `{ "email": "...", "phone": "...", "githubUrl": "...", "linkedinUrl": "..." }` inside the standard success `data.contact` object. Email and phone formats are validated; profile URLs must be HTTPS URLs on GitHub or LinkedIn. If any value is missing or invalid, the endpoint responds with HTTP 503 and a generic message, without returning partial values or other environment variables.

Example response:
`{ "success": true, "data": { "contact": { "email": "...", "phone": "...", "githubUrl": "https://github.com/...", "linkedinUrl": "https://www.linkedin.com/in/..." } } }`.

## Contact messages and admin authentication

- `POST /api/messages` is public. It accepts exactly `name`, `email`,
  `subject`, and `message`. Name, subject, and message are trimmed and limited
  to 100, 200, and 10,000 characters; email is validated and limited to 254
  characters. Success is HTTP 201 with `{ "success": true, "data": { "received": true } }`.
- `POST /api/admin/login` accepts `email` and `password`. Active admin accounts
  are authenticated against their existing Argon2id password hash. Failed
  credentials receive a generic HTTP 401 response. Login is rate-limited to
  five attempts per client IP in a 15-minute window.
- Successful login returns a 32-byte random opaque bearer token, its expiry
  (one hour), and a limited admin profile. Send it as
  `Authorization: Bearer <accessToken>` to private message APIs.
- `POST /api/admin/logout` requires the bearer token and revokes that session.
- `GET /api/messages` requires admin authentication. Supports `page` (default
  `1`), `limit` (default `20`, maximum `100`), and `isRead=true|false`.
  Results are newest-first with pagination totals.
- `GET /api/messages/:id`, `PATCH /api/messages/:id/read`, and
  `DELETE /api/messages/:id` require admin authentication and a valid MongoDB
  ID. The PATCH body must be exactly `{ "isRead": true }` or
  `{ "isRead": false }`; DELETE removes only that message document.

Example public message request:
`{ "name": "...", "email": "...", "subject": "...", "message": "..." }`.

Example login request:
`{ "email": "...", "password": "<configured password>" }`.

Example login response:
`{ "success": true, "data": { "accessToken": "<opaque token>", "tokenType": "Bearer", "expiresAt": "...", "admin": { "id": "...", "name": "...", "role": "admin" } } }`.

Example validation/authentication error:
`{ "success": false, "message": "Authentication required." }`.

The bearer-token strategy is opaque and stateful: only a SHA-256 token digest
is held in process memory, sessions expire after one hour, and logout removes
the session immediately. A process restart invalidates existing sessions.
This implementation is intended for a single backend instance; multiple
instances require shared session storage and a shared rate limiter. Use HTTPS
and do not log or persist tokens in browser-accessible storage.

### Provision an admin account

There is no public registration endpoint, default account, or automatic seed.
Provision an account only when intentionally requested by an operator:

1. Provide `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_ROLE`
   (`owner`, `admin`, or `editor`) to the provisioning process using a trusted
   temporary environment or secrets manager. The password must be at least 14
   characters. Do not put credentials in command-line arguments, commit them,
   or leave `ADMIN_PASSWORD` in a persistent environment file.
2. With the backend `MONGODB_URI` configured for the intended portfolio
   database, run `npm --prefix backend run create-admin`.
3. Clear the temporary provisioning variables. The command refuses duplicate
   emails, hashes the supplied password with Argon2id, creates an active
   account using the existing Admin schema, and never prints credentials or
   hashes. It is not run by startup or tests.

Contact, message, login, and logout errors use the safe
`{ "success": false, "message": "..." }` response shape. No message content,
passwords, tokens, database errors, or stack traces are logged. Access tokens
are returned only in the successful login response and are not logged.
