# Shruti Portfolio

A MERN-stack portfolio project, built in steps. Steps 2, 3, and 4 establish
the React + Vite frontend foundation, monochromatic design system, Home page,
and About page with education and professional journey.
Step 5 establishes the Express API and MongoDB connection layer. MongoDB
credentials still need to be configured locally; no admin dashboard or
portfolio data models have been implemented.

## Frontend

The client uses React, Vite, Framer Motion, Lucide React, and CSS. To start the
development server from the project root:

```powershell
npm install --prefix frontend
npm --prefix frontend run dev
```

See [frontend/README.md](./frontend/README.md) for the file guide and available
build script. Project tasks are available from the VS Code task runner.

## Project layout

- `frontend/` — React + Vite client; details in its README.
- `backend/` — Node.js + Express API; see `backend/README.md`.
- `backend/src/config/` — Mongoose connection configuration.
- `backend/src/controllers/` — health-check controller.
- `backend/src/middleware/` — API error and not-found handlers.
- `backend/src/models/` — reserved for models when needed.
- `backend/src/routes/` — API health route.
- `backend/src/services/` — reserved for future shared backend logic.
- `backend/tests/` — reserved for backend automated tests.
