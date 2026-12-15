# Deploying Decaspire Studio: Render (free) + Neon + Brevo, domain at Hostinger

One Render web service serves the API and the frontend. Data lives in Neon Postgres. Settings are in `render.yaml`.

## 1. Database (Neon)
1. At neon.com create a project (AWS Asia Pacific, Singapore).
2. Copy the **direct (non-pooled)** connection string (host has no `-pooler`), ending in `?sslmode=require`.
   No tables to create: the app runs `prisma migrate deploy` on every start.
   Use a separate Neon project/database from Commission Tracker.

## 2. Email (Brevo)
Render's free plan blocks SMTP, so email goes through Brevo's HTTPS API (about 300/day free).
1. brevo.com -> Senders -> add and verify the sender address.
2. SMTP & API -> API Keys -> create a key (starts with `xkeysib-`).

## 3. Render
1. render.com -> connect GitHub -> **New -> Blueprint** -> pick `teamdecaspire-lgtm/DecaSpire`.
2. Fill the prompts: `DATABASE_URL` (Neon), `BREVO_API_KEY`, `SMTP_FROM` (e.g. `Decaspire <you@yourdomain.com>`).
   `ARTIST_PORTFOLIO_API_URL` = the public URL of the Artz by Gayathiri backend (localhost will NOT work from Render); `ARTIST_PORTFOLIO_STUDIO_KEY` = its studio key. Leave blank until that app is hosted.
3. Deploy. It goes live at `https://decaspire-studio-xxxx.onrender.com`. Check `/health`.

## 4. First login
The hosted database is empty and has no sign-up. Create the first user from your PC, pointing at Neon:
```powershell
cd decaspire-studio\backend
$env:DATABASE_URL = "<Neon direct string>"; $env:JWT_ACCESS_SECRET = "x"
npm run seed:user -- --email you@example.com --name "Decaspire"
```
It prints a generated password once. Close the window afterwards so the string is not kept.

## 5. Custom domain from Hostinger
Add the domain in Render -> Settings -> Custom Domains (e.g. `studio.yourdomain.com`). Render shows the DNS target. Then in Hostinger -> Domains -> DNS / Nameservers -> DNS records:
- Subdomain: **CNAME**, name `studio`, target `decaspire-studio-xxxx.onrender.com`.
- Root domain: **A** record to the IP Render shows (delete Hostinger's default parking A/AAAA records first).
Wait for Render to show the certificate as issued, then set `APP_URL` and `CORS_ORIGIN` to `https://studio.yourdomain.com` in Render's environment and redeploy.

## Free plan notes
- Sleeps after 15 min idle; the first load takes about a minute.
- Do not use Render's own Postgres on free: it is deleted after 30 days. Neon is used instead.
