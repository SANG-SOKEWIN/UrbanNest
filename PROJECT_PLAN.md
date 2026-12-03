# UrbanNest Cambodia: Project Plan

## Goals

1. Demonstrate AI-assisted software development.
2. Deliver a professional client-facing website.
3. Demonstrate API integration and business process automation.
4. Ship a deployable full-stack application recruiters can explore.

## Phase 1: Foundation and landing page (complete)

- [x] Next.js App Router project with TypeScript and Tailwind CSS
- [x] Design tokens and reusable components
- [x] Responsive navigation and mobile menu
- [x] Hero, search, featured properties, locations, about, services, call to action, footer
- [x] Fictional listings and licensed imagery
- [x] Lint, type check and production build

### Phase 1 refinements (complete)

Visual direction approved; these changes polish it.

- [x] Larger wordmark and navigation, active-section indicator
- [x] Text contrast over photography
- [x] Clearer search panel; budget selectable without choosing buy or rent first
- [x] More prominent prices and a visible enquiry link on each card
- [x] Larger body text and rewritten about and service copy
- [x] Touch targets, keyboard focus, image sizing
- [x] Browser checks at 1440, 1024, 820, 390 and 320px

## Phase 2: Property discovery (complete)

- [x] Typed dataset of 18 fictional listings behind an async repository
- [x] Listings page with search, filters, sorting, URL state and load more
- [x] Detail pages with gallery, related homes and 404 handling
- [x] Favorites in localStorage
- [x] Homepage search, destinations and cards connected
- [x] Enquiry forms, with sending clearly unavailable
- [x] Unit and browser tests

## Phase 3: Database and backend (awaiting review)

- [x] Schema for listings, images, amenities, leads, viewings, agents and notification logs
- [x] Row Level Security and privileges, with admin policies ready
- [x] Idempotent seed of the 18 listings
- [x] Repository reads from Supabase, with caching and error states
- [x] Integration, security and outage tests against a local Supabase stack
- [ ] Apply migrations and seed to a hosted project, then run `npm run db:verify` (needs the owner's credentials)

## Later phases (proposed, to be agreed before starting)

### Phase 4: Lead capture and automation (Telegram Bot API)
- Enable the existing enquiry forms with server-side validation, rate limiting and spam protection
- Save leads and viewing requests
- Notify the sales channel of new leads from a server route
- Lead status tracking, with authentication for any staff view

### Phase 5: AI assistance (optional, Gemini API)
- Natural-language property search or drafted lead replies
- Check current free-tier limits first

### Phase 6: Release
- Vercel deployment, SEO metadata, social preview image
- Accessibility and performance audit
- Automated tests for lead capture

## Principles

- No secrets in the repository; server-only keys stay on the server.
- Free tiers only unless agreed otherwise.
- Every phase ends with a review.
