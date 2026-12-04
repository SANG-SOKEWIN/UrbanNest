# UrbanNest Concierge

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

## Gemini configuration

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

## Limits and cost control

Budgets are counted in the database, so they survive restarts and are shared between servers. Each attempt counts, including a fallback attempt; at most two requests are made per message. The day resets at midnight Pacific time. A failed budget check means no AI call. Daily budgets default to zero. The code cannot tell whether a key belongs to a billed project, so keeping billing off is the owner's responsibility.

When a limit is reached, or Gemini returns 429, 500, 502, 503, 504, times out or answers unreadably, the keyword parser answers instead. Guided search never uses AI. The rest of the site does not depend on Gemini.

## Privacy and security

- Visitors must confirm they are 18 or older and agree before anything is sent to Google. On the free tier Google may use the content to improve its products and human reviewers may read it.
- AI is refused for visitors from the EEA, the United Kingdom and Switzerland, where Google's terms require paid services, and on Vercel when the country is unknown.
- Messages that look like they contain an email address or phone number are not sent to Google. This check cannot recognise names or addresses.
- Sent to Google: the current message, up to four earlier messages and the current criteria. No customer records, administrator data or credentials.
- Conversations are held in the browser tab's memory and not stored. Usage counters hold a keyed hash of the network address, removed after seven days once new requests arrive. Logs record only status and model.
- Messages are limited to 500 characters. Model output is validated and rendered as plain text.
- The concierge reads published listings only. Row Level Security and authorization are unchanged.

## Concierge screenshots

Taken locally with a stand-in for Gemini.

| Desktop | Mobile | Khmer |
| --- | --- | --- |
| ![Concierge on desktop](screenshots/concierge-desktop.jpg) | ![Concierge on mobile](screenshots/concierge-mobile.jpg) | ![Concierge in Khmer](screenshots/concierge-khmer.jpg) |

## Concierge limitations

- Public AI is on at the live site. Google's terms describe the API as for professional or business use, not consumer use, and not for services likely to be used by under-18s. A public demo chat may sit uneasily with this; `tester` mode is the cautious choice.

- Live use is limited to a local check on 2026-12-04 with one English and one Khmer search. Gemini first omitted the city and budget; every field is now required and the keyword parser fills gaps. The fallback model has not been verified live.
- Khmer wording needs review by a native speaker.
- The keyword parser understands common phrasings only.
- Amenities match listing text, so differently worded features can be missed. A move-in date is noted but not matched, because listings have no availability date.
- Basic and guided search are not rate limited.
- The region check relies on Vercel's country header and does not detect VPNs. The 18+ confirmation is self-declared.
