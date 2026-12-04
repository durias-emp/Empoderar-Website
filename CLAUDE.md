# CLAUDE.md — working rules for the EmpoderarSV website

Static site (plain HTML, no build step) plus one Vercel function for the contact form.

## Pages
- `index.html`: homepage, Spanish and English (ESP / ENG buttons)
- `privacidad/index.html`: privacy notice (`/privacy` redirects here, `vercel.json`)
- The transport page was removed on 2026-12-03; `/transportation` redirects to the homepage (`vercel.json`)
- `api/contact.js`: the "Solicitar reunión" form, sends email through Google Workspace (nodemailer)

## Preview
`npx serve -l 3001 .` from this folder, then http://localhost:3001. Check every change in the preview before committing.

## Publishing
- GitHub repository `durias-emp/Empoderar-Website` is **public**: never commit passwords, keys, `.env*` or `.vercel/`.
- Vercel project `empoderar-website` (team `durias-6792s-projects`) deploys `main` automatically to https://www.empoderarsv.com. A push to `main` is live within minutes.
- Commit freely; **push only when the owner says so**. After a push, check the deploy result: `gh api repos/durias-emp/Empoderar-Website/commits/<sha>/status`.
- Never force-push.

## Contact form settings (Vercel, Production)
`SMTP_USER` (the sending Google Workspace account), `SMTP_PASS` (an app password for it), optional `CONTACT_TO` (defaults to hola@empoderarsv.com). Without the first two the form cannot send. The owner enters these in the Vercel dashboard; never type, print or store their values.

## Style
- Font: Montserrat, served from `fonts/`.
- Hero and card videos live in `video/` (AV1 plus H.264 fallback).
- Keep the Spanish and English texts in step: every visible change goes in both languages.
