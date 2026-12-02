# FormPulse AI

A full-stack survey platform: build a form, share a public link, collect anonymous responses and read the results as charts. Built end to end with React, Express, TypeScript and MongoDB, and deployed on free-tier cloud services. AI-powered insights are in development (see [Roadmap](#roadmap)).

**Live demo:** https://formpulse-afrontend.vercel.app

**Demo login:** `demo@formpulse.app` / `FormPulseDemo@2026`

> The demo account holds synthetic data only: three forms and 150 responses. The backend runs as a serverless function, so the first request after a quiet period can take a few seconds.

## Screenshots

### Dashboard
![FormPulse Dashboard](screenshots/dashboard.png)

### Form Builder
![FormPulse Form Builder](screenshots/form-builder.png)

### Public Form
![FormPulse Public Form](screenshots/public-form.png)

### Analytics
![FormPulse Analytics](screenshots/analytics.png)

## Features

- Register, log in and stay signed in across page refreshes (JWT in an httpOnly cookie, session restored on load)
- Form builder with five question types: short text, long text, single choice, multiple choice and a 1-5 rating
- Required toggle, up/down reordering, up to 50 questions per form and 20 options per question
- Form lifecycle: draft, published and closed (a closed form can be reopened)
- Public share link (`/f/<id>`) that works without an account, with clear states for unavailable and closed forms
- Server-side validation of every submission against the form's own questions
- Once a form has responses, wording can still be edited but questions cannot be removed or have their type, options or order changed
- Results page with total responses, average rating, option counts, charts, a paginated response table and CSV export
- Every user sees only their own forms and results
- A seed script that creates a demo account with three forms and 150 sample responses

## Tech stack

| Layer             | Technology                                                                 |
| ----------------- | -------------------------------------------------------------------------- |
| Frontend          | React 19, Vite, TypeScript, React Router 7, Tailwind CSS 4, Recharts       |
| Backend           | Node.js 22, Express 5, TypeScript                                          |
| Database          | MongoDB Atlas with Mongoose                                                |
| Validation        | Zod                                                                        |
| Auth and security | bcryptjs, JSON Web Tokens in httpOnly cookies, Helmet, CORS, rate limiting |
| Hosting           | Vercel (frontend and backend as separate projects), MongoDB Atlas          |

## Architecture

```
React + Vite (Vercel)
        |   /api/* is rewritten to the backend, so the browser sees one origin
        v
Express API (Vercel serverless function)  ->  MongoDB Atlas (Mongoose)
```

The backend follows a routes -> controllers -> services layout. Request bodies and query parameters are validated with Zod before they reach the database layer, and each request connects to MongoDB through a cached connection, so it works on serverless as well as locally.

## API overview

All endpoints live under `/api`.

| Method | Endpoint                         | Description                                          |
| ------ | -------------------------------- | ---------------------------------------------------- |
| POST   | `/auth/register`                 | Create an account and start a session                |
| POST   | `/auth/login`                    | Log in (sets the session cookie)                     |
| POST   | `/auth/logout`                   | Clear the session cookie                             |
| GET    | `/auth/me`                       | Current user                                         |
| GET    | `/forms`                         | List the user's forms                                |
| POST   | `/forms`                         | Create a form                                        |
| GET    | `/forms/:id`                     | Get one form                                         |
| PATCH  | `/forms/:id`                     | Update a form                                        |
| DELETE | `/forms/:id`                     | Delete a form and its responses                      |
| POST   | `/forms/:id/publish`             | Publish (or reopen) a form                           |
| POST   | `/forms/:id/close`               | Close a published form                               |
| GET    | `/forms/:id/responses`           | Paginated responses                                  |
| GET    | `/forms/:id/analytics`           | Totals, rating averages and option counts            |
| GET    | `/forms/:id/export`              | Download responses as CSV                            |
| GET    | `/public/forms/:shareId`         | Public form (published or closed)                    |
| POST   | `/public/forms/:shareId/responses` | Submit a response without logging in               |

Every `/forms` route requires a logged-in user.

## Design decisions

- **httpOnly cookie instead of localStorage.** JavaScript cannot read the session token, so an XSS bug cannot steal it. Because cookies are sent automatically, state-changing requests (POST, PATCH, PUT, DELETE) must also carry an `Origin` header that exactly matches the frontend's address, which blocks cross-site request forgery.
- **Ownership is checked inside the database query.** Forms are fetched with `{ _id, owner }`, so asking for someone else's form returns 404 and does not reveal that it exists.
- **The server is the source of truth.** A public submission is checked against the stored questions: types, required answers, valid options, the 1-5 rating range and duplicate answers. Unknown fields are rejected by strict Zod schemas.
- **Stable question IDs and edit locking.** Responses refer to questions by ID and store the question's label and type at submission time. Question IDs survive edits, and structural changes are blocked once responses exist, so old responses never lose their meaning.
- **Unguessable share links.** Public links use a random 128-bit ID instead of the database ID, and the public endpoint returns only the fields a respondent needs (never the owner).
- **Statistics are calculated in the backend** with plain loops over the stored responses, which keeps the logic easy to follow.
- **CSV exports neutralize formula injection.** Cells that start with `=`, `+`, `-` or `@` are prefixed so spreadsheet software shows them as text.
- **Rate limiting.** Failed logins (5 per 15 minutes per IP), registrations (5 per hour) and public submissions (20 per hour).
- **Safer login.** Unknown emails and wrong passwords return the same error, and an unknown email still triggers a dummy password hash so response time does not reveal which emails exist.
- **Fail fast on configuration.** Required environment variables, including a valid `CLIENT_URL` origin, are checked at startup.
- **First-party cookies in production.** The frontend project rewrites `/api/*` to the backend project, so the cookie belongs to the same site as the page and works in Safari and Firefox.

## Running locally

Prerequisites: Node.js 22.12 or newer and a MongoDB Atlas free cluster (or any MongoDB connection string).

### Backend

```bash
cd backend
npm install
cp .env.example .env
```

Fill in `.env`:

| Variable         | Description                                                  |
| ---------------- | ------------------------------------------------------------ |
| `PORT`           | API port (default `5000`)                                    |
| `MONGODB_URI`    | MongoDB connection string, including the database name       |
| `CLIENT_URL`     | Exact frontend origin, e.g. `http://localhost:5173` (no trailing slash) |
| `JWT_SECRET`     | Random string of at least 32 characters                      |
| `JWT_EXPIRES_IN` | Session lifetime, e.g. `1d`                                  |

Then start the API and, optionally, load the demo data:

```bash
npm run dev
npm run seed:demo   # creates demo@formpulse.app with 3 forms and 150 responses
```

When calling the API by hand (Postman, PowerShell, curl), add an `Origin` header equal to `CLIENT_URL` on POST, PATCH and DELETE requests, otherwise the origin check rejects them.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The app runs at `http://localhost:5173`. Vite proxies `/api` to `http://localhost:5000`, so no frontend environment variables are needed.

## Deployment

The frontend and backend are two separate Vercel projects from the same repository (root directories `frontend` and `backend`), with MongoDB Atlas as the database.

- **Backend project:** the Express app is detected and deployed as a single serverless function. Environment variables: `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `NODE_ENV=production` and `CLIENT_URL` (the frontend's production domain).
- **Frontend project:** `frontend/vercel.json` rewrites `/api/*` to the backend project and sends every other path to `index.html` so deep links such as `/f/<id>` work after a refresh.
- **Atlas:** Network Access allows connections from Vercel's changing IP addresses.

## Known limitations

- There are no automated tests yet.
- Statistics are calculated in application code. For very large forms, MongoDB aggregation pipelines would be the next step.
- Rate-limit counters live in memory, so on serverless they are per instance. A shared store such as Redis would make them exact.
- No email verification or password reset, and no real-time updates or collaborators.

## Roadmap

- **AI insights (in development).** Sentiment and recurring themes for written answers, with every theme linked to the real responses behind it and all counts calculated by the backend. This is being built on a separate branch and is not part of the deployed version yet.
- Automated tests for authentication, ownership, validation and submissions.