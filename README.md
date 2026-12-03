# UrbanNest Cambodia

A fictional real estate discovery and sales automation platform for Cambodia, built as a portfolio project with AI-assisted development. Property discovery works today; sales automation is on the roadmap.

> UrbanNest is not a real company. Listings, prices and contact details are invented.

## Status

Phases 1 (landing page) and 2 (property discovery) are complete. See [PROJECT_PLAN.md](PROJECT_PLAN.md).

**All listings are fictional demonstration data.** Photographs are illustrative.

## Features

- Editorial landing page, responsive from mobile to desktop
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
| `/` | Landing page | Static |
| `/properties` | Search, filters, sorting | Server, per request |
| `/properties/[slug]` | Property detail; unknown slugs return 404 | Static |
| `/favorites` | Saved homes | Static shell, filled in the browser |
| `/credits` | Image attribution | Static |

### Search parameters

`q`, `status` (`sale`, `rent`), `location` (for example `phnom-penh`), `type`, `min`, `max`, `beds`, `baths`, `sort` (`price-asc`, `price-desc`, `newest`) and `page`. Invalid values are ignored.

Sale prices and monthly rents are never compared. `min` and `max` apply only with a `status`. Price sorting without a status lists sales first, then rentals, each ordered by price.

## Data architecture

```
src/data/properties.ts            mock records (the only copy of the data)
src/lib/properties/repository.ts  async access layer; the only reader of that file
src/lib/search.ts                 pure URL parsing, filtering and sorting
src/types/property.ts             Property and PropertySummary
```

Pages call the repository, never the data file. To move to Supabase, rewrite the repository functions as queries that return the same types; `searchProperties` then does its filtering and paging in the database. The favorites page currently receives all summaries and would instead fetch the saved ids.

`tests/unit/search.test.ts` also reads the data file directly and would need fixtures at that point.

## Stack

Next.js (App Router), TypeScript, Tailwind CSS v4, Lucide icons. Vitest and Playwright for tests.

## Getting started

Requires Node.js 20.9 or later.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command | Purpose |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run typecheck` | Route type generation and `tsc` |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Browser tests; builds, then serves on port 3100. Needs Google Chrome |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run check` | Lint, type check, unit and browser tests (includes a build) |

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
  data/               Mock listings and page content
  hooks/              Active-section tracking
  lib/                Repository, search, favorites, formatting
  types/              Domain types
tests/                unit/ and e2e/
```

## Test results

| Check | Result |
| --- | --- |
| ESLint and type check | Pass |
| Unit tests | 22 passed |
| Browser tests (Chrome at desktop, tablet and mobile sizes) | 48 passed |
| Production build | Pass |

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
| 3 | Supabase and PostgreSQL: listings and lead capture | Planned |
| 4 | Telegram Bot API: lead notifications | Planned |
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

The app needs no environment variables. Import the repository into Vercel and use the default Next.js settings.

## Known limitations

- Enquiry forms cannot send; no lead is captured.
- Favorites live in one browser and do not sync between devices.
- Listings are local mock data. Gallery interiors are reused across homes and do not depict one real property.
- Search matches words in the name, district and city only, not descriptions.
- A filtered URL is rendered on the server per request; the data set is small enough that there is no caching.
- Tested in Chrome only, using emulated viewport sizes. Safari, Firefox, physical devices and screen readers are untested.
- No load-speed (Lighthouse) audit has been run.
