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

## Phase 3: Database and backend (complete)

- [x] Schema for listings, images, amenities, leads, viewings, agents and notification logs
- [x] Row Level Security and privileges, with admin policies ready
- [x] Idempotent seed of the 18 listings
- [x] Repository reads from Supabase, with caching and error states
- [x] Integration, security and outage tests against a local Supabase stack
- [x] Migrations and seed applied to a hosted project and verified with read-only checks

## Phase 4 and later

### Phase 4: Lead capture and automation (complete)
- [x] Enquiry, consultation and viewing forms with validation and confirmation
- [x] Demo mode for the public; access code for authorised testing
- [x] Transactional, idempotent storage with rate limiting and 30-day retention
- [x] Telegram alerts with delivery logs and protected retry
- [x] Tests with a stand-in for Telegram
- [x] Owner configured a bot; one approved end-to-end test (local database, live Telegram)
- [x] Migration applied to the hosted database; access-code testing enabled on Vercel
- [x] Live site verified: confirmation, database record and Telegram alert share one reference

### Phase 5: Administration dashboard (complete)
- [x] 5A Authentication, authorization and layout
- [x] 5B Property management
- [x] 5C Leads and sales pipeline
- [x] 5D Appointments and notifications
- [x] 5E Analytics and CSV export
- [x] 5F Public demo dashboard and security audit
- [x] Dashboard redesign
- [x] Hosted migrations applied, administrator created, deployed; core lead and appointment flow verified

### Phase 6: Bilingual AI property concierge (complete)
Brief: [docs/phase6-brief.md](docs/phase6-brief.md).
- [x] 6A Chat interface
- [x] 6B Qualification and database retrieval
- [x] 6C Gemini integration and bilingual replies
- [x] 6D Guided search and links to favorites and enquiry forms
- [x] 6E Usage limits, consent, privacy and tests
- [x] Owner configured a free API key; small local live check in English and Khmer
- [x] Merged and deployed with AI off
- [ ] Khmer wording reviewed
- [x] Hosted migration applied; public AI enabled and checked on the live site

### Phase 7: Final production readiness audit (local work complete)
Brief: [docs/phase7-brief.md](docs/phase7-brief.md). Report: [docs/FINAL_AUDIT.md](docs/FINAL_AUDIT.md).
- [x] 7A Baseline
- [x] 7B SEO and performance
- [x] 7C Accessibility and responsive checks (Chrome only)
- [x] 7D Security and AI review
- [x] 7E Regression testing
- [x] 7F Documentation and portfolio notes
- [ ] 7G Production verification, after approval to push, merge and deploy
- [ ] v1.0.0 release, after approval

## Possible future work
- Safari, Firefox, device and screen reader testing
- Native-speaker review of Khmer text
- Script-restricting Content Security Policy
- Scheduled notification retries and basic monitoring

## Principles

- No secrets in the repository; server-only keys stay on the server.
- Free tiers only unless agreed otherwise.
- Every phase ends with a review.
