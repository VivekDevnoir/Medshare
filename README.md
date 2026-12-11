# MedShare

**Share health. Save lives.**

MedShare is a full-stack medicine-redistribution platform that moves **surplus, in-date medicine** to verified **NGOs, government hospitals and patients** — before expiry, never after. It combines a live inventory, free patient requests, consented patient-record tracking, volunteer coordination, rewards and free doctor consultations in one modern web app.

> A working demo of the product, built with **React + Vite**, **Node.js/Express**, **MySQL** and **JWT** authentication.

---

## Features

| Area | What it does |
| --- | --- |
| **Medicine inventory** | Searchable, filterable live stock with batch, shelf life, donor, storage and destination details. |
| **Donate medicine** | Two-minute donation form with the **90-day shelf-life rule**, pharmacist verification note and instant reward points. |
| **Request medicine** | Free patient requests with stock reservation, urgency, delivery mode and a live status timeline. |
| **Patient records** | Consent-first care records: medicines, refill dates, adherence, assigned volunteer, dose logging. |
| **Volunteers** | Directory, leaderboard, role descriptions and one-click registration (+40 points). |
| **Rewards** | Points wallet, five tiers, badges, reward catalog, and a full points ledger. |
| **Consultations** | Panel of verified doctors, live slots, video/phone/in-person booking and cancellations. |
| **Accounts** | JWT login/registration with role selection, plus a personal dashboard. |

### Safety rules baked into the backend

- Donations with **fewer than 90 days** of shelf life are rejected.
- Medicine is **never sold** — there is no price field anywhere.
- Prescription-only medicine requires pharmacist verification before dispatch.
- Requests **reserve stock atomically** inside a DB transaction (`SELECT … FOR UPDATE`).
- JWT is sent as `Authorization: Bearer <token>`; patient records are scoped to their owner unless the user is an admin.

---

## Tech stack

- **Frontend:** React 18, Vite 6, React Router 6, hand-written CSS design system (no UI framework)
- **Backend:** Node.js 20+, Express 4, `mysql2` (raw SQL, no ORM), `bcryptjs`, `jsonwebtoken`, `cors`, `morgan`
- **Database:** MySQL 8 (or MariaDB 10.6+), utf8mb4
- **Auth:** JWT (7-day expiry) + bcrypt password hashing

---

## Project structure

```
medshare-app/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── components/      # Layout, medicine cards/modal
│   │   ├── pages/           # Home, Medicines, Donate, Request, Patients,
│   │   │                    # Volunteers, Rewards, Consultation, Login, Account
│   │   ├── api.js           # fetch wrapper + token storage
│   │   ├── auth.jsx         # AuthProvider / useAuth
│   │   ├── ui.jsx           # icons, modal, toasts, ring, helpers
│   │   └── styles.css       # full design system
│   └── vite.config.js       # dev proxy /api → localhost:4000
├── server/
│   ├── sql/schema.sql       # MySQL schema (safe to re-run)
│   ├── scripts/
│   │   ├── setup-db.js      # create DB, run schema, seed
│   │   └── seed.js          # demo users, stock, patients, rewards
│   └── src/
│       ├── index.js         # Express app + static hosting
│       ├── db.js            # pool, query, transaction
│       ├── auth.js          # JWT middleware
│       ├── wallet.js        # points, tiers, badges
│       └── routes/          # auth, medicines, requests, patients,
│                            # volunteers, rewards, consultations, stats
├── docker-compose.yml       # MySQL 8.4 for local development
└── README.md
```

---

## Quick start

**Prerequisites:** Node.js 20+ and either Docker Desktop or a local MySQL 8 / MariaDB server.

### 1. Start MySQL

