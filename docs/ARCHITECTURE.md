# Architecture

UrbanNest is a fictional real estate platform. It has a public website, a lead capture
workflow, an administration dashboard and a bilingual property concierge.

## System

```mermaid
flowchart LR
    V[Visitor] --> W[Next.js on Vercel]
    S[Administrator] --> W
    W -- publishable key, RLS --> DB[(Supabase PostgreSQL)]
    W -- secret key: enquiries,<br/>retries, AI counter --> DB
    W -- admin session, RLS --> DB
    W --> ST[Supabase Storage<br/>uploaded photos]
    W --> TG[Telegram Bot API]
    W -- search criteria only --> G[Google Gemini]
```

The browser never talks to Supabase, Telegram or Gemini directly. All keys stay on the server.

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript |
| Styling | Tailwind CSS 4, Lucide icons; a separate design system for the dashboard |
| Data and auth | Supabase: PostgreSQL, Row Level Security, Auth, Storage, `pg_cron` |
| Charts | Recharts, with text summaries and tables for screen readers |
| Integrations | Telegram Bot API, Google Gemini (free tier, optional) |
| Tests | Vitest, Playwright |
| Hosting | Vercel, functions in Tokyo (`hnd1`) beside the database |

## Code layout

| Path | Contents |
| --- | --- |
| `src/app/(site)` | Public pages |
| `src/app/admin`, `src/app/demo/admin` | Dashboard and its read-only demo |
| `src/lib/properties` | Listing repository and queries |
| `src/lib/enquiries` | Validation, saving, Telegram, retries |
| `src/lib/admin` | Authorization, actions, metrics, CSV |
| `src/lib/concierge` | Chat logic |
| `supabase/migrations` | The only definition of the schema |

Listings reach every screen through one repository. Featured homes, detail pages, related homes
and location counts are cached for 60 seconds; searches are live. There is no mock fallback: a
database failure shows an error.

## Database

```mermaid
erDiagram
    properties ||--o{ property_images : has
    properties ||--o{ property_amenities : has
    amenities ||--o{ property_amenities : in
    properties |o--o{ leads : "is about"
    leads ||--o{ viewing_requests : makes
    leads ||--o{ lead_events : "has history"
    leads |o--o{ notification_logs : triggers
    agent_profiles |o--o{ leads : "assigned to"
    agent_profiles |o--o{ viewing_requests : attends
```

`rate_limits` and `ai_usage` hold counters and relate to nothing. Columns and rules:
[database.md](database.md).

## Customer acquisition workflow

```mermaid
flowchart TD
    D[Discover: search, favorites, concierge] --> F[Viewing, agent or consultation form]
    F --> V{Server validation and consent}
    V -- invalid --> E[Inline errors]
    V -- no access code --> Demo[Demo screen, nothing stored]
    V -- tester code --> L[(Lead saved)]
    L --> N[Telegram alert]
    L --> C[CRM: stage, agent, appointment]
```

## Telegram notification workflow

```mermaid
sequenceDiagram
    participant App
    participant DB
    participant Telegram
    App->>DB: submit_enquiry (lead, viewing, pending alert in one transaction)
    App->>DB: claim_notification
    App->>Telegram: message without name, phone, email or notes (5 s timeout)
    alt delivered
        App->>DB: sent
    else failed
        App->>DB: failed, kept for retry (up to 5 attempts)
    end
```

The record is saved before Telegram is contacted, so a failed alert cannot lose it. Retries
happen from the dashboard or the protected `POST /api/notifications/retry`; nothing schedules
them. If the server stops between sending and recording, a retry can send a duplicate.

## AI concierge

```mermaid
flowchart TD
    M[Message] --> G{AI on, agreed, region allowed,<br/>no contact details, budget left?}
    G -- yes --> A[Gemini returns search criteria only]
    G -- no --> K[Keyword parser]
    A -- fails --> K
    A --> C[Validate, fill gaps, merge with context]
    K --> C
    C --> D[(Published listings)]
    D --> R[Reply from templates and database rows]
```

Gemini never writes text that visitors see. It fills a fixed set of fields, which are checked.
Every sentence, price and property card comes from this code and the database, so a model error
can cause a wrong search but not an invented property. Details and settings:
[concierge.md](concierge.md).

## Authentication and authorization

Administrators sign in with Supabase Auth; the session is in `httpOnly` cookies. Access needs
`app_metadata.role = "admin"` and an active `agent_profiles` row. It is checked three times:
in `proxy.ts`, in every page, action and export, and by database policies. See
[SECURITY.md](SECURITY.md) and [admin.md](admin.md).

## Public demo isolation

`/demo/admin` shows records generated in code, receives no actions, and a unit test fails if its
imports can reach the database, a session, a Server Action or Telegram.
