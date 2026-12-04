# CarePoint Clinic: appointment system (v2)

Patients book visits with doctors. Doctors manage their schedule and visit notes. Admins run the clinic.

- **Backend:** ASP.NET Core 8 Web API (`Clinic.Api`), Entity Framework Core, PostgreSQL
- **Frontend:** Angular 18 (`clinic-frontend`)
- **Tests:** xUnit integration tests (`Clinic.Tests`)

## What is real in this version

| Area | What it does |
| --- | --- |
| Database | PostgreSQL with EF Core migrations (applied on start). Locally it falls back to an in-memory database. |
| Accounts | Register / sign in with JWT tokens (8 hours). Passwords hashed with BCrypt. Password rules, change password, account lockout after 5 wrong tries (15 min), rate limit on login/register. |
| Roles | **Patient** (book, see and cancel own visits), **Doctor** (own schedule, complete visits with notes), **Admin** (everything below). The API enforces roles; the UI only hides what you cannot use. |
| Booking rules | Doctor working days and time slots, no past times, max 90 days ahead, double booking blocked by a database unique index (two people cannot take the same slot), patients cancel online up to 2 hours before. Book for a family member from the same account. |
| Admin | Add / edit / deactivate doctors (fee, clinic, days, slots, optional doctor login), add / edit clinics, block / unblock users, dashboard with revenue estimate, audit trail, message log. |
| Notifications | Booking confirmation, cancellation and a day-before reminder. **Email** (SMTP) and **SMS + WhatsApp** (Twilio) send only after you add those accounts (see `DEPLOY.md`). Until then every message is saved in the Activity log as "Not configured" and nothing is sent. |
| Privacy and security | HTTPS (on Render/Vercel), role-based access, doctors see only their own patients, audit log, security headers, no stack traces in errors, privacy policy and terms pages (templates, see below). |
| Operations | `/health` endpoint, Dockerfile, Render Blueprint, 14 automated tests. |

## What is NOT done (needs your decision or accounts)

- **Online payment.** Fees are shown and paid at the clinic. Adding Paymob/Fawry needs a merchant account and keys.
- **Email / SMS / WhatsApp sending.** Code is ready, needs SMTP or Twilio credentials. WhatsApp business messaging also needs Twilio's WhatsApp approval and message templates for real patients.
- **Privacy policy and terms.** They are templates with `[bracketed]` gaps. A lawyer must review them before real patient data is stored (Egypt Personal Data Protection Law 151/2020).
- **Forgot password by email**, two-factor sign-in, Arabic / right-to-left interface, doctor reviews (the ratings in the demo data are sample values), file uploads, medical records beyond visit notes.
- **Free hosting limits.** Render's free web service sleeps when idle (first request is slow, the hourly reminder job only runs while it is awake) and its free database is for demos, not for real patient data. Use paid plans and backups for a real clinic.

## Demo logins (sample data only)

| Role | Email | Password |
| --- | --- | --- |
| Patient | patient@carepoint.demo | Demo#12345 |
| Doctor | doctor@carepoint.demo | Demo#12345 |
| Admin | admin@carepoint.demo | Demo#12345 |

For a real launch: set `SEED_DEMO=false`, set `ADMIN_EMAIL` and `ADMIN_PASSWORD`, set `demoLogins: false` in `clinic-frontend/src/environments/environment.prod.ts`.

## Run it locally

You need the [.NET 8 SDK](https://dotnet.microsoft.com/download) and [Node.js 20+](https://nodejs.org).

```bash
# Backend: http://localhost:5080 (API docs at /swagger in development)
cd Clinic.Api
dotnet run --urls http://localhost:5080

# Frontend: http://localhost:4200
cd clinic-frontend
npm install
npx ng serve

# Tests
dotnet test Clinic.Tests
# against a real PostgreSQL:  TEST_DATABASE_URL=postgresql://user:pw@localhost:5432/carepoint_test dotnet test Clinic.Tests
```

## Configuration (environment variables on the backend)

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection URL (Render sets it). Empty = in-memory. |
| `JWT_KEY` | Token signing key, 32+ characters. Required in production (Render generates it). |
| `SEED_DEMO` | `true` loads sample data and demo logins. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Creates the first admin if none exists. |
| `FRONTEND_URL` | Only if the browser calls the API directly (not through the Vercel proxy). |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Email sending. |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_SMS_FROM`, `TWILIO_WHATSAPP_FROM` | SMS and WhatsApp sending. |
| `ENABLE_SWAGGER` | `true` exposes /swagger in production. Off by default. |

## API summary

Public: `GET /api/doctors`, `/api/doctors/departments`, `/api/doctors/{id}/booked-slots?date=`, `/api/clinics`, `/health`
Auth: `POST /api/auth/register`, `/api/auth/login`, `GET /api/auth/me`, `POST /api/auth/change-password`
Signed in: `GET/POST /api/appointments`, `POST /api/appointments/{id}/cancel`, `POST /api/appointments/{id}/complete` (doctor/admin), `GET /api/stats/dashboard`
Admin: `/api/admin/doctors`, `/api/admin/clinics`, `/api/admin/users`, `/api/admin/audit`, `/api/admin/notifications`
