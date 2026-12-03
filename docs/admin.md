# Administration dashboard

Two separate dashboards share the same screens:

| | `/admin` | `/demo/admin` |
| --- | --- | --- |
| Who | Signed-in administrators | Anyone |
| Data | The database | Fictional records generated in code |
| Changes | Yes | None: no actions are passed to the screens |
| Alerts | Retry available | Never contacts Telegram |

A unit test walks the demo's imports and fails if it can reach the database, a session, a Server Action or Telegram.

![Overview](screenshots/admin-overview.jpg)
![Sales pipeline](screenshots/admin-pipeline.jpg)
![Analytics](screenshots/admin-analytics.jpg)
![Mobile menu](screenshots/admin-mobile-menu.jpg)

Screenshots show the demo's fictional data.

## Interface design

The dashboard has its own design system, separate from the public site.

- **Scope:** everything is under the `.admin` class (`src/app/admin.css`), used only by `/admin` and `/demo/admin`. Inter is loaded there; the UrbanNest wordmark keeps its serif.
- **Tokens:** canvas `#F8FAF9`, card `#FFFFFF`, primary `#20513D`, soft `#E8F2EC`, text `#17221C`, secondary `#66736C`, border `#E4E9E6`, control outline `#8A978F`, plus success, warning, danger and info pairs.
- **Components:** `src/components/admin/` — `ui.tsx` (header, panel, stat, badge, table, empty state, pagination), `Filters`, `BarList`, `charts`, `InfoTip`, `RowMenu`, `Shell`.
- **Charts:** daily or monthly counts as bars (Recharts); category comparisons as labelled bar lists, readable without a chart library or a mouse.
- **Layout:** sidebar from 1024px, collapsible with tooltips and remembered; a drawer below that. Wide tables and the pipeline scroll inside their own boxes.

## Authentication and authorization

- Supabase Auth with email and password. The session is held in `httpOnly` cookies and used only on the server.
- An administrator needs **both** `app_metadata.role = "admin"` (settable only with the secret key) and an active row in `agent_profiles`. Deactivating the profile removes access at once.
- Three layers: `src/proxy.ts` turns away visitors without a session; every page, action and export calls the server-side check in `src/lib/admin/auth.ts`; Row Level Security repeats it in the database.
- Dashboard reads and writes use the administrator's own session. The secret key is used only to retry an alert, after that check.
- There is no registration page, and signups are disabled.

## Creating the first administrator

1. In Supabase: **Authentication → Sign In / Providers**, turn **Allow new users to sign up** off.
2. With `.env.local` pointing at that project, run `npm run admin:create`.
3. Enter your email, a name and a password of 12 characters or more. The password is typed hidden.
4. Sign in at `/admin/login`.

Running it again for the same email resets the password and reactivates the account. There is no password-reset email flow.

## Features

- **Properties:** search, filter, sort; create and edit; publish, unpublish, archive; featured and availability; preview. Images are JPEG, PNG or WebP up to 4 MB, checked by content, stored in the `property-images` bucket. Changes appear publicly without a deployment. Listings cannot be deleted.
- **Leads:** search, filters, sorting, 20 per page; detail with notes, contact history and a timeline that cannot be edited; stage and agent assignment.
- **Pipeline:** New → Contacted → Viewing Scheduled → Negotiating → Closed or Lost. Any move is allowed. Drag a card or use its menu.
- **Appointments:** list and month calendar; confirm, reschedule, cancel, complete. Times are Asia/Phnom_Penh, 09:00 to 17:00, up to 180 days ahead. The database refuses overlapping confirmed viewings (one hour each) for the same property or agent. Confirming moves a New or Contacted lead to Viewing Scheduled.
- **Notifications:** status, attempts, errors; retry uses the Phase 4 service (5 attempts, atomic claim).
- **Export:** CSV of leads or appointments with the current filters. Values that could run as spreadsheet formulas are prefixed with an apostrophe (this includes phone numbers beginning with `+`). Messages and internal notes are not exported. The files contain personal data: delete them when finished.

## Metric definitions

| Metric | Calculation |
| --- | --- |
| Date range | Leads by the Cambodia date submitted (default: last 30 days). Viewings and notifications are those of the selected leads |
| Lead to viewing | Selected leads with a viewing request ÷ selected leads |
| Lead to closed | Selected leads currently Closed ÷ selected leads |
| Telegram delivery | Sent ÷ (sent + failed); pending excluded |
| Leads by type or location | Selected leads with a property, grouped by that property |
| Most requested | The five properties with most selected leads |

A zero denominator shows "No data". Overview counts cover all current records.

## Limitations

- Enquiries are deleted after 30 days (the Phase 4 privacy rule), with their history. Long-term CRM reporting would need that rule changed.
- Each screen loads up to 1000 rows per table and filters them on the server.
- Uploaded photos are public by address, including those of drafts. Removing an image from a listing does not delete the file.
- A completed or cancelled appointment cannot be reopened.
- Re-running `npm run db:seed` overwrites dashboard edits to the 18 seeded listings.
- No multi-factor authentication, password reset or roles other than administrator.
