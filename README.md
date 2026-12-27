# GovConnect — The Public Service Register

**Know who is at the desk before you leave home.**

GovConnect is a real-time web app that shows citizens **which government officers are available right now**, office by office. Officers check in at their office with a **GPS-verified selfie** and update their status during the day. Administrators manage offices, officers and attendance from a secure console.

No more wasted trips to an office only to hear *"the officer is not in today"*.

---

## Contents

1. [How it works in one minute](#1-how-it-works-in-one-minute)
2. [Features](#2-features)
3. [Tech stack](#3-tech-stack)
4. [Quick start](#4-quick-start-run-it-on-your-computer)
5. [Your first walkthrough](#5-your-first-walkthrough-try-every-role)
6. [Configuration (environment variables)](#6-configuration-environment-variables)
7. [Project structure](#7-project-structure)
8. [API reference](#8-api-reference)
9. [Security](#9-security)
10. [Design](#10-design)
11. [Deploying to production](#11-deploying-to-production)
12. [Troubleshooting](#12-troubleshooting)
13. [Useful commands](#13-useful-commands)

---

## 1. How it works in one minute

There are **three kinds of users**, and each one has its own portal:

| Who | What they do | Where they sign in |
| --- | --- | --- |
| **Citizen** | Finds an office and sees, live, which officers are in | `/citizen/login` |
| **Officer** | Checks in at the office each morning and keeps their status up to date | `/officer/login` |
| **Administrator** | Adds offices, invites officers, reviews attendance | `/admin/login` |

The whole flow, start to finish:

```
 ADMIN                         OFFICER                          CITIZEN
 ─────                         ───────                          ───────
 1. Adds an office ──────┐
    (with GPS location)  │
                         │
 2. Invites an officer ──┼──► 3. Gets an email link,
                         │       sets a password
                         │
                         │    4. Arrives at the office:
                         │       selfie + GPS check-in ──┐
                         │       (must be within 100 m)  │
                         │                               │   live update
                         │    5. Changes status during   ├──────────────► 6. Sees "Available",
                         │       the day (Field Duty,    │   (WebSocket)     "Field Duty" or
                         │       On Break, Available)  ──┘                   "On Break" instantly
                         │
 7. Reviews attendance ◄─┘    8. Checks out — or is checked
    and selfies                  out automatically when
                                 the shift ends
```

---

## 2. Features

### For citizens
- **Nearest office first.** Tap *Offices near me* once and the app sorts offices by distance. It then answers straight away with the nearest office that has officers in right now. Your choice is remembered, so later visits are instant.
- **Three ways to browse:**
  - **List:** simple and fast.
  - **Flowchart:** State → District → Mandal → Village → Office, with live counts at every level.
  - **Map:** pins coloured by availability.
- **Search** by office name, department, district, mandal, village or PIN code.
- **Live duty board** for each office. Every officer shows as *Available*, *Field Duty*, *On Break* or *Off Duty*, with an optional public note such as *"Back by 2 PM"*. The board updates instantly, with no page refresh.
- **Office details:** working hours, lunch break, holidays, an open/closed indicator, phone, email, website and directions.
- **Pin** the offices you visit often.
- **"Not at desk?" reports.** At the office and the officer marked *Available* isn't there? Report it in two taps. Your location is checked, so you must actually be at the office (within 300 m). Other citizens see the warning straight away.

### For officers
- **Secure activation:** a single-use email link that expires after 48 hours.
- **Daily check-in form:**
  1. take a selfie;
  2. confirm the shift end time;
  3. verify the location.

  Check-in only works within **100 m** of the office (configurable).
- **Duty card** with a running timer, a live status switch (Available / Field Duty / On Break), a public note and a private work log.
- **Automatic check-out** when the declared shift end passes, so citizens never see a stale "Available".
- **Accountability prompt:** if a citizen at the office reports them missing while they show *Available*, the duty screen tells them at once. Setting *Field Duty* or *On Break* is their answer and clears the public warning.
- **Muster roll** (attendance history) with total and average hours, plus an **identity card** page and password change.

### For administrators
- **Two levels:**
  - **Super admin:** can see and manage everything.
  - **Office admin:** locked to their own office. This rule is enforced by the server, not just hidden in the screen.
- **Overview:** live workforce breakdown, today's arrivals and pending invites. It refreshes every 30 seconds.
- **Officers:** invite, edit, resend invite and remove.
- **Offices:** create, edit and delete, with a *use my current location* button for GPS.
- **Attendance (muster roll):** filter by date or office, view check-in selfies, and export to CSV.
- **Citizen reports:** a review queue of "not at desk" reports, each with the citizen's distance from the office and their note. *Confirm* keeps it on record; *Dismiss* removes the public warning at once.
- **Administrators:** create and remove admins, with a strong password generator.

---

## 3. Tech stack

| Part | Built with |
| --- | --- |
| **Frontend** | React 19, React Router 7, Tailwind CSS, Leaflet + OpenStreetMap, Socket.IO client, Vite |
| **Backend** | Node.js 20+, Express 5, MongoDB with Mongoose, Socket.IO, node-cron, Nodemailer |
| **Security** | helmet, express-rate-limit, bcrypt, JSON Web Tokens |

---

## 4. Quick start (run it on your computer)

### What you need first

- **Node.js 20 or newer.** Check by running `node -v`. Download it from [nodejs.org](https://nodejs.org) if needed.
- **A MongoDB database.** Either:
  - **MongoDB Atlas** (free, in the cloud, easiest): create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas) and copy its connection string; or
  - **MongoDB installed locally**: the connection string is `mongodb://127.0.0.1:27017/govconnect`.

### Step 1 — Get the code

```bash
git clone https://github.com/madhavmuktesh/real-time-gov.git
cd real-time-gov
```

### Step 2 — Set up the backend (the server)

```bash
cd backend
npm install
```

Create your settings file by copying the example:

```bash
# macOS / Linux
cp .env.example .env

# Windows (Command Prompt)
copy .env.example .env
```

Open `backend/.env` in any text editor and fill in **at least these two values**:

```env
MONGO_URI=your-mongodb-connection-string
JWT_SECRET=a-long-random-secret
```

To generate a strong `JWT_SECRET`, run this and paste the output:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

> The server **refuses to start** if `JWT_SECRET` is missing or shorter than 32 characters. That is deliberate, for safety.

### Step 3 — Create the first administrator

```bash
npm run seed
```

This prints the admin email (`admin@gov.in`) and a **one-time random password**. Copy the password now, because it is shown only once.

To choose the details yourself instead:

```bash
# macOS / Linux
SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD=YourStrongPass123 npm run seed
```

#### Optional — load demo data

Want to try everything right away? Load three sample offices, nine officers and ready-made accounts:

```bash
npm run seed:demo
```

Every demo account uses the same password, `Demo@2026` (or `DEMO_PASSWORD` from `.env`):

| Role | Sign in with | Page |
| --- | --- | --- |
| Super admin | `admin@govconnect.test` | `/admin/login` |
| Office admin (Tenali) | `tenali.admin@govconnect.test` | `/admin/login` |
| Citizen | `citizen@govconnect.test` | `/citizen/login` |
| Officers | Employee ID `DEMO-001` … `DEMO-009` | `/officer/login` |

Running it again resets the demo data. `npm run seed:demo -- --remove` deletes it. Your real offices, officers and admins are never touched.

> Demo accounts share a published password. **Never run this on a live server.**

### Step 4 — Start the backend

```bash
npm run dev
```

You should see:

```
✅ MongoDB Connected: ...
🚀 Server running on port 5000
```

Leave this terminal open.

### Step 5 — Set up and start the frontend (the website)

Open a **second terminal**:

```bash
cd real-time-gov/frontend
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run dev
```

Open **http://localhost:5173** in your browser. 🎉

---

## 5. Your first walkthrough (try every role)

Follow these steps once and you will have seen the whole system working.

1. **Sign in as admin.** Go to `/admin/login` and use the email and password from Step 3.
2. **Add an office.** Open *Offices* and click *Add office*. Fill in the required fields (marked `*`).
   - Click **Use my current location** to fill in the GPS coordinates. **Without GPS, officers cannot check in.**
3. **Invite an officer.** Open *Officers* and click *Invite officer*.
   - If email is not configured (normal on your own computer), the app shows a **setup link** on screen. Copy it.
4. **Activate the officer.** Open the setup link, choose a password, and note the **Employee ID**.
5. **Check in as the officer.** Go to `/officer/login` and complete the check-in form.
   - You must be within 100 m of the office's GPS point. While testing at home, set the office's GPS to your current location in step 2.
6. **Watch it live as a citizen.** In another browser (or a private window), register at `/citizen/register` and open the office.
   - Change the officer's status in the first window. The citizen's board updates within a second.

---

## 6. Configuration (environment variables)

### Backend — `backend/.env`

| Variable | Required | Default | What it does |
| --- | :---: | --- | --- |
| `MONGO_URI` | ✅ | — | MongoDB connection string |
| `JWT_SECRET` | ✅ | — | Secret used to sign login sessions. **At least 32 characters** |
| `PORT` | | `5000` | Port the API listens on |
| `NODE_ENV` | | `development` | Set to `production` on a live server (hides error details, requires email) |
| `FRONTEND_URL` | | `http://localhost:5173` | Allowed website address(es), comma-separated. The first one is used in invitation emails |
| `EMAIL_USER` | | — | Gmail address used to send officer invitations |
| `EMAIL_PASS` | | — | A Gmail **App Password** (not your normal password) |
| `GEOFENCE_RADIUS_M` | | `100` | How close (in metres) an officer must be to the office to check in |
| `REPORT_RADIUS_M` | | `300` | How close (in metres) a citizen must be to the office to report an absent officer |
| `TRUST_PROXY` | | `0` | Set to `1` when running behind one reverse proxy (Render, Nginx, etc.) so rate limiting sees real visitor IPs |
| `SEED_ADMIN_EMAIL` | | `admin@gov.in` | Used only by `npm run seed` |
| `SEED_ADMIN_PASSWORD` | | random | Used only by `npm run seed` |
| `DEMO_PASSWORD` | | `Demo@2026` | Password for every account made by `npm run seed:demo` |
| `DNS_SERVERS` | | — | e.g. `8.8.8.8,1.1.1.1`. Set this if the server fails with `querySrv ECONNREFUSED` |

> **No email set up?** In development, invitation links are shown in the admin screen and printed in the server console instead of being emailed. In production (`NODE_ENV=production`), email is required.

### Frontend — `frontend/.env`

| Variable | Required | Default | What it does |
| --- | :---: | --- | --- |
| `VITE_API_URL` | | `http://localhost:5000/api` | Where the website finds the API |
| `VITE_MAP_TILE_URL` | | OpenStreetMap | Map tile server for the citizen *Map* view |
| `VITE_MAP_TILE_ATTRIBUTION` | | OpenStreetMap credit | Credit line shown on the map |

---

## 7. Project structure

```
real-time-gov/
├── backend/                      The API server
│   ├── server.js                 Entry point: security, routes, real-time sockets
│   ├── seedAdmin.js              Creates the first super admin
│   ├── seedDemo.js               Loads demo offices, officers and accounts
│   ├── config/                   Environment validation, database connection
│   ├── models/                   Data shapes: Admin, Citizen, Officer, Office, AttendanceLog
│   ├── controllers/              The logic behind each endpoint
│   ├── routes/                   URL → controller mapping, with access rules
│   ├── middleware/               Login checks, role checks, rate limits, error handling
│   └── utils/                    Validation, passwords, tokens, email, auto check-out job
│
└── frontend/                     The website
    └── src/
        ├── App.jsx               All pages and who is allowed to see them
        ├── pages/
        │   ├── LandingPage.jsx   Public front page with a live office board
        │   ├── citizen/          Citizen sign-in, sign-up and dashboard
        │   ├── officer/          Officer sign-in, activation, duty card, history, ID card
        │   └── admin/            Admin sign-in and the admin console pages
        ├── components/
        │   ├── ui/               Reusable building blocks: buttons, fields, cards, modals
        │   ├── layout/           Header, sign-in page layout, logo and seal
        │   ├── citizen/          Flowchart and map views
        │   └── shared/           Change-password form
        ├── context/              Login session (auto sign-out on expiry, multi-tab sync)
        ├── services/             API client and live-update (socket) connection
        └── lib/                  Formatting helpers and the "near me" location hook
```

---

## 8. API reference

Every endpoint starts with `/api`. 🔒 means you must be signed in, so send `Authorization: Bearer <token>`.

### Public (no sign-in needed)

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/health` | Server and database status |
| GET | `/public/stats` | Platform totals (offices, officers, available now) |
| GET | `/public/locations` | Districts, states and office types for filters |
| GET | `/public/offices?q=&district=&type=` | Search offices, with live availability counts |
| GET | `/public/offices/:id` | One office with its live officer roster |

### Citizens — `/auth`

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/auth/register` | Create an account (signs you in) |
| POST | `/auth/login` | Sign in |
| GET | `/auth/me` 🔒 | Your profile and pinned offices |
| GET | `/auth/favorites` 🔒 | Pinned offices with details |
| PUT | `/auth/favorites/:officeId` 🔒 | Pin or unpin an office |
| PUT | `/auth/password` 🔒 | Change password |
| POST | `/auth/reports` 🔒 | Report an *Available* officer as not at the desk (`officerId`, `lat`, `lng`, optional `note`) |

### Officers — `/officers`

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/officers/login` | Sign in with Employee ID |
| POST | `/officers/set-password` | Activate an account from the invitation link |
| GET | `/officers/me` 🔒 | Profile and assigned office |
| GET | `/officers/attendance/today` 🔒 | Today's open shift, if any |
| GET | `/officers/attendance/history` 🔒 | Past shifts and totals |
| POST | `/officers/check-in` 🔒 | Check in (selfie + GPS, geofenced) |
| PUT | `/officers/status` 🔒 | Set Available / Field Duty / On Break |
| POST | `/officers/check-out` 🔒 | End the shift |
| PUT | `/officers/password` 🔒 | Change password |

### Administrators — `/admin`

| Method | Endpoint | Who | Purpose |
| --- | --- | --- | --- |
| POST | `/admin/login` | — | Sign in |
| GET | `/admin/me` 🔒 | any admin | Your account |
| PUT | `/admin/password` 🔒 | any admin | Change password |
| GET | `/admin/stats` 🔒 | any admin | Dashboard figures |
| GET / POST | `/admin/users` 🔒 | super admin | List / create admins |
| DELETE | `/admin/users/:id` 🔒 | super admin | Remove an admin |
| GET | `/admin/officers` 🔒 | any admin* | List and search officers |
| POST | `/admin/officers/invite` 🔒 | any admin* | Invite a new officer |
| POST | `/admin/officers/:id/resend-invite` 🔒 | any admin* | Send a fresh invitation |
| PUT / DELETE | `/admin/officers/:id` 🔒 | any admin* | Edit / remove an officer |
| GET | `/admin/attendance?date=&office=` 🔒 | any admin* | Attendance for a day |
| GET | `/admin/attendance/:id/photo` 🔒 | any admin* | Check-in selfie |
| GET | `/admin/reports?state=open` 🔒 | any admin* | Citizen "not at desk" reports (`open`, `confirmed`, `dismissed`, `all`) |
| PUT | `/admin/reports/:id` 🔒 | any admin* | Review a report (`state`: `confirmed` or `dismissed`, optional `reviewNote`) |
| GET | `/admin/offices` 🔒 | any admin* | List offices |
| POST | `/admin/offices` 🔒 | super admin | Create an office |
| PUT | `/admin/offices/:id` 🔒 | any admin* | Update an office |
| DELETE | `/admin/offices/:id` 🔒 | super admin | Delete an empty office |

\* Office admins only ever see and change **their own office**.

### Live updates (Socket.IO)

The website connects to the same server and joins a "room" for the office being viewed:

```js
socket.emit('office:join', officeId);       // start watching an office
socket.on('officer:status', (update) => {   // { officerId, officeId, status, statusNote, statusUpdatedAt }
  // update the board
});
socket.on('officer:reports', (update) => {  // { officerId, officeId, count, lastAt }
  // show or clear the "not at desk" warning
});
```

---

## 9. Security

| Area | How it is protected |
| --- | --- |
| **Passwords** | Hashed with bcrypt (cost 12). Minimum 8 characters with letters and numbers. Login timing is identical whether or not an account exists, so accounts can't be discovered by guessing |
| **Sessions** | Signed tokens, pinned to one algorithm. They expire after 8 hours for admins, 12 hours for officers and 7 days for citizens. The account is re-checked on **every** request, so deleted users lose access instantly |
| **Permissions** | Every route checks the user's role. Officers can only change their *own* status. Office admins are locked to their own office by the server |
| **Brute force** | Logins are limited to 10 failed attempts per 15 minutes. Sign-ups and invites, and the whole API, are rate-limited too |
| **Bad input** | Strict validation on every field. Database-injection attempts are rejected, search text is escaped, and only known fields can be updated |
| **Data exposure** | Password hashes, invite tokens and selfies are never sent unless explicitly needed. The public roster shows only names, designations and status |
| **Invitations** | Tokens are stored only as hashes, work once, and expire after 48 hours. Names in emails are escaped |
| **Transport** | Secure HTTP headers (helmet), a strict list of allowed websites (CORS) and request size limits |
| **Secrets** | `.env` files are never committed. The server won't start with a weak secret |

---

## 10. Design

The interface follows a calm, classic **"Civic Register"** style, built for trust rather than flash:

- **Colours:** forest and crop green on warm paper, with ink and brass accents.
- **Typography:** serif headings (Fraunces), clear body text (Public Sans) and a typewriter font for times and IDs.
- **Familiar public-office objects:** an official seal, railway-style departure boards for officer status, duty cards, muster rolls and ledger tables.
- **No decorative animation:** pages stay steady and professional, as a public service should.
- **Mobile-first:** every page works at 375 px wide with no sideways scrolling.

---

## 11. Deploying to production

1. **Database.** Use a managed MongoDB (for example Atlas) and restrict network access to your server.
2. **Backend.**
   - Set `NODE_ENV=production`, a strong `JWT_SECRET`, `FRONTEND_URL=https://your-site`, and the email settings.
   - Set `TRUST_PROXY=1` if the backend sits behind a proxy or load balancer.
   - Start it with `npm start`.
3. **Frontend.**
   - Set `VITE_API_URL=https://your-api/api`, then run `npm run build`.
   - Host the `frontend/dist` folder on any static host. Configure it to serve `index.html` for all routes.
4. **HTTPS.** Serve both the site and the API over HTTPS. Browsers allow camera and location access only on secure sites (and on `localhost`).
5. **Maps.** OpenStreetMap's free tiles are meant for light use. For a busy site, set `VITE_MAP_TILE_URL` to your own or a commercial tile provider.

---

## 12. Troubleshooting

| Problem | Fix |
| --- | --- |
| Server stops with *"JWT_SECRET must be at least 32 characters"* | Generate one with the command in Step 2 and put it in `backend/.env` |
| *"MongoDB Connection Error"* | Check `MONGO_URI`. On Atlas, allow your IP under *Network Access* |
| The website shows *"Cannot reach the server"* | Make sure the backend is running and `VITE_API_URL` points to it |
| *"Origin not allowed by CORS"* | Add your website's address to `FRONTEND_URL` in `backend/.env` |
| Officer check-in says *"X m away from the office"* | Stand closer, fix the office's GPS coordinates, or raise `GEOFENCE_RADIUS_M` |
| Officer check-in says *"Office GPS coordinates are not configured"* | Edit the office in the admin console and add its location |
| Camera or location doesn't work | Allow the permission in the browser. On a live site, HTTPS is required |
| Invitation emails don't arrive | Set `EMAIL_USER` and a Gmail App Password in `EMAIL_PASS`. In development, copy the link from the admin screen instead |
| *"Too many login attempts"* | Wait 15 minutes. This is the brute-force protection working |

---

## 13. Useful commands

| Where | Command | What it does |
| --- | --- | --- |
| `backend/` | `npm run dev` | Start the API with auto-restart on changes |
| `backend/` | `npm start` | Start the API (production) |
| `backend/` | `npm run seed` | Create the first super admin |
| `backend/` | `npm run seed:demo` | Load demo data (`-- --remove` to delete it) |
| `frontend/` | `npm run dev` | Start the website at http://localhost:5173 |
| `frontend/` | `npm run build` | Build the website for production into `dist/` |
| `frontend/` | `npm run preview` | Preview the production build locally |
| `frontend/` | `npm run lint` | Check the code for problems |

---

**Author:** [madhavmuktesh](https://github.com/madhavmuktesh)
