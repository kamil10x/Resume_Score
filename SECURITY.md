# Security audit

Audit of the backend (Express + MongoDB), the frontend (React + Firebase Auth)
and the Firebase project `resume-ai-scorer-2f685`, with the fixes applied.

Run the security and API tests with `cd backend && npm test` (31 tests, about
7 seconds, using an in-memory database and no paid API calls).

## Action needed from you

1. **Change the MongoDB password.** An old commit of `backend/conn.js` contains
   the database username and password, and the repository is public. Anyone can
   still read it in the git history. In MongoDB Atlas, open Database Access and
   edit the user's password, then update `MONGODB_URI` on Render and in
   `backend/.env`. Deleting the commit isn't enough, because copies and forks
   may exist.
2. **Restrict the Firebase web API key** (optional). In Google Cloud Console,
   open APIs & Services, then Credentials, and limit the key to your Vercel
   domain and `localhost`. The key is public by design, but this stops other
   sites from using your sign-in quota.
3. **Deploy the Firebase rules** (optional, defence in depth):
   `npx firebase-tools deploy --only firestore:rules,storage` from the repo
   root. Firestore and Storage aren't used today. The rules keep them locked
   if they're ever switched on.

## Findings and fixes

| # | Severity | Finding | Fix |
|---|----------|---------|-----|
| 1 | Critical | Database password committed to the public repo (old `conn.js`). | Removed from code; read from `MONGODB_URI`. **The password must still be changed** (see above). |
| 2 | Critical | Old API trusted the email and name sent in the request body, so anyone could act as any user, including the admin. | Every route verifies a Firebase ID token on the server. Identity comes only from the verified token. |
| 3 | High | No rate limits, so one person could run up the Cohere bill or flood the server. | Resume checks: 15 per user per hour. Failed sign-ins: 20 per IP per 15 min (successful ones don't count, so a shared campus network isn't locked out). All API calls: 300 per IP per 15 min. |
| 4 | High | Admin pages trusted the role saved in the browser, which can be edited in DevTools. | The admin API checks the role in the database on every request. The frontend now asks the server (`/api/user/me`) before it shows the Admin link or page. |
| 5 | High | 11 vulnerable dependencies (critical: `mongodb`, `proxy-addr`, `websocket-driver`; high: `multer`, `axios`, `react-router`, `body-parser`, `@grpc/grpc-js`, …). | All upgraded. `npm audit` reports 0 vulnerabilities in both apps. |
| 6 | Medium | Any sign-in method Firebase allowed would be accepted, and unverified emails too. | Only Google sign-in with a verified email is accepted. |
| 7 | Medium | NoSQL injection: query operators such as `{"$ne": null}` in input could reach database filters. | Mongoose `sanitizeFilter` is on globally. All input is type-checked as a string. |
| 8 | Medium | Uploads were trusted by the browser-sent file type. | The file must start with the real PDF signature. Size is capped at 5 MB, with one file, two fields and short field names. File names are cleaned of paths and control characters. Files are read in memory and never stored. |
| 9 | Medium | Prompt injection: text in a resume could tell the AI to return a perfect score. | Resume and job text are fenced in tags, and the prompt tells the model to treat them as data only. The score is clamped to 0–100. |
| 10 | Medium | Missing security headers on the API and the site. | API: `helmet` (HSTS, nosniff, frame denial, no `X-Powered-By`). Site (`vercel.json`): nosniff, `X-Frame-Options: DENY`, referrer and permissions policies, and a Content-Security-Policy in report-only mode. |
| 11 | Low | CORS allowed any method and header. | Only the listed origins, `GET`/`POST`, and the `Authorization` and `Content-Type` headers. |
| 12 | Low | Error responses could include internal error text. | A central handler returns only generic messages. Details go to the server log. |
| 13 | Low | Behind Render's proxy, every client looked like the same IP, or the IP could be spoofed. | `trust proxy` is set to exactly one hop on Render and none elsewhere. |
| 14 | Low | No length limits on stored fields. | Limits on every string field, and a 20 KB cap on JSON bodies. |

## Row-level security

The app stores its data in MongoDB, not Firebase, so row-level security is
enforced in the backend at the database-model layer
(`backend/utils/rowLevelSecurity.js`):

- Every read, update or delete on resumes must filter by one owner id
  (`user`). Otherwise the query is refused with an error before it reaches
  the database. Operator filters such as `{ user: { $ne: null } }` are refused
  too.
- The owner is always set from the verified session and can't be changed
  afterwards (`immutable`). A user can't save or read checks under another
  account.
- The only code allowed to read all rows is the admin endpoint, after
  `requireAdmin` has passed. It opts in with `.setOptions({ rlsBypass: true })`.
  Run `git grep rlsBypass` to list every place that can read all rows.

## Firebase

Live check on this project: Firestore returns `PERMISSION_DENIED`. Cloud
Storage and the Realtime Database aren't created. Nothing is publicly
readable.

`firebase/firestore.rules`, `firebase/storage.rules` and
`firebase/database.rules.json` deny all reads and writes, so they stay locked
if these services are switched on later. Sign-in keeps working, because
Firebase Auth doesn't use these rules.

## Not covered

- The Content-Security-Policy is report-only, so it can't break Google
  sign-in. Switch it to enforcing (`Content-Security-Policy`) after a week with
  no violations in the browser console.
- Rate-limit counters live in memory. They reset when the server restarts and
  aren't shared if you run more than one instance. That's fine for a single
  Render instance; use a Redis store if you scale out.