With Docker (recommended if you don't have MySQL installed):

```bash
cd medshare-app
docker compose up -d
```

This starts MySQL on `localhost:3306` with database `medshare`, user `medshare`, password `medshare` (root password `root`).

<details>
<summary>Without Docker — installed MySQL / MariaDB</summary>

Create the database and a dedicated user, then point `server/.env` at your own credentials:

```sql
CREATE DATABASE medshare CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'medshare'@'localhost' IDENTIFIED BY 'medshare';
GRANT ALL PRIVILEGES ON medshare.* TO 'medshare'@'localhost';
FLUSH PRIVILEGES;
```

```env
DB_USER=medshare
DB_PASSWORD=medshare
```

If you use the `root` account instead, set `DB_USER=root` and `DB_PASSWORD=your-root-password`.

</details>

<details>
<summary>Windows — portable MariaDB, no installation</summary>

This is handy when Docker and a system MySQL are both unavailable. It runs MariaDB from a folder.

```powershell
# 1. Download and extract MariaDB 11.4 (about 90 MB)
$root = "$env:LOCALAPPDATA\MedShare\mariadb"
New-Item -ItemType Directory -Force -Path $root | Out-Null
curl.exe -L -o "$root\mariadb.zip" "https://archive.mariadb.org/mariadb-11.4.8/winx64-packages/mariadb-11.4.8-winx64.zip"
tar -xf "$root\mariadb.zip" -C $root
$bin = "$root\mariadb-11.4.8-winx64\bin"

# 2. Initialise a data directory (root password: root)
& "$bin\mariadb-install-db.exe" -d "$root\data" -p root -P 3306

# 3. Start the server (leave this window open)
& "$bin\mariadbd.exe" --datadir="$root\data" --port=3306 --console

# 4. In a second terminal, create the app database and user
& "$bin\mysql.exe" -u root -proot --host=127.0.0.1 -e "
  CREATE DATABASE IF NOT EXISTS medshare CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
  CREATE USER IF NOT EXISTS 'medshare'@'localhost' IDENTIFIED BY 'medshare';
  CREATE USER IF NOT EXISTS 'medshare'@'127.0.0.1' IDENTIFIED BY 'medshare';
  GRANT ALL PRIVILEGES ON medshare.* TO 'medshare'@'localhost';
  GRANT ALL PRIVILEGES ON medshare.* TO 'medshare'@'127.0.0.1';
  FLUSH PRIVILEGES;"
```

The default `server/.env` already uses `medshare` / `medshare` on `127.0.0.1:3306`, so you can run `npm run db:setup` next.

</details>

### 2. Configure and set up the API

```bash
cd server
copy .env.example .env        # Windows
# cp .env.example .env        # macOS / Linux
npm install
npm run db:setup              # creates DB, runs schema.sql, seeds demo data
```

`db:setup` is idempotent — it creates tables if missing and only seeds when the database is empty. To wipe and reseed:

```bash
npm run db:reset
```

### 3. Run the API

```bash
npm run dev                   # http://localhost:4000/api/health
```

### 4. Run the frontend

In a second terminal:

```bash
cd client
npm install
npm run dev                   # http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:4000`, so no CORS setup is needed in development.

---

## Demo accounts

Password for all demo accounts: **`demo1234`**

| Email | Role | What to explore |
| --- | --- | --- |
| `demo@medshare.org` | admin | Full patient, request and appointment view; 640 points and badges |
| `donor@medshare.org` | donor | Donor wallet, donation flow |
| `volunteer@medshare.org` | volunteer | Volunteer profile and shifts |
| `ngo@medshare.org` | NGO partner | Partner perspective |

The login page has one-tap buttons that fill these credentials for you.

---

## Production build (single server)

The API serves the compiled React app when `client/dist` exists.

```bash
cd client
npm run build                 # outputs client/dist

cd ../server
NODE_ENV=production npm start # serves API + SPA on http://localhost:4000
```

Before deploying:

- Set a strong `JWT_SECRET`.
- Set `CLIENT_ORIGIN` to your deployed origin.
- Use a dedicated MySQL user (not `root`).
- Put the app behind HTTPS.

---

## API overview

Base URL: `/api`

**Public**

```
GET    /health                    Service + DB health
GET    /medicines                 ?q=&category=&sort=expiry|newest|name|quantity
GET    /medicines/:id             Medicine detail
GET    /medicines/meta/destinations   Allowed destinations / 90-day rule
GET    /volunteers                Directory + leaderboard
GET    /consultations/doctors     Doctor panel, slots, modes
GET    /stats                     Network-wide counters
```

**Authenticated** (`Authorization: Bearer <token>`)

```
GET    /auth/me                   Current user + wallet
POST   /medicines                 Create donation (≥90 days shelf life, awards points)
GET    /requests                  My requests (admins see all)
POST   /requests                  Reserve stock + create request
GET    /patients                  My patient records (admins see all)
POST   /patients                  Create a record
PATCH  /patients/:id              Update a record
POST   /patients/:id/log-dose     Log a dose (+2 pts)
DELETE /patients/:id              Delete a record
POST   /volunteers                Register as a volunteer (+40 pts)
GET    /rewards                   Wallet, catalog, ledger, badges
POST   /rewards/redeem            Redeem a reward
GET    /consultations             My appointments
POST   /consultations             Book a slot (+25 pts)
PATCH  /consultations/:id/cancel  Cancel an appointment
```

Errors return `{ "error": "message" }` with an appropriate HTTP status.

---

## Reward points

| Action | Points |
| --- | --- |
| Donate medicine | `min(200, max(25, round(quantity × 0.5)))` |
| Register as a volunteer | 40 |
| Book a consultation | 25 |
| Log a patient dose | 2 |

Tiers by lifetime points: **Seed** (0) → **Sprout** (250) → **Guardian** (750) → **Champion** (1,500) → **Legend** (3,000). Milestone badges are awarded automatically.

---

## Design notes

- Palette: deep emerald/teal with warm gold accents, soft mint surfaces.
- Typography: **Fraunces** (display serif) + **Inter** (UI sans).
- Fully responsive: sticky glass header, slide-in mobile navigation, stacked cards and forms.
- Accessible touches: focus rings, reduced-motion support, `aria` labels, semantic headings.
- No image assets required — all artwork is CSS + inline SVG, so the app works offline and loads instantly.

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `ECONNREFUSED` during `db:setup` | MySQL is not running. Start Docker or your local MySQL service. |
| `ER_ACCESS_DENIED_ERROR` | Wrong `DB_USER` / `DB_PASSWORD` in `server/.env`. |
| `Cannot reach the MedShare server` in the UI | Start the API (`cd server && npm run dev`) and check port 4000. |
| Empty inventory after setup | Run `npm run db:reset` in `server/` to reseed demo data. |
| MySQL container keeps restarting | Ensure port 3306 is free; stop any local MySQL service first. |

---

## License / disclaimer

This is a demonstration project for responsible medicine redistribution. It is not a medical service. Real-world redistribution requires licensed pharmacists, regulatory compliance and verified cold-chain logistics.
