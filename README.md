# UrbanNest Cambodia

A fictional real estate discovery and sales automation platform for Cambodia, built as a portfolio project with AI-assisted development. It covers property discovery, enquiry capture and Telegram alerts.

> UrbanNest is not a real company. Listings, prices and contact details are invented.

## Status

Phases 1 (landing page), 2 (property discovery) and 3 (database) are complete. Phase 4 (enquiries and automation) is complete and verified on the live site with the hosted database and Telegram. Phase 5 (administration dashboard) is deployed. Its core lead and appointment flow is verified on the live site; property editing, uploads, alert retry and CSV export have been tested locally only. Phase 3 has been verified against both a local Supabase stack and a hosted Supabase project. Phase 6 (bilingual property concierge) is live with **public AI switched on** (Google Gemini free tier, with usage limits). Live use has had only small checks. See [PROJECT_PLAN.md](PROJECT_PLAN.md).

**All listings are fictional demonstration data.** Photographs are illustrative.

## Features

- Editorial landing page, responsive from mobile to desktop
- Listings stored in Supabase (PostgreSQL) with Row Level Security
- 18 demonstration listings across Phnom Penh, Siem Reap, Kampot and Sihanoukville
- Search by name or location; filters for buy or rent, location, type, price, bedrooms and bathrooms
- Sorting by featured, price or newest, with "load more" paging
- Custom accessible dropdowns (`components/ui/Select.tsx`): keyboard control, typeahead, no native menus
- Every search is stored in the URL, so it can be bookmarked, shared and refreshed
- Detail pages with photo gallery, specifications, amenities, sharing and related homes
- Favorites saved in the browser, with a count in the navigation
- Viewing, agent and consultation forms with inline validation and a confirmation screen
- Demo mode for public visitors (nothing stored); authorised testers can save real records
- Telegram alerts without contact details, with delivery logs and retry
- Designed 404 pages, loading and error states
- UrbanNest Concierge: English and Khmer property chat, answering from the database, with a guided search that needs no AI

## Routes

| Route | Content | Rendering |
| --- | --- | --- |
| `/` | Landing page | Server, per request |
| `/properties` | Search, filters, sorting | Server, per request |
| `/properties/[slug]` | Property detail; unknown slugs return 404 | Server, per request |
| `/favorites` | Saved homes | Static shell, filled in the browser |
| `/privacy` | Demonstration privacy notice | Static |
| `/admin/…` | Dashboard, signed-in administrators only | Server, per request |
| `/demo/admin/…` | Read-only demo dashboard | Server, per request |
| `/api/notifications/retry` | Protected `POST`: retry unsent alerts | Server, per request |
| `/credits` | Image attribution | Static |

### Search parameters

`q`, `status` (`sale`, `rent`), `location` (for example `phnom-penh`), `type`, `min`, `max`, `beds`, `baths`, `sort` (`price-asc`, `price-desc`, `newest`) and `page`. Invalid values are ignored.

Sale prices and monthly rents are never compared. `min` and `max` apply only with a `status`. Price sorting without a status lists sales first, then rentals, each ordered by price.

## Enquiry workflow

```mermaid
flowchart TD
    A[Form] --> B{Server validation}
    B -- invalid --> E[Inline errors]
    B -- valid, no tester code --> D[Demo screen: nothing stored]
    B -- valid tester code --> R{Rate limit}
    R -- exceeded --> L[Try later]
    R -- ok --> T[(One transaction:<br/>lead, viewing request,<br/>pending notification)]
    T -- fails --> F[Error: nothing saved]
    T --> S[Claim notification and send to Telegram, 5s timeout]
    S -- ok --> OK[Log: sent]
    S -- error --> NO[Log: failed, kept for retry]
    OK --> C[Confirmation with reference]
    NO --> C
```

| File | Role |
| --- | --- |
| `src/lib/enquiries/validation.ts` | Rules shared by browser and server |
| `src/lib/enquiries/actions.ts` | Server Action the forms call |
| `src/lib/enquiries/service.ts` | Demo or save, rate limits, duplicate handling |
| `src/lib/enquiries/telegram.ts` | Message format and delivery |
| `src/lib/enquiries/notifications.ts` | Claim, send, record, retry |
| `src/app/api/notifications/retry/route.ts` | Protected retry endpoint |
| `src/components/enquiry/` | Form, fields and confirmation |

