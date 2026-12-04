# Deployment

Live: <https://urbannest-five.vercel.app> (Vercel, from `main`). Database: a hosted Supabase
project. Both on free plans.

## Order for a release

1. `npm run check` on the branch.
2. If there are new migrations: `npx supabase db push --remote --dry-run`, review, then run
   without `--dry-run`. Apply them **before** the code that needs them.
3. `npm run db:verify`.
4. Open a pull request, review, merge. Vercel deploys `main`.
5. Check the live site (list below).

Never run `supabase db reset --remote`: it erases the hosted database.

## New project, from scratch

1. Create a Supabase project, then link it and push the migrations ([database.md](database.md)).
2. `npm run db:seed` and `npm run db:verify`.
3. Turn public sign-up off and run `npm run admin:create` ([admin.md](admin.md)).
4. Import the GitHub repository into Vercel (framework: Next.js, production branch: `main`).
5. Add the variables below, then deploy. `vercel.json` sets the region to Tokyo.

## Vercel variables

Set for **Production** only, so preview builds cannot reach the real database or services.
Values are never committed.

| Variable | Needed for | Secret |
| --- | --- | --- |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | The site | No |
| `SUPABASE_SECRET_KEY` | Tester enquiries, retries, AI limits | Yes |
| `ENQUIRY_ACCESS_CODE` | Saving tester enquiries | Yes |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Alerts | Yes |
| `TELEGRAM_NOTIFICATIONS_ENABLED` | `true` to send | No |
| `NOTIFICATION_RETRY_SECRET` | Optional retry endpoint | Yes |
| `GEMINI_API_KEY` | Concierge AI | Yes |
| `CONCIERGE_AI_MODE` | `off`, `tester` or `public` | No |
| `CONCIERGE_DAILY_BUDGET` | Public AI requests per day | No |
| `SITE_URL` | Only if the public address changes | No |

Other concierge settings have defaults: [concierge.md](concierge.md#gemini-configuration).
Preview builds without database variables show error states; that is expected.

## After deploying

- Home, listings, a property page, the demo dashboard and sign-in load.
- `/sitemap.xml` and `/robots.txt` load; a response has `content-security-policy`.
- Sign in at `/admin`; the dashboard shows real records.
- The chat offers AI (if switched on), and basic search works if you decline.
- Vercel → Logs shows no repeated errors.
- Google AI Studio still shows the project on the **free tier**.

## Rolling back

In Vercel, open **Deployments**, choose the last good one and use **Instant Rollback**. To turn
AI off, set `CONCIERGE_AI_MODE=off` and redeploy. Database migrations are not rolled back; the
ones so far are additive apart from a rename noted in [database.md](database.md).
