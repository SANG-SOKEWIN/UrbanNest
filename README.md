# UrbanNest Cambodia

A fictional real estate discovery and sales automation platform for Cambodia, built as a portfolio project with AI-assisted development. Property discovery works today; sales automation is on the roadmap.

> UrbanNest is not a real company. Listings, prices and contact details are invented.

## Status

Phases 1 (landing page), 2 (property discovery) and 3 (database) are complete. Phase 3 has been verified against both a local Supabase stack and a hosted Supabase project. See [PROJECT_PLAN.md](PROJECT_PLAN.md).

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
- Viewing, agent and consultation forms that state plainly that sending is not live yet
- Designed 404 pages, loading and error states

## Routes

| Route | Content | Rendering |
| --- | --- | --- |
| `/` | Landing page | Server, per request |
| `/properties` | Search, filters, sorting | Server, per request |
| `/properties/[slug]` | Property detail; unknown slugs return 404 | Server, per request |
| `/favorites` | Saved homes | Static shell, filled in the browser |
| `/credits` | Image attribution | Static |

### Search parameters

`q`, `status` (`sale`, `rent`), `location` (for example `phnom-penh`), `type`, `min`, `max`, `beds`, `baths`, `sort` (`price-asc`, `price-desc`, `newest`) and `page`. Invalid values are ignored.

Sale prices and monthly rents are never compared. `min` and `max` apply only with a `status`. Price sorting without a status lists sales first, then rentals, each ordered by price.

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

Next.js (App Router), TypeScript, Tailwind CSS v4, Lucide icons, Supabase (PostgreSQL). Vitest and Playwright for tests.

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
| `SUPABASE_SECRET_KEY` | Seed script and database tests only | **Yes**: bypasses all policies |

`.env.local` is ignored by Git.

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

The first build downloads the fonts from Google Fonts, so it needs a network connection.

## Structure

```
public/images/        Photography (editorial, locations, properties, gallery)
src/
  app/                Routes, root layout, design tokens (globals.css)
  components/
    detail/           Gallery, share button, enquiry dialog
    discovery/        Search toolbar and filters
    favorites/        Store hook, heart button, saved list
    layout/           Header, mobile menu, footer
    property/         Property card, homepage search panel
    sections/         Landing page sections
    ui/               Button, dialog, select, section heading, wordmark
  data/               Page content and image credits
  hooks/              Active-section tracking
  lib/                Repository, search, favorites, formatting
  types/              Domain and database types
scripts/              Seed, verify and seed data
supabase/             Local stack config and SQL migrations
tests/                unit/, integration/ and e2e/
```

## Test results

Run on 2026-12-03 against the **local** Supabase stack:

| Check | Database used | Result |
| --- | --- | --- |
| ESLint and type check | None | Pass |
| Unit tests | None; failure cases point a real client at a closed port | 17 passed |
| Integration tests: retrieval, seed, search, paging, related, security, constraints | Real local Supabase | 49 passed |
| Browser tests: discovery and dropdowns | Real local Supabase | 48 passed |
| Browser tests: outage and recovery | Real local Supabase behind a proxy that simulates the outage | 2 passed |
| Production build | None needed | Pass |

No test replaces the database with a mock.

Run on 2026-12-03 against the **hosted** Supabase project, read-only:

| Check | Result |
| --- | --- |
| `npm run db:verify`: listings readable, private tables and listing writes denied to anonymous visitors | 9 of 9 pass |
| Retrieval, search, sorting, paging and related-listing integration tests | 35 passed |
| Browser tests: discovery and dropdowns | 48 passed, 2 outage tests skipped |

The seed, write-security, constraint and outage tests have run only locally, because they write data or need a local proxy.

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
| 4 | Lead capture and Telegram notifications | Planned |
| 5 | Gemini API: AI assistance | Optional |
| 6 | Vercel deployment, SEO and audits | Planned |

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

Deployed on Vercel from `main`. It needs `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` for the Production environment, pointing at a Supabase project with the migrations and seed applied. Do not add the secret key.

`vercel.json` runs server functions in Tokyo (`hnd1`), next to the database. Change it if the database is in another region.

## Known limitations

- Enquiry forms cannot send; no lead is captured.
- Favorites live in one browser and do not sync between devices.
- Free Supabase projects can be paused after a period of inactivity; the site then shows its error state until the project is resumed.
- Listing content is fictional. Gallery interiors are reused across homes and do not depict one real property.
- Search matches words in the name, district and city only, not descriptions.
- Searches query the database on every request, with no rate limiting.
- During an outage the listings page answers with HTTP 200 and shows the error, because its loading state has already started streaming.
- Images are still files in `public/`; the database stores their paths.
- Tested in Chrome only, using emulated viewport sizes. Safari, Firefox, physical devices and screen readers are untested.
- No load-speed (Lighthouse) audit has been run.