- **Duplicates:** each filled-in form carries one key. Repeats return the first record and send no second alert.
- **Delivery:** the database is the source of truth. Alerts are sent during the request, with no background process. Failed or unsent ones wait for a retry, up to 5 attempts.
- **Retry:** `curl -X POST -H "Authorization: Bearer $NOTIFICATION_RETRY_SECRET" https://<site>/api/notifications/retry`. Nothing calls it automatically.

### Security and privacy

- Visitors cannot read or change any enquiry. The write functions are executable only with the secret key, on the server.
- Public submissions are a demonstration: without `ENQUIRY_ACCESS_CODE`, nothing is stored.
- Stored: name, phone, optional email and message, preferences and consent time. Alerts omit name, phone, email and message.
- Hidden spam trap; 5 submissions per visitor per 10 minutes, 60 in total per hour, and 5 wrong codes per 15 minutes. Network addresses are stored only as keyed hashes.
- Enquiries are deleted after 30 days by a daily database job (`pg_cron`).
- Submitted values are never written to server logs.

### Telegram setup

1. In Telegram, message **@BotFather**, send `/newbot`, and create a bot used only for UrbanNest.
2. Put its token in `.env.local` as `TELEGRAM_BOT_TOKEN`.
3. Open your new bot, press **Start** and send any message.
4. Run `npm run telegram:chat-id` and copy the line it prints into `.env.local`.
5. Set `TELEGRAM_NOTIFICATIONS_ENABLED=true`, then `npm run telegram:test` (sends a real message).

### Deploying Phase 4

Demo mode needs no new settings or database changes: merging deploys it with the existing two variables.

To allow tester submissions on the live site:

1. Apply the migration to the hosted database: `npx supabase db push --remote --dry-run`, then without `--dry-run`.
2. Run `npm run db:verify`.
3. In Vercel (Production, type Secret) add `SUPABASE_SECRET_KEY`, `ENQUIRY_ACCESS_CODE`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` and `TELEGRAM_NOTIFICATIONS_ENABLED=true`. Optionally `NOTIFICATION_RETRY_SECRET`.
4. Redeploy, and submit one test with made-up details.

## UrbanNest Concierge

A chat launcher on every public page that helps visitors find listings in English or Khmer.

```mermaid
flowchart TD
    M[Message] --> G{AI on, agreed, region allowed,<br/>no personal details, budget left?}
    G -- yes --> A[Gemini returns search criteria only]
    G -- no --> K[Keyword parser]
    A -- fails or unreadable --> K
    A --> C[Validate and merge criteria]
    K --> C
    C --> D[(Published listings)]
    D --> R[Reply built from templates and database rows]
