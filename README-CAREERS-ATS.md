# DukaanGrid Careers & Recruitment ATS – Integrated Update

This update extends the existing corporate React/Vite + Express/Mongoose application. It does not create a second website or authentication system.

## Implemented
- Public `/careers`, `/careers/:slug`, and `/careers/:slug/apply` pages.
- Published job listing and job detail APIs; draft/closed/archived jobs are not public.
- Founder-only job creation, editing, publish/close/reopen and archive controls.
- Candidate application form with PDF/DOC/DOCX resume upload (5 MB default), consent, generated application ID and saved profile data.
- Founder-only candidate list/profile, status updates, timeline, internal notes, recruiter assignment field, authorized resume download.
- Recruitment pipeline view and CSV export/reports.
- Interview scheduling, interviewer conflict check (one-hour window), completion and feedback notes.
- Offer creation and offer status workflow.
- SMTP email send endpoint with success/failure logs; no fake success when SMTP is not configured.
- Email template CRUD API.
- All ATS APIs use the existing Founder JWT authentication and founder role authorization.

## Install / run
1. Copy `server/.env.example` to `server/.env` and configure MongoDB, JWT, Founder credentials.
2. From `server`: `npm install` then `npm run dev`.
3. From `client`: `npm install` then `npm run dev`.
4. Open `http://localhost:5173/careers`; Founder login remains `/admin` and the new Career & Recruitment module appears in its sidebar.

New backend dependencies: `multer` and `nodemailer`. `npm install` updates the lockfile on your machine.

## SMTP setup
Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM`. Email sends are only reported successful after the SMTP server accepts the message. Provider acceptance is not a guarantee of inbox delivery. Candidate application acknowledgement is attempted only when SMTP is configured.

## Resume storage and production deployment
The default `RESUME_STORAGE_PATH=./private_uploads` is local private disk storage, not a scalable production file service. Keep it outside any static/public directory, back it up, restrict host access, and use persistent encrypted object storage for multi-instance production. Configure malware scanning and retention/deletion policies before accepting real candidate data. Resume downloads require Founder JWT authorization. Never expose `private_uploads` through static hosting.

## Important limitations / configuration still required
- No SMTP credentials were supplied, so outbound mail is not active until configured.
- Local private disk uploads work on a persistent single server; production should use private object storage and malware scanning.
- Calendar currently supports in-app interview scheduling; Google Calendar integration is not configured.
- Interview feedback form currently records interviewer notes/recommendation; detailed scorecard fields can be extended in the dashboard.
- Offer letters can be recorded as offer metadata, but a PDF offer-letter generator/upload workflow is not configured in this update.
- Email templates have CRUD API support; the admin UI currently provides direct email composition. Add template editor UI before treating templates as operational for HR.
- SMTP application acknowledgement is attempted; admin notification emails and delivery webhooks are not configured.
- Test with synthetic candidate data before public launch. Review privacy notice, retention policy and applicable law with qualified counsel.

## Database safety
New Mongoose collections are created automatically: `recruitmentjobs`, `jobapplications`, `recruitmentinterviews`, `recruitmentoffers`, `recruitmentemailtemplates`, `recruitmentemaillogs`. Existing corporate collections are not dropped or replaced.

## Founder Team & Company Profile Management

The Founder Console now includes **Team & company profile** in the left navigation.

### Company profile
- Update company name, tagline, description, official email, phone, WhatsApp number, website, office address and company logo URL.
- Update LinkedIn, Instagram, Facebook, X and YouTube profile URLs.
- Save & publish writes the `site` content document through the existing authenticated `/api/admin/content/site` endpoint.
- Published contact and social details appear in the public website footer; contact details also appear on the Contact page. The company name and logo URL appear in the public header.

### Team management
- Add, edit and remove team members.
- Manage name, designation, department, short bio, profile photo URL, LinkedIn URL, portfolio URL and display order.
- Toggle whether each member is published on the public About page.
- Team records use the existing `team` content document and `/api/admin/content/team` endpoint; no new database or authentication system is introduced.

Profile images are currently entered as hosted image URLs. Upload-based image management requires a configured private/public media-storage provider and is not included in this update.
