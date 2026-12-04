# Testing

## Commands

| Command | Checks |
| --- | --- |
| `npm run lint`, `npm run typecheck` | ESLint and TypeScript |
| `npm test` | Unit tests; no database |
| `npm run test:db` | Integration tests on a **local** Supabase database |
| `npm run test:e2e` | Production build and browser tests in Google Chrome (desktop, tablet, mobile) |
| `npm run check` | All of the above |
| `npm run db:verify` | Read-only health and permission checks; safe on a hosted project |

Start the local database first (`npm run db:start`). To keep tests away from a hosted project,
export the local database's `SUPABASE_URL` and keys in the shell before running them.

## What kind of evidence

| Kind | Meaning |
| --- | --- |
| Mocked | Gemini and Telegram are local stand-ins. Nothing is sent to either |
| Local database | The real migrations and policies in a local Supabase stack, fictional records |
| Production | The live site and hosted database, recorded below with what was **not** exercised |

## Phase 7, 2026-12-04 (mocked services, local database)

| Check | Result |
| --- | --- |
| ESLint, type check, production build | Pass |
| Unit tests | 129 passed |
| Database tests | 100 passed |
| Browser tests | 142 passed |
| axe (WCAG 2.2 AA and best practice), overflow, console errors at 390, 768, 1024, 1280, 1440 px | No findings: public pages, demo dashboard, viewing form, menu, dropdown, chat in both languages |
| Dialog focus containment and return; visible focus on the first 14 tab stops of three pages | Pass |

Not covered: Safari, Firefox, physical devices, screen readers, and the signed-in dashboard in
the axe run (it shares components with the demo). Scores: [FINAL_AUDIT.md](FINAL_AUDIT.md).

## Earlier results

### Phase 5, local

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
