# DukaanGrid Corporate Website + Careers & Recruitment ATS

Existing corporate website extended in-place with a recruitment module. Stack: React 18, TypeScript, Vite, Tailwind CSS, React Router, Node.js, Express, MongoDB/Mongoose, JWT and bcryptjs.

## Run locally
1. Install Node.js 20+ and MongoDB (local or Atlas).
2. In `server`, copy `.env.example` to `.env` and set `MONGODB_URI`, `JWT_SECRET` (32+ random characters), `FOUNDER_EMAIL`, and `FOUNDER_PASSWORD`.
3. From `server`: `npm install` then `npm run dev`.
4. In another terminal from `client`: `npm install` then `npm run dev`.
5. Open `http://localhost:5173`; Founder login: `/admin`; Careers: `/careers`.

## New recruitment module
See `README-CAREERS-ATS.md` for implemented routes, environment configuration, privacy/security considerations and outstanding production integrations.

Never commit `.env` or `private_uploads`. Resume files are served only through authenticated Founder API endpoints. Configure SMTP before relying on candidate/admin email notifications. Local disk storage is not suitable for multi-instance production without persistent private storage.

## Team profile photo uploads

The Founder Console supports JPG, PNG, WEBP and GIF team photos up to 3 MB. The backend serves uploaded photos from `/team-uploads` and returns an absolute URL so the Vite frontend does not mistakenly request the image from port 5173.

For local development, set this in `server/.env`:

```env
PUBLIC_API_URL=http://localhost:5001
TEAM_PHOTO_STORAGE_PATH=./team_uploads
```

Keep `team_uploads/` persistent and backed up. On a hosting provider with ephemeral local storage, configure a persistent disk or replace this local storage with object storage before production. When deployed, set `PUBLIC_API_URL` to the public HTTPS backend origin (for example, `https://api.your-domain.com`), not the frontend URL.


## Founder-managed Privacy Policy
The public footer includes Privacy Policy and Terms & Conditions links. Founder Console has a dedicated **Privacy Policy** section where an authorized administrator can save a draft or publish the policy. Published content is served from the existing `legal` content record and displayed at `/privacy`; the existing Terms & Conditions content remains intact. Review the policy against the actual business practices and applicable law before publishing.