```

**Grounding.** Gemini never writes text that visitors see. It returns fixed fields (intent, language, place, type, prices, rooms, amenities, move-in date), which are validated. Every sentence, price and property card is produced by this code from database rows or the controlled answers in `knowledge.ts`. A model mistake can produce the wrong search, but not an invented property.

**Qualification.** Criteria carry over between messages and can be refined or cleared. Switching between buying and renting drops the old budget. A follow-up is asked only when something essential is missing. Up to three matches are shown, each with the reasons it matches. Visitors can compare homes, save favorites and open the viewing, agent and consultation forms. Forms are prefilled with property preferences only; nothing is sent until the visitor submits.

| File in `src/lib/concierge/` | Role |
| --- | --- |
| `service.ts`, `actions.ts` | One chat turn; decides whether AI may be used |
| `gemini.ts`, `config.ts` | Provider request, response checks, settings |
| `parse.ts`, `understanding.ts` | Keyword understanding; validation and context |
| `recommend.ts`, `catalogue.ts` | Matching and comparison through the property repository |
| `reply.ts`, `knowledge.ts`, `ui-text.ts` | All visitor-facing wording |
| `guard.ts`, `quota.ts` | Region and personal-data checks; usage limits |

### Gemini configuration

All optional. Without `GEMINI_API_KEY` the concierge runs in basic mode.

| Variable | Default | Meaning |
| --- | --- | --- |
| `GEMINI_API_KEY` | empty | **Secret**, server only. Create it in Google AI Studio on a project **without billing** |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Primary model |
| `GEMINI_FALLBACK_MODEL` | `gemini-3.1-flash-lite` | Tried once if the primary fails; empty disables it |
| `CONCIERGE_AI_MODE` | `off` | `off`, `tester` or `public` |
| `CONCIERGE_TESTER_CODE` | empty | **Secret**, at least 12 characters |
| `CONCIERGE_DAILY_BUDGET` | `0` | Public requests per day |
| `CONCIERGE_TESTER_DAILY_BUDGET` | `0` | Tester requests per day |
| `CONCIERGE_VISITOR_DAILY_LIMIT` | `10` | Requests per visitor per day |
| `CONCIERGE_PER_MINUTE_LIMIT` | `8` | Requests per minute, all visitors |

To test it locally, once you have approved live requests:

1. Create the key and put it in `.env.local` yourself. Never paste it into a chat or commit it.
2. Read your project's actual limits for the chosen models in AI Studio.
3. Set `CONCIERGE_AI_MODE=tester`, a tester code, and `CONCIERGE_TESTER_DAILY_BUDGET` below the daily limit (and `CONCIERGE_PER_MINUTE_LIMIT` below the per-minute one).
4. Try one English and one Khmer request and compare the results with the database.

For a hosted deployment, first apply `20261206090000_ai_usage.sql` (`npx supabase db push --remote --dry-run`, then without `--dry-run`) and run `npm run db:verify`. Without it the budget check fails and AI stays unused.

### Limits and cost control

Budgets are counted in the database, so they survive restarts and are shared between servers. Each attempt counts, including a fallback attempt; at most two requests are made per message. The day resets at midnight Pacific time. A failed budget check means no AI call. Daily budgets default to zero. The code cannot tell whether a key belongs to a billed project, so keeping billing off is the owner's responsibility.

When a limit is reached, or Gemini returns 429, 500, 502, 503, 504, times out or answers unreadably, the keyword parser answers instead. Guided search never uses AI. The rest of the site does not depend on Gemini.

### Privacy and security

- Visitors must confirm they are 18 or older and agree before anything is sent to Google. On the free tier Google may use the content to improve its products and human reviewers may read it.
- AI is refused for visitors from the EEA, the United Kingdom and Switzerland, where Google's terms require paid services, and on Vercel when the country is unknown.
- Messages that look like they contain an email address or phone number are not sent to Google. This check cannot recognise names or addresses.
- Sent to Google: the current message, up to four earlier messages and the current criteria. No customer records, administrator data or credentials.
- Conversations are held in the browser tab's memory and not stored. Usage counters hold a keyed hash of the network address, removed after seven days once new requests arrive. Logs record only status and model.
- Messages are limited to 500 characters. Model output is validated and rendered as plain text.
- The concierge reads published listings only. Row Level Security and authorization are unchanged.

### Concierge screenshots

Taken locally with the Gemini stand-in.

| Desktop | Mobile | Khmer |
| --- | --- | --- |
| ![Concierge on desktop](docs/screenshots/concierge-desktop.jpg) | ![Concierge on mobile](docs/screenshots/concierge-mobile.jpg) | ![Concierge in Khmer](docs/screenshots/concierge-khmer.jpg) |

### Concierge limitations

- Live use is limited to a local check on 2026-12-04 with one English and one Khmer search. Gemini first omitted the city and budget; every field is now required and the keyword parser fills gaps. The fallback model has not been verified live.
- Khmer wording needs review by a native speaker.
- The keyword parser understands common phrasings only.
- Amenities match listing text, so differently worded features can be missed. A move-in date is noted but not matched, because listings have no availability date.
- Basic and guided search are not rate limited.
- The region check relies on Vercel's country header and does not detect VPNs. The 18+ confirmation is self-declared.

## Administration dashboard

An authenticated CRM at `/admin` (properties, leads, pipeline, appointments, alerts, analytics, CSV export) and a public read-only demo with fictional data at `/demo/admin`.

```
Visitor ──> /demo/admin ──> generated fictional data (no database)
Staff   ──> /admin ──proxy──> page or action ──requireAdmin──> Supabase (own session) ──RLS──> data
```

Setup, authorization, features, metric definitions, screenshots and limitations: [docs/admin.md](docs/admin.md).

### Deploying Phase 5

1. `npx supabase db push --remote --dry-run` lists the four `20261205…` migrations on a database that does not have them yet; then run it without `--dry-run`.
2. `npm run db:verify`.
3. Disable signups and run `npm run admin:create` (see [docs/admin.md](docs/admin.md#creating-the-first-administrator)).
4. Merge to `main`. No new Vercel variables are needed.

Apply the migrations **before** deploying the code.

## Data architecture

```
Browser ──> Next.js server ──(publishable key)──> Supabase API ──> PostgreSQL + RLS
```

| File | Role |
| --- | --- |
| `src/lib/properties/repository.ts` | The application's entry point; server-only; caching |
| `src/lib/properties/queries.ts` | Typed queries and row mapping |
| `src/lib/properties/actions.ts` | Server Action that looks up saved homes |
| `src/lib/supabase/` | Client creation and environment variables |
| `src/types/database.ts` | Generated from the schema (`npm run db:types`) |
| `src/lib/search.ts` | URL parameter parsing |

- Search, filtering, sorting, counting and paging run in the database. Related homes use the `related_properties` SQL function.
- Featured homes, detail pages, related homes and location counts are cached for 60 seconds. Searches and favorites are always live. A change in the database can take about a minute to appear.
- There is no fallback to mock data. A failed request shows an error with "Try again". A cached result may still be served for a while during an outage.
- No browser-side Supabase client exists, because nothing needs one yet.

Schema, diagram, security policies and setup are in [docs/database.md](docs/database.md).

## Stack

Next.js (App Router), TypeScript, Tailwind CSS v4, Lucide icons, Supabase (PostgreSQL), optional Google Gemini (free tier). Vitest and Playwright for tests.

## Getting started

Requires Node.js 20.9 or later and a Supabase database: either a free hosted project or the local stack (needs Docker).

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run db:start             # local stack only; `npx supabase status` shows its keys
npm run db:reset             # local only: apply migrations and seed
npm run dev                  # http://localhost:3000
```

