# Shruti Portfolio

A MERN-stack portfolio project, built in steps. Steps 2, 3, and 4 establish
the React + Vite frontend foundation, monochromatic design system, Home page,
and About page with education and professional journey.
The backend remains an empty scaffold; no API, database connection, or admin
dashboard has been implemented.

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
- `backend/` — reserved Node.js + Express API scaffold; not implemented yet.
- `backend/src/config/` — future application and database configuration.
- `backend/src/controllers/` — future API request handlers.
- `backend/src/middleware/` — future Express middleware.
- `backend/src/models/` — future MongoDB data models.
- `backend/src/routes/` — future API route definitions.
- `backend/src/services/` — future shared backend logic.
- `backend/tests/` — reserved for backend automated tests.
