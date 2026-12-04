# Database

PostgreSQL on Supabase. The schema is defined only by the SQL files in
[`supabase/migrations`](../supabase/migrations).

## Entity relationship diagram

```mermaid
erDiagram
    agent_profiles |o--o{ properties : manages
    agent_profiles |o--o{ leads : "is assigned"
    properties ||--o{ property_images : has
    properties ||--o{ property_amenities : has
    amenities ||--o{ property_amenities : "appears in"
    properties |o--o{ leads : "is about"
    properties ||--o{ viewing_requests : receives
    leads ||--o{ viewing_requests : makes
    leads |o--o{ notification_logs : triggers
    viewing_requests |o--o{ notification_logs : triggers

    properties {
        text id PK
        text slug UK
        text title
        text district
        text location
        property_type type
        listing_purpose purpose
        int sale_price "sale only"
        int monthly_rent "rent only"
        int price "generated"
        smallint bedrooms
        smallint bathrooms
        int area_sqm
        text_array description
        text_array features
        bool is_featured
        availability_status availability
        publication_status publication_status
        date listed_on
        uuid agent_id FK
        text search_text "generated"
    }
    property_images {
        uuid id PK
        text property_id FK
        text path
        text alt
        smallint position "0 is cover"
        text credit_source
        text credit_license
    }
    amenities {
        bigint id PK
        text name UK
    }
    property_amenities {
        text property_id PK, FK
        bigint amenity_id PK, FK
        smallint position
    }
    agent_profiles {
        uuid id PK
        uuid user_id UK "auth.users"
        text full_name
        text email UK
        text phone
        bool is_active
    }
    leads {
        uuid id PK
        text full_name
        text email
        text phone
        text message
        text property_id FK
        text source
        lead_status status
        uuid assigned_agent_id FK
        text reference UK
        lead_kind kind
        text topic
        text preferred_contact
        uuid submission_key UK
        timestamptz consented_at
    }
    viewing_requests {
        uuid id PK
        uuid lead_id FK
        text property_id FK
        date preferred_date
        time preferred_time
        viewing_status status
        text notes
    }
    notification_logs {
        uuid id PK
        uuid lead_id FK
        uuid viewing_request_id FK
        text channel
        text notification_type
        notification_status status
        smallint attempt_count
        timestamptz claimed_at
        jsonb payload
        text error
        timestamptz attempted_at
    }
    rate_limits {
        text bucket PK
        timestamptz window_start PK
        int hits
    }
```

Every table also has `created_at` and `updated_at`. A trigger moves `updated_at` only when a
value actually changes.

## Rules enforced by the database

- A sale listing has `sale_price` and no `monthly_rent`; a rental has the reverse.
- Slugs, amenity names, agent emails and image positions (per listing) are unique.
- Prices and floor areas are positive; ids, slugs, emails and text lengths are checked.
- Deleting a listing removes its images and amenity links. A listing with viewing requests
  cannot be deleted; archive it instead.

`leads`, `viewing_requests` and `notification_logs` are written by the enquiry forms (tester
submissions only). `agent_profiles` holds dashboard staff.

## Phase 4 changes (`20261204090000_enquiries.sql`)

- New lead fields, one viewing request per lead, one notification per lead, type and channel.
- `viewing_status` value `requested` renamed to `pending`.
- `rate_limits` table.
- Functions, executable only by `service_role`: `submit_enquiry` (one transaction, idempotent),
  `claim_notification`, `hit_rate_limit`, `purge_expired_enquiries`.
- Daily `pg_cron` job deleting enquiries older than 30 days.

## Security

| Data | Anonymous | Signed in | Signed in with admin role |
| --- | --- | --- | --- |
| Published listings, images, amenities | Read | Read | Read and write |
| Draft and archived listings | None | None | Read and write |
| Leads, viewing requests, agents | None | None | Read and write |
| Notification logs | None | None | Read |

- Row Level Security is enabled on all eight tables, on top of explicit table privileges.
- "Admin" means `app_metadata.role = "admin"` in the user's token. Only the secret key can
  set it. Administrators also need an active profile; sign-in is at `/admin/login`.
- The website uses the publishable key, on the server only. The secret key bypasses Row Level
  Security; the server uses it only for tester enquiries and their notifications.
- Visitors cannot insert leads directly. The server calls `submit_enquiry` with the secret key
  after validating the request and the tester access code.

## Local database (Docker)

```bash
npm run db:start     # first run downloads several GB of images
npx supabase status  # shows the local URL and keys for .env.local
npm run db:reset     # apply migrations to an empty database, then seed
npm run db:stop
```

## Hosted Supabase project

1. Create a free project at <https://supabase.com/dashboard>.
2. Copy `.env.example` to `.env.local` and fill in the project URL, publishable key and
   secret key.
3. Apply the schema:

   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push --remote   # without --remote this targets the local database
   ```

4. Load and check the data:

   ```bash
   npm run db:seed
   npm run db:verify
   ```

Do not run `supabase db reset --remote`: it erases the hosted database. While `.env.local`
points to a hosted project, do not use `npm run db:reset`: it resets the local database but
seeds the hosted one. `npm run test:db`
creates and deletes rows and users, so it refuses non-local databases by default.

## Seeding

`npm run db:seed` loads the 18 demonstration listings from `scripts/data/properties.ts`, with
image credits from `src/data/credits.ts`. It matches rows on natural keys, so repeating it
creates no duplicates. It does reset those 18 listings to the seeded values, overwriting edits.

## Changing the schema

Add a new file with `npx supabase migration new <name>`; never edit an applied migration. Then
run `npm run db:reset`, `npm run db:types` and `npm run test:db`.

## Phase 5 changes (`20261205…` migrations)

All additive except the rename of the unused lead stage `qualified` to `negotiating`.

- `lead_status`: new, contacted, viewing_scheduled, negotiating, closed, lost.
- `lead_events` (new): append-only history. Triggers record creation, stage, assignment and appointment changes; administrators may add notes and contacts under their own name.
- `viewing_requests`: `scheduled_date`, `scheduled_time`, `agent_id`; exclusion constraints against double booking; a trigger enforcing allowed changes.
- `properties`: generated ids (`UN-5001` onwards); delete privilege removed from signed-in users.
- Functions: `save_property`, `set_publication`, `current_agent_id`; `is_admin` now also requires an active profile.
- Storage bucket `property-images`: public read, administrator write, 4 MB, JPEG, PNG or WebP.

```mermaid
erDiagram
    leads ||--o{ lead_events : "has history"
    agent_profiles |o--o{ lead_events : "acted"
    agent_profiles |o--o{ viewing_requests : "attends"
```

## Phase 6 changes (`20261206090000_ai_usage.sql`)

Additive.

- `ai_usage` (day, bucket, used): counters for AI requests. Row Level Security on, no access for anonymous or signed-in users.
- `consume_ai_quota`: executable only by `service_role`. Checks the visitor, pool and per-minute limits together and counts nothing if any refuses. Days follow Pacific time. Rows older than seven days are deleted when it runs.
