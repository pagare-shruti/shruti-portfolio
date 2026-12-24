# Frontend

The React + Vite client for Shruti Portfolio. Run `npm install` once, then
`npm run dev` to start the local development server. `npm run build` creates
the production bundle in `dist/`.

## Important files

- `index.html` — document metadata and Vite entry point.
- `vite.config.js` — Vite configuration with the React plugin.
- `src/main.jsx` — mounts the React application and global styles.
- `src/App.jsx` — React Router routes for Home and About.
- `src/pages/Home.jsx` — home page with hero, highlights, supplied project
  previews, About preview, and contact CTA.
- `src/pages/About.jsx` — About page with education and learning timelines,
  current focus cards, and personal development section.
- `src/pages/` — page shells for future portfolio sections; no unsupported
  personal details are filled in.
- `src/components/Navbar.jsx` — responsive anchor navigation and active-section
  indicator shared across routes.
- `src/components/Timeline.jsx` — reusable data-driven education and journey
  timeline.
- `src/components/FocusAreaCard.jsx` — reusable current-focus card.
- `src/components/ProjectCard.jsx` — reusable featured-project preview.
- `src/components/TechnicalVisual.jsx` — decorative monochrome hero graphic.
- `src/components/Footer.jsx` — identity, social-link placeholders, and
  copyright.
- `src/components/` also contains shared buttons, section headings, and page
  placeholders.
- `src/data/aboutData.js` — education, journey, focus, and personal-development
  content, kept separate from page presentation.
- `src/styles/variables.css` — central monochrome palette, typography, and
  spacing tokens.
- `src/styles/global.css` — responsive layout, components, accessibility, and
  reduced-motion styling.
- `src/assets/` — reserved for portfolio images and other static assets.

The application uses React, Framer Motion, Lucide React, and React Router.
The Home page uses in-page anchors, and the About page is available at `/about`.
