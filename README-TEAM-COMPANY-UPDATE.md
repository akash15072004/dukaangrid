# DukaanGrid Team & Company Profile Update

## Added
- Founder Console navigation item: Team & company profile.
- Team member create, edit, remove and publish/unpublish controls.
- Team profile fields: name, designation, department, bio, photo URL, LinkedIn URL, portfolio URL and display order.
- Company profile editor for company name, tagline, description, official email, phone, WhatsApp, website, address, logo URL and standard social profiles (LinkedIn, Instagram, Facebook, X, YouTube).
- Public About page dynamically renders published team members.
- Public header/footer and Contact page read company details from the existing published `site` content record.
- Existing MongoDB content model, Founder authentication and admin content API reused; no database migration required.

## Files changed
- `client/src/App.tsx`
- `client/src/styles.css`
- `README-CAREERS-ATS.md`

## Setup
Extract this complete ZIP into a new folder. Keep your existing `server/.env` separately and do not overwrite it. Install dependencies in both `server` and `client` folders using `npm install`, then run each app using the scripts in the README.

## Notes
- Profile photos and company logo are URL fields, not file-upload controls.
- Social profile links are published in the site footer; company contact details appear in the footer and Contact page.
- TypeScript/JSX syntax transpilation checks passed. A full dependency-backed production build was not run in this environment because dependency installation timed out.
