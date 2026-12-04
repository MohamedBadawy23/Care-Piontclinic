# Deploy CarePoint v2 (demo)

Same three steps as before: GitHub, then Render (backend + database), then Vercel (frontend).

## 1. GitHub
Unzip the bundle on a computer. In your `Carepoint-clinic` repo choose **Add file > Upload files** and drag these in (drag the folders themselves):
`Clinic.Api`, `clinic-frontend`, `Clinic.Tests`, `render.yaml`, `README.md`, `DEPLOY.md`, `.gitignore`.
Replace files that already exist. Commit changes. Check the repo now shows the folders `Clinic.Api`, `clinic-frontend`, `Clinic.Tests` and the file `render.yaml` at the top.
(If the upload page does not take the `.gitignore` file because it starts with a dot, skip it.)

## 2. Render (backend + database)
1. render.com, sign in with GitHub.
2. **New + > Blueprint**, pick the repo. Render reads `render.yaml` and creates the API and the PostgreSQL database.
3. Optional settings it asks for (`sync: false`): leave `ADMIN_*`, `SMTP_*`, `TWILIO_*` empty for now. `JWT_KEY` is generated for you. `SEED_DEMO` is `true` so you get sample data.
4. Wait until the service is **Live**. Open `https://<your-service>.onrender.com/health`. It should say `Healthy`. Copy the full service URL.

## 3. Vercel (frontend)
1. Edit `clinic-frontend/vercel.json` in GitHub: replace the whole `https://PASTE-YOUR-FULL-RENDER-URL-HERE` with your Render service URL (it already ends in `.onrender.com`, do not add it twice). Keep `/api/:path*` after it. Leave the second rewrite alone.
2. vercel.com, sign in with GitHub, **Add New > Project**, pick the repo.
3. Set **Root Directory** to `clinic-frontend`. Framework: Angular. Build command `npm run build`. Output directory `dist/clinic-frontend/browser`.
4. Deploy, open the Vercel URL, and sign in with a demo login from the README.

## Turning on messages
- **Email:** in Render > carepoint-api > Environment add `SMTP_HOST`, `SMTP_PORT` (587), `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`. Any SMTP provider works (your domain's mail, Brevo, Mailgun, Gmail app password for tests).
- **SMS / WhatsApp:** make a Twilio account, add `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_SMS_FROM` (your Twilio number) and `TWILIO_WHATSAPP_FROM` (like `whatsapp:+14155238886` for the Twilio sandbox).
- Book a test appointment, then open **Admin > Activity log > Messages**. Status should be `Sent`. If it says `Failed`, the error is shown there.

## Before real patients
1. Set `SEED_DEMO` to `false`, set `ADMIN_EMAIL` and `ADMIN_PASSWORD`, and set `demoLogins: false` in `clinic-frontend/src/environments/environment.prod.ts`.
2. Move to paid Render plans (no sleeping, database backups) and use your own domain.
3. Fill in and legally review the Privacy Policy and Terms.
4. Decide on online payment and forgot-password email.
