# GovConnect — Real-time Public Services

GovConnect shows citizens **which government officers are available right now**, office by office, with live status updates. Officers check in with a **GPS-geofenced selfie** and update their status during the day. Admins manage offices, officers and attendance from a role-scoped console.

## Features

**Citizens**
- **Nearest first:** one tap on "Offices near me" (remembered for next time) sorts offices by distance and answers straight away: the nearest office with officers in right now
- Search offices by name, department, district, mandal, village or PIN code
- Three ways to browse: **List**, **Flowchart** (State → District → Mandal → Village → Office, with live counts at every level) and **Map** (pins coloured by availability, "Near me")
- Live roster grouped by department: Available / Field Duty / On Break / Off Duty, with public status notes
- Instant updates over WebSockets (no refresh), plus a live connection indicator
- Office details: timings, open/closed indicator, phone, email, website, map link
- Pin favourite offices

**Officers**
- Activation by secure, single-use, expiring email invite
- Check-in wizard: selfie → shift end → GPS geofence check (default 100 m)
- Live status switcher with a public note, work-update log, shift timer
- Automatic check-out when a shift end passes (no stale "Working" statuses)
- Attendance history with total and average hours

**Admins**
- Super admin: offices (create/edit/delete), admins, all officers and attendance
- Office admin: hard-scoped to their own office on the server
- Dashboard: live workforce breakdown, today's check-ins, pending invites
- Attendance log with selfie viewer and CSV export (CSV-injection safe)

## Design

The interface follows a classic **"Civic Register"** style instead of a generic web-app look: forest and crop green on warm paper, Fraunces serif headings with Public Sans body text, an official seal, railway-style departure boards for live officer status, official status marks, duty cards, muster rolls and ledger tables. There is no decorative animation: pages stay steady and professional, as a public service should. Every page is built mobile-first.

## Security

| Area | Protection |
| --- | --- |
| Authentication | bcrypt (cost 12), timing-safe login, 8+ char passwords with letters and numbers |
| Sessions | HS256-pinned JWT with issuer/audience; 8h admin, 12h officer, 7d citizen sessions; accounts re-checked on every request |
| Authorization | Role-based routes; officer actions always use the token's identity; office admins scoped server-side |
| Input | Strict validation, NoSQL-injection rejection plus `sanitizeFilter`, regex escaping, allow-listed updates |
| Transport/API | helmet headers, CORS allow-list, body-size limits, rate limiting on logins, signups and the API |
| Data exposure | Password hashes, invite tokens and selfies are never returned by default; the public roster exposes only safe fields |
| Email | Invite tokens stored as SHA-256 hashes, single use, 48h expiry; user input HTML-escaped |

## Getting started

Requirements: Node.js 20+ and a MongoDB database (local or Atlas).

```bash
# 1. Backend
cd backend
cp .env.example .env        # then fill in MONGO_URI and JWT_SECRET
npm install
npm run seed                # creates the first super admin and prints its password
npm run dev                 # http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                 # http://localhost:5173
```

Generate a JWT secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

If `EMAIL_USER` / `EMAIL_PASS` (a Gmail app password) are not set in development, officer invite links appear in the admin UI and the server console instead of being emailed.

Admin console: `/admin/login`. Officer portal: `/officer/login`.

The Map view uses OpenStreetMap's public tiles by default, which suit development and light use. For a busy production site, set `VITE_MAP_TILE_URL` (and `VITE_MAP_TILE_ATTRIBUTION`) to your own or a commercial tile provider.

## Tech stack

- **Frontend:** React 19, React Router 7, Tailwind CSS, Leaflet (OpenStreetMap), lucide-react, socket.io-client, Vite
- **Backend:** Node.js, Express 5, MongoDB/Mongoose, Socket.IO, node-cron, Nodemailer

## Project structure

```
backend/
  config/       env validation, DB connection
  controllers/  auth, public, officer, office, admin
  middleware/   auth (protect/authorize), rate limits, error handler
  models/       Admin, Citizen, Officer, Office, AttendanceLog
  routes/       /api/auth, /api/public, /api/officers, /api/admin
  utils/        validation, tokens, passwords, email, realtime, cron
frontend/src/
  components/   ui kit, layout, shared forms
  context/      AuthContext (session, expiry, multi-tab sync)
  pages/        landing, citizen, officer, admin
  services/     API client, socket hook
```
