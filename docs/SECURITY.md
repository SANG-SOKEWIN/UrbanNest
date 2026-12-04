# Security and privacy

This is a portfolio demonstration. The review below was done by the AI assistant that wrote the
code, against the source, a local database and read-only requests. It is not an independent
audit or a guarantee.

## Review, 2026-12-04

| Area | Finding |
| --- | --- |
| Row Level Security | Enabled on every public table. Anonymous callers can only read published listings, their images and amenities |
| Database functions | Enquiry, notification, rate limit and AI quota functions are not executable by anonymous or signed-in users. All set an empty `search_path` |
| Administrator authorization | Every admin page, action and export calls the server check; policies repeat it |
| Sessions | `httpOnly`, `SameSite=Lax`, `Secure` in production; verified with the auth server on each request |
| CSRF | Changes go through Server Actions, which Next.js restricts to the same origin. Exports are read-only. The retry endpoint needs a bearer secret |
| Injection | Queries use the Supabase client with parameters; search wildcards are escaped |
| Cross-site scripting | Text is rendered by React. The one raw insertion is structured data, with `<` escaped. Chat output is plain text |
| CSV export | Cells that could run as formulas are prefixed with an apostrophe |
| Secrets | Six local secret values searched for in all git history and the built browser files: none found. No key-shaped strings either |
| Logs | Errors log codes and status, not submitted values. The Telegram token is removed from error text |
| Dependencies | `npm audit`: 0 known vulnerabilities |
| Headers | Added in this review: framing, content type, referrer and permissions headers and a limited Content Security Policy. HSTS comes from Vercel |
| Demo | Cannot reach the database, sessions, actions or Telegram (unit test) |

## Rate limits

| Action | Limit |
| --- | --- |
| Enquiry submissions | 5 per visitor per 10 minutes, 60 per hour in total |
| Wrong access codes | 5 per visitor per 15 minutes |
| Public AI requests | 10 per visitor per day, 8 per minute, plus a daily budget |
| Administrator sign-in | Supabase Auth's own limits only |
| Search, basic chat, guided search | None |

## Privacy

- Enquiries are stored only with the tester access code, and deleted after 30 days.
- Telegram alerts omit name, phone, email and message.
- Chat conversations are not stored by this application. With consent, messages go to Google's
  free tier, where Google may use them and people may read them. Visitors are told first.
- AI is refused for visitors from the EEA, the United Kingdom and Switzerland.
- Network addresses are kept only as keyed hashes in counters.

## The concierge's reach

It reads published listings with the publishable key. Its only privileged call is the usage
counter, `consume_ai_quota`. A unit test fails if concierge code imports admin or enquiry code,
reads a private table or calls another database function.

## Residual risks

- The Content Security Policy does not restrict scripts.
- The tester code for the concierge has no attempt limit. It is at least 12 characters, and is
  not set for public use.
- Unlimited search requests could exhaust free-tier quotas.
- The email and phone check before AI requests cannot recognise names or addresses.
- GitHub merge commits publish the account's personal email address. "Keep my email addresses
  private" in GitHub settings affects future commits only.

## Reporting

Open a GitHub issue without secrets or personal data.
