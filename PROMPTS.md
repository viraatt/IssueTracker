# Standardized Project Prompts

**Project:** isuTracker  
**Framework:** MERN (MongoDB, Express, React, Node.js)

---

## Prompt 1 — Project Setup, Backend Auth & Database Models

**Objective:** Initialize a clean MERN repository (`server/` and `client/`) and implement the backend database models, JWT cookie middleware, and authentication endpoints.

- **Stack & Middleware:** Configure Express, Mongoose, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `cors` (`credentials: true` and `origin` from `.env`), and `dotenv`.
- **Models:**
  - `User`: `name`, unique `email`, `password` (hashed on save).
  - `Issue`: `title`, `description`, `priority` (`Low` / `Medium` / `High`), `status` (`Open` / `In Progress` / `Resolved`), and `user` reference to `User`.
- **Auth Middleware:** Verify JWT read from the HTTP-only cookie (`req.cookies.token`).
- **Auth Routes:** Implement `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout` (clears cookie), and `GET /api/auth/me` (returns authenticated user) with proper HTTP status codes and input validation.

---

## Prompt 2 — Protected Issue CRUD Routes & Controllers

**Objective:** Build protected Issue CRUD endpoints in `server/` using the JWT auth middleware.

- `POST /api/issues`: Create a new issue linked to the authenticated user (`req.user.id`), validating required fields (`title`, `description`, `priority`, `status`).
- `GET /api/issues`: Fetch only the logged-in user's issues, sorted newest first, supporting `search` (case-insensitive regex on `title`), `status`, and `priority` query parameters.
- `PUT /api/issues/:id`: Update `title`, `description`, `priority`, or `status` only if the issue belongs to the logged-in user (return `404` or `403` otherwise).
- `DELETE /api/issues/:id`: Delete the issue only if it belongs to the logged-in user.
- **Error Handling:** Wire `/api/issues` into the server and handle invalid MongoDB ObjectIds cleanly (`400`) without crashing with `500` errors.

---

## Prompt 3 — Minimalist React & Tailwind CSS Frontend

**Objective:** Build a clean, utilitarian React frontend in `client/` using Vite and Tailwind CSS connected to the Express backend.

- **Styling:** Configure Tailwind CSS without heavy UI component libraries.
- **HTTP Client:** Configure Axios with `withCredentials: true` and `baseURL` from `VITE_API_URL` (defaulting to `http://localhost:5000`) so HTTP-only cookies are sent on every request.
- **Auth State:** Implement `AuthContext` calling `GET /api/auth/me` on app load and providing `login`, `register`, and `logout`.
- **Routing & Auth Pages:** Build `Login` and `Register` pages with validation and error handling, plus a `ProtectedRoute` wrapper redirecting unauthenticated users to `/login`.
- **Issues Dashboard:**
  - Top navbar displaying the logged-in user's name and a Logout button.
  - Search bar (by title) and dropdown filters for Status (`All`, `Open`, `In Progress`, `Resolved`) and Priority (`All`, `Low`, `Medium`, `High`) wired to `GET /api/issues`.
  - Modal form for creating and editing issues (`title`, `description`, `priority`, `status`).
  - Responsive grid of issue cards with priority/status badges, an Edit button, and a Delete button with a confirmation prompt.

---

## Prompt 4 — Backend Server & MongoDB Connection Check

**Objective:** Run the backend server, verify the MongoDB connection string in `server/.env`, diagnose any `bad auth : authentication failed` error, and recommend the fix.

---

## Prompt 5 — Rebuild `.env` & Re-verify Connection

**Objective:** Rebuild `server/.env` with complete environment variables (including `MONGO_URI` and `JWT_SECRET`) and re-test the backend server startup.

---

## Prompt 6 — CORS Verification, Port Alignment, Finalization & `PROMPTS.md`

**Objective:** Verify CORS configuration and server/client port alignment after resolving MongoDB authentication, finalize the MERN project, and document all standardized prompts (including this prompt) in `PROMPTS.md` with the framework specified as MERN.