For a hosted project, follow [docs/database.md](docs/database.md#hosted-supabase-project) instead of the `db:start` and `db:reset` steps.

### Environment variables

| Variable | Used by | Secret |
| --- | --- | --- |
| `SUPABASE_URL` | Website, scripts, tests | No |
| `SUPABASE_PUBLISHABLE_KEY` | Website, `db:verify`, tests | Limited by Row Level Security |
| `SUPABASE_SECRET_KEY` | Seed script, database tests, and the server when storing tester enquiries | **Yes**: bypasses all policies |
| `ENQUIRY_ACCESS_CODE` | Server; at least 12 characters. Empty means demo only | **Yes** |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Server | **Yes** (token) |
| `TELEGRAM_NOTIFICATIONS_ENABLED` | Server; `true` to send | No |
| `NOTIFICATION_RETRY_SECRET` | Retry endpoint; at least 32 characters | **Yes** |

Concierge variables are listed under [Gemini configuration](#gemini-configuration). `.env.local` is ignored by Git.

| Command | Purpose |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run typecheck` | Route type generation and `tsc` |
| `npm test` | Unit tests; no database needed |
| `npm run test:db` | Integration tests against a local Supabase database |
| `npm run test:e2e` | Production build, then browser tests. Needs Google Chrome and the database |
| `npm run check` | All of the above |
| `npm run build` / `npm start` | Build and serve |
| `npm run db:seed` / `db:verify` | Load the listings / read-only health check |
| `npm run admin:create` | Create or reset an administrator |
| `npm run telegram:chat-id` / `telegram:test` | Find your chat id / send one real test message |

The first build downloads the fonts from Google Fonts, so it needs a network connection.

## Structure

```
public/images/        Photography (editorial, locations, properties, gallery)
src/
  app/                Routes, root layout, design tokens (globals.css)
  components/
    concierge/        Chat launcher, panel and guided search
    detail/           Gallery, share button, enquiry dialog
    discovery/        Search toolbar and filters
    enquiry/          Enquiry form, fields and confirmation
    favorites/        Store hook, heart button, saved list
    layout/           Header, mobile menu, footer
    property/         Property card, homepage search panel
    sections/         Landing page sections
    ui/               Button, dialog, select, section heading, wordmark
  data/               Page content and image credits
  hooks/              Active-section tracking
  lib/                Repository, enquiries, search, favorites, formatting
  types/              Domain and database types
scripts/              Seed, verify and seed data
supabase/             Local stack config and SQL migrations
tests/                unit/, integration/ and e2e/
```

## Test results

Automated tests, run on 2026-12-03 against the **local** Supabase stack with fictional records. Telegram was a stand-in.

| Check | Result |
| --- | --- |
| ESLint, type check, production build | Pass |
| Unit tests (incl. metrics, CSV safety, listing validation, demo isolation) | 71 passed |
| Database tests (incl. admin rights, listings, history, appointment rules) | 89 passed |
| Browser tests (incl. sign-in, CRM flows, uploads, demo, mobile) | 97 passed |
| Dashboard redesign: widths 1440, 1280, 1024, 768, 390 — overflow, console errors; axe at 1440 and 390 | No problems found |

### Phase 6, 2026-12-04

Local Supabase stack; Gemini and Telegram were stand-ins in the automated tests.

| Check | Result |
| --- | --- |
| `npm run check`: ESLint, type check, production build | Pass |
| Unit tests | 127 passed |
| Database tests (incl. usage limits and their permissions) | 100 passed |
| Browser tests (incl. concierge on desktop, tablet and mobile) | 121 passed |
| `npm run db:verify`, including the AI budget closed to anonymous callers | Pass |
| Concierge at widths 1280, 390 and 320: axe, overflow, console errors | No problems found, apart from one small control, since enlarged |

A small live check followed, run locally by the owner with a free-tier key. English and Khmer searches reached Gemini. It exposed four faults, since fixed and covered by tests: omitted city and budget, Khmer letter spacing and relabelled earlier replies, a district kept after "Any location", and the short name "tk". Google answered one request with 503.

After merging, the live site was checked on 2026-12-04: the home, listings, privacy, demo dashboard and sign-in pages load, and one basic concierge search ran with AI off. 
Public AI was then enabled:

| Check | Result |
| --- | --- |
| Migration `20261206090000_ai_usage.sql` applied to the hosted database | Pass |
| `npm run db:verify` on the hosted database | 16 of 16 pass |
| Vercel Production settings: key, `CONCIERGE_AI_MODE=public`, `CONCIERGE_DAILY_BUDGET=200`; redeployed | Consent notice offered |
| Owner sent an English and a Khmer search on the live site | Status showed AI on; owner confirmed the results matched |
| Live usage counter after those searches | 2 requests counted |

Not exercised live: reaching a usage limit, the fallback model, and the region block. To switch AI off, set `CONCIERGE_AI_MODE=off` and redeploy.

The sections below are earlier results.

### Phase 5 production verification, 2026-12-04

Hosted Supabase project and <https://urbannest-five.vercel.app>.

| Check | Result |
| --- | --- |
| Four `20261205…` migrations applied; existing listings and enquiries kept | Pass |
| `npm run db:verify` | 15 of 15 pass |
| Public sign-up disabled; one active administrator, created with `npm run admin:create` | Pass |
| Home, listings, a property page, demo dashboard and sign-in page load | Pass |
| Signed in; test enquiry `UNE-4AC3B5FAF1` moved to Contacted, note added, viewing confirmed | Confirmed in the database: history recorded, lead moved to Viewing Scheduled, no new alert |

Not exercised in production: creating or editing listings, image upload, publication changes, adding agents, retrying an alert, CSV export, and rescheduling or cancelling a viewing.

### Phase 4 production verification, 2026-12-03

Live site (<https://urbannest-five.vercel.app>), hosted Supabase project and live Telegram, using made-up details.

| Check | Result |
| --- | --- |
| Migration `20261204090000_enquiries.sql` applied; daily purge job active | Pass |
| `npm run db:verify`, including enquiry functions closed to anonymous callers | 11 of 11 pass |
| Property enquiry without an access code | Demo screen; nothing stored |
| Wrong access code | Refused; nothing stored; attempt counted by the rate limiter |
| Retry endpoint with no secret configured | 404 |
| Viewing request with the access code: `UNE-4AC3B5FAF1` | Same reference on the confirmation screen, in the database and in the Telegram alert |
| That record | Lead `new`, viewing `pending`, delivery `sent` after 1 attempt; alert held no name or phone number |

An earlier authorised viewing request, `UNE-DCFBB5BF13`, was matched between the database and Telegram.

Not exercised in production: authorised property and consultation enquiries, a failed delivery and retry, and exhausting the submission limit. These are covered by local tests.

### Earlier hosted checks

The hosted project was also verified in Phase 3 (read-only: 9 health checks, 35 data tests, 48 browser tests).

## Screenshots

| Listings | Property detail |
| --- | --- |
| ![Listings page](docs/screenshots/listings.jpg) | ![Detail page](docs/screenshots/detail.jpg) |

| Saved homes | Mobile filters | Not found |
| --- | --- | --- |
| ![Saved homes](docs/screenshots/favorites.jpg) | ![Mobile filter drawer](docs/screenshots/mobile-filters.jpg) | ![Property not found](docs/screenshots/not-found.jpg) |

## Roadmap

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Brand, design system and landing page | Done |
| 2 | Property search, detail pages and favorites | Done |
| 3 | Supabase and PostgreSQL: listings and security | Done |
| 4 | Lead capture and Telegram notifications | Done |
| 5 | Administration dashboard, CRM and analytics | Done |
| 6 | Bilingual AI property concierge | Live, with public AI on |
| 7 | Final SEO, performance, security and deployment audit | Planned |

Details are in [PROJECT_PLAN.md](PROJECT_PLAN.md).

## How this was built

This project is developed with AI assistance (Claude Code). The project owner sets the requirements and reviews each phase; the AI writes code, tests and documentation from those briefs. AI-assisted commits are marked with a `Co-Authored-By` trailer.

Phases 1 and 2 were built before version control was set up, so the first commits group the finished code by area. They are not a step-by-step record of how it was written. History from then on follows the [development workflow](CONTRIBUTING.md).

## Design tokens

Colours and fonts are defined in `src/app/globals.css` under `@theme`: ivory, sand, line, charcoal, stone, forest, forest-deep and brass; Cormorant Garamond for headings and Manrope for text. Shared tokens and utilities also cover header height, page container, eyebrow labels and body copy.

## Images

Architecture and interior photos come from Unsplash (Unsplash License). Location photos come from Wikimedia Commons under CC BY and CC BY-SA licences. Attribution is shown on the `/credits` page and recorded in `src/data/credits.ts`. Property photos are illustrative.

## Deployment

Live demo: <https://urbannest-five.vercel.app>

Deployed on Vercel from `main`. It needs `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` for the Production environment, pointing at a Supabase project with the migrations and seed applied. Demo mode needs nothing more; see [Deploying Phase 4](#deploying-phase-4) before adding the secret key.

`vercel.json` runs server functions in Tokyo (`hnd1`), next to the database. Change it if the database is in another region.

## Known limitations

- In production only the viewing request has been run with an access code; see the production verification above.
- Dashboard limitations are listed in [docs/admin.md](docs/admin.md#limitations).
- Phone numbers are checked for format only, not verified.
- Failed alerts are retried only when the retry endpoint is called. If the server stops between sending and recording, a retry can send a duplicate.
- Demo submissions are not rate limited; they read one listing and store nothing.
- Rate limits identify visitors by the address header Vercel provides; other hosts may need a different source.
- Favorites live in one browser and do not sync between devices.
- Free Supabase projects can be paused after a period of inactivity; the site then shows its error state until the project is resumed.
- Listing content is fictional. Gallery interiors are reused across homes and do not depict one real property.
- Search matches words in the name, district and city only, not descriptions.
- Searches query the database on every request, with no rate limiting.
- During an outage the listings page answers with HTTP 200 and shows the error, because its loading state has already started streaming.
- Images are still files in `public/`; the database stores their paths.
- Tested in Chrome only, using emulated viewport sizes. Safari, Firefox, physical devices and screen readers are untested.
- No load-speed (Lighthouse) audit has been run.
