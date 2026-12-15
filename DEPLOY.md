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

## 4. First login (Neon Auth)
Login is Neon Auth (project `decaspire-studio`, public sign-up is off). Add users in Neon Console -> Auth -> Users (or `neon neon-auth user create --project-id gentle-breeze-24210843 --email you@example.com`), then use **Forgot password** on the login page to set a password. Add the live site URL under Auth -> Domains (`neon neon-auth domain add https://studio.yourdomain.com`) before using it.

## 5. Custom domain from Hostinger
Add the domain in Render -> Settings -> Custom Domains (e.g. `studio.yourdomain.com`). Render shows the DNS target. Then in Hostinger -> Domains -> DNS / Nameservers -> DNS records:
- Subdomain: **CNAME**, name `studio`, target `decaspire-studio-xxxx.onrender.com`.
- Root domain: **A** record to the IP Render shows (delete Hostinger's default parking A/AAAA records first).
Wait for Render to show the certificate as issued, then set `APP_URL` and `CORS_ORIGIN` to `https://studio.yourdomain.com` in Render's environment and redeploy.

## Free plan notes
- Sleeps after 15 min idle; the first load takes about a minute.
- Do not use Render's own Postgres on free: it is deleted after 30 days. Neon is used instead.
