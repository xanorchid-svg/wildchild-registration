# Wild Child Teachers

Console for Wild Child Nosara teachers: attendance, weekly schedule, menu and duties, absences, messages. Vercel project `wildchild-teachers`.

- `public/` the site (no build step), `api/do.js` one endpoint, `lib/` storage, kids' list, Harmony sign-ups, starting content.
- Data lives in the project's own private Vercel Blob store (`live/`): `staff.json`, `shared.json` (added children, absences, menu, notes), `weeks/<monday>.json` (schedule, duties, attendance), `messages/`, `inbox/`.
- The kids' list comes from Lili's console, `GET /api/roster` (source copy in `console/roster.js`, deployed in the `wildchild-console` project).
- Env: `SESSION_SECRET`, `TEAM_PASSWORD_HASH` (`salt:scrypt`, the starting team password; changing it on the Team page replaces it), `ROSTER_URL`, `ROSTER_KEY`, `HARMONY_COPY` (saved copy of Saturday sign-ups), `WIX_API_KEY` (optional: live Saturday sign-ups).
- Local test: `DATA_DIR=/tmp/x node t/server.mjs` uses made-up names.
- Never put children's or families' information in this repository: it is public.
