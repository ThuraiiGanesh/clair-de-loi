# Opportunities portal

Short-term placements for students. The age range (15 to 19 by default) is set in Admin → Site content.

| Page | Address |
|---|---|
| Browse, search and filter | `#/opportunities` |
| Match (interested / not for you) | `#/opportunities/match` |
| Saved listings | `#/opportunities/saved` |
| Organisations submit a listing | `#/opportunities/submit` |
| Approval queue (staff) | `#/admin/opportunities` |
| Site text, age range and pictures (staff) | `#/admin/content` |

Code: `js/opportunities.js`, `styles/opportunities.css`, `opportunities.py` (API). The `opportunities`
table is created automatically by `init_db.py` on the next deploy.

## Email alerts to clairdeloisingapore@gmail.com

New submissions are saved and appear in Admin → Opportunities whether or not email is set up.
To also get an email for each submission, and to email organisations when a listing is approved,
sent back for changes or rejected:

1. Sign in to the clairdeloisingapore@gmail.com Google account and turn on 2-Step Verification.
2. Create an App password (Google Account → Security → App passwords). Copy the 16 characters.
3. In Vercel → this project → Settings → Environment Variables, add:
   - `MAIL_USERNAME` = `clairdeloisingapore@gmail.com`
   - `MAIL_APP_PASSWORD` = the 16-character app password
   - optional `ADMIN_EMAIL` (where alerts go; defaults to clairdeloisingapore@gmail.com)
   - optional `SITE_URL` (defaults to https://clair-de-loi-sg.vercel.app)
4. Redeploy.

## How a listing moves

`pending` (submitted) → **Approve and publish** → `published`
`pending` → **Request changes** (with a note, emailed to the organisation) → `changes_requested`
`pending` → **Reject** (optional note) → `rejected`

Published listings stay visible until 30 days after their deadline (shown as closed after the
deadline passes). Staff can also add a listing directly with **+ Add opportunity**.

UEN numbers are checked for format only (e.g. `201912345K`, `53412345X`, `T16SS0123A`). Confirm
the entity on BizFile before approving: the listing then shows "UEN verified" to students.

## Chatbot

The assistant's instructions now live on the server (`CHAT_SYSTEM_PROMPT` in `app.py`), so
`/api/chat` can no longer be used as an open Gemini proxy with any prompt. The browser only sends
the conversation plus a short summary of the site's articles and open opportunities.

## What organisations fill in

UEN, contact details, title, type (or "Other"), duration (fixed, range or ongoing), deadline,
application link, optional link to their own posting, area of interest, location, ages, hours,
allowance, number of places, a one-line summary, tasks (one per line), up to two photo links
(https only) and a description of at least 150 words. Staff can also tick **Featured** to show a
listing in the red banner on the Cards view.

## Site content (Admin → Site content)

Admins and editors (not writers) can change, without code:

- **Age range** — used by the "My age" filter, the organisation form, the server check on new
  submissions, the chatbot and any text containing `{ages}` ("15 to 19") or `{ages_dash}` ("15–19").
- **Opportunities page text** — heading, introduction, search hint, the "looking for interns?" box
  and the organisation form heading.
- **Intern guidelines** — the five guidelines, the note heading and the disclaimer (also used for
  the checklist students tick before applying).
- **Homepage text** — the big title, the five bracket words, the desk line (`*word*` = handwriting),
  section headings, and each tab's name, description, "Contains" and "For".
- **Pictures** — the homepage gavel (also the particle effect), the desk photograph (the Index
  discs) and the 14 stickers. JPEG, PNG or WebP up to 2 MB; "Use original" restores the first one.

Text is stored in the `site_settings` table and pictures in `site_images` (Vercel's disk is
read-only). Both are created automatically by `init_db.py`. An empty field falls back to the
default written in `js/content.js`.
