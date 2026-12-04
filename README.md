# UrbanNest Cambodia

A fictional real estate discovery and sales automation platform for Cambodia, built as a
portfolio project with AI-assisted development.

**Live demo:** <https://urbannest-five.vercel.app> · **CRM demo:** <https://urbannest-five.vercel.app/demo/admin>

> UrbanNest is not a real company. Listings, prices, people and contact details are invented.
> Photographs are illustrative.

![Home page](docs/screenshots/home.jpg)

## What it does

The aim is to show one path from browsing to a tracked sales lead.

- **Discovery:** 18 demonstration listings in four destinations; search, filters, sorting,
  shareable URLs, favorites, detail pages
- **Lead capture:** viewing, agent and consultation forms; demo mode stores nothing, testers with
  a code create real records
- **Automation:** Telegram alerts without contact details, delivery log and retry
- **CRM** (`/admin`): listings, leads, pipeline, appointments, analytics, CSV export; a read-only
  public demo
- **Concierge:** English and Khmer property chat answering from the database, using Google Gemini
  to understand requests, with a non-AI fallback

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Supabase (PostgreSQL, Auth,
Storage) · Recharts · Telegram Bot API · Google Gemini (free tier) · Vitest · Playwright · Vercel

## Screenshots

| Property discovery | Property detail |
| --- | --- |
| ![Listings](docs/screenshots/listings.jpg) | ![Detail](docs/screenshots/detail.jpg) |

| Concierge, English | Concierge, Khmer |
| --- | --- |
| ![Concierge in English](docs/screenshots/concierge-desktop.jpg) | ![Concierge in Khmer](docs/screenshots/concierge-khmer.jpg) |

| CRM overview | Sales pipeline |
| --- | --- |
| ![Overview](docs/screenshots/admin-overview.jpg) | ![Pipeline](docs/screenshots/admin-pipeline.jpg) |

| Analytics | Mobile website | Mobile dashboard |
| --- | --- | --- |
| ![Analytics](docs/screenshots/admin-analytics.jpg) | ![Mobile home](docs/screenshots/mobile-home.jpg) | ![Mobile dashboard](docs/screenshots/mobile-dashboard.jpg) |

Taken from a local build with fictional data; the chat used a stand-in for Gemini.

## Run it locally

Requires Node.js 20.9 or later, and Docker for the local database.

```bash
npm install
npm run db:start             # local Supabase; `npx supabase status` shows its keys
cp .env.example .env.local   # paste the local URL and keys
npm run db:reset             # apply migrations and seed
npm run dev                  # http://localhost:3000
```

`db:reset` resets the **local** database but seeds whatever `SUPABASE_URL` points to, so check
that it is local first. To use a hosted project instead, see [docs/database.md](docs/database.md#hosted-supabase-project).
Every variable is explained in [.env.example](.env.example). Telegram, enquiry saving and AI
are all optional and off by default.

| Command | Purpose |
| --- | --- |
| `npm run check` | Lint, types, unit, database and browser tests, including a build |
| `npm test` | Unit tests only; no database |
| `npm run db:verify` | Read-only health and permission checks |
| `npm run admin:create` | Create or reset an administrator |
| `npm run telegram:chat-id` / `telegram:test` | Telegram setup; the second sends a real message |

## Documentation

| Document | Contents |
| --- | --- |
| [Architecture](docs/ARCHITECTURE.md) | System, database diagram, workflows |
| [Security](docs/SECURITY.md) | Review, limits, privacy, residual risks |
| [Testing](docs/TESTING.md) | Results, and what was mocked, local or production |
| [Deployment](docs/DEPLOYMENT.md) | Release steps, variables, rollback |
| [Final audit](docs/FINAL_AUDIT.md) | Phase 7 findings, scores, open issues |
| [Database](docs/database.md) · [Dashboard](docs/admin.md) · [Concierge](docs/concierge.md) | Reference |
| [Portfolio notes](docs/PORTFOLIO.md) | Summary, interview questions, demo script |
| [Contributing](CONTRIBUTING.md) · [Project plan](PROJECT_PLAN.md) | Workflow and roadmap |

## Known limitations

- A demonstration, not a production service: no monitoring, backups plan or real privacy review.
- In production, only a viewing request has been run end to end with an access code, and several
  dashboard actions were tested locally only ([details](docs/TESTING.md)).
- Tested in Chrome only. Safari, Firefox, physical devices and screen readers are untested.
- Khmer wording has not been reviewed by a native speaker.
- Favorites live in one browser. Uploaded photos aside, images are files in the repository.
- Free tiers: Supabase may pause an idle project; Google may change models or limits.
- The full prioritised list is in the [final audit](docs/FINAL_AUDIT.md#open-issues).

## How this was built

With AI assistance (Claude Code). The project owner wrote the requirements, set up accounts and
secrets, tested, and approved each release; the AI wrote code, tests and documentation from those
briefs. AI-assisted commits carry a `Co-Authored-By` trailer. Phases 1 and 2 were built before
version control, so the first commits group finished code by area and are not a record of how it
was written. History from then on follows the [workflow](CONTRIBUTING.md).

## Images and licence

Architecture and interior photos come from Unsplash (Unsplash License); location photos from
Wikimedia Commons under CC BY and CC BY-SA. Attribution is on the `/credits` page and in
`src/data/credits.ts`. No licence has been chosen for the code, so all rights are reserved.
