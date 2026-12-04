# Final production readiness audit (Phase 7)

Brief: [phase7-brief.md](phase7-brief.md).

## 7A: Baseline, 2026-12-04, before any change

`main` at `9480fa7`. `npm run check` passed on the same code earlier that day (127 unit, 100
database, 121 browser tests). `npm audit`: 0 known vulnerabilities.

Lighthouse 13.7.0, headless Chrome. Mobile is the median of 3 runs, desktop a single run.
Order: performance / accessibility / best practices / SEO.

| Page | Live, mobile | Live, desktop | Local build, mobile | Local build, desktop |
| --- | --- | --- | --- | --- |
| Home | 92/100/100/100 | 99/100/100/100 | 80/100/100/100 | 99/100/100/100 |
| Listings | 84/100/100/100 | 99/100/100/100 | 80/100/100/100 | 85/100/100/100 |
| Property detail | 99/100/100/100 | 100/100/100/100 | 99/100/100/100 | 100/100/100/100 |
| CRM demo | 99/100/100/100 | 100/100/100/100 | 100/100/100/100 | 100/100/100/100 |
| Demo analytics | 99/100/100/100 | 100/100/100/100 | 100/100/100/100 | 100/100/100/100 |

Listings layout shift was 0.30 (live mobile, and local at both sizes). Home mobile largest
contentful paint was 3.3 s live. Interaction to Next Paint cannot be measured by a lab run.

Missing at baseline: sitemap, robots.txt, canonical addresses, social sharing metadata.

## Results after the changes

Local production build, same method as the baseline. Live results are in 7G above.

| Page | Mobile before → after | Desktop before → after | Mobile LCP (s) | Layout shift (mobile) | Mobile page weight (KB) |
| --- | --- | --- | --- | --- | --- |
| Home | 80 → 89 | 99 → 100 | 5.5 → 3.8 | 0 → 0 | 1377 → 898 |
| Listings | 80 → 98 | 85 → 100 | 2.8 → 2.4 | 0.30 → 0 | 1074 → 735 |
| Property detail | 99 → 100 | 100 → 100 | 2.3 → 1.8 | 0 → 0 | 1066 → 698 |
| CRM demo | 100 → 100 | 100 → 100 | 0.9 → 0.9 | 0 → 0 | 465 → 474 |
| Demo analytics | 100 → 100 | 100 → 100 | 0.9 → 0.9 | 0 → 0 | 462 → 470 |

Accessibility and best practices: 100 on every page before and after. SEO: 100 before and after,
except the two demo dashboard pages, now **63 on purpose** because they ask not to be indexed.
Home on mobile (89 locally) is the one performance score under 90; the large hero photograph is
kept. Its live score before the change was 92.

Chat, opened and used in basic mode: Lighthouse accessibility 22 of 22 and best practices 4 of 4
checks; interaction to next paint 20–30 ms; no layout shift. Live AI latency was not measured.

## 7G: Production verification, 2026-12-04

After merging pull request #10. Live site, same Lighthouse method.

| Page | Mobile before → after | Desktop before → after | Mobile LCP (s) | Layout shift (mobile) |
| --- | --- | --- | --- | --- |
| Home | 92 → 96 | 99 → 99 | 3.3 → 2.7 | 0 → 0 |
| Listings | 84 → 100 | 99 → 99 | 2.2 → 1.7 | 0.30 → 0 |
| Property detail | 99 → 99 | 100 → 100 | 1.6 → 1.8 | 0 → 0 |
| CRM demo | 99 → 100 | 100 → 100 | 1.1 → 1.0 | 0 → 0 |
| Demo analytics | 99 → 99 | 100 → 100 | 1.1 → 1.0 | 0 → 0 |

Accessibility and best practices 100 on all of these. SEO 100, except 63 on the two demo pages
(deliberate `noindex`).

| Check | Result |
| --- | --- |
| Public, demo and sign-in pages, robots, sitemap (22 addresses), preview images | Load; unknown address returns 404 |
| Security headers and HSTS present; `X-Powered-By` absent | Pass |
| Canonical address and fictional-demo label on a property page | Pass |
| Anonymous `/admin` and lead export | Redirected, no data |
| Retry endpoint (no secret configured) | 404 |
| `npm run db:verify` on the hosted database | 16 of 16 pass |
| Console errors on the listings page | None seen |

Not exercised: signing in, saving an enquiry, Telegram, and a new AI request.

### Owner's checks after release, 2026-12-04

| Check | Result |
| --- | --- |
| Signed-in admin dashboard, leads and analytics pages | Loaded without errors |
| Vercel runtime logs, a 30-minute window ending about 15:16 | No error or fatal entries; one warning |

The warning was `Failed to find Server Action` on a lead page. The likely cause is a tab opened
before a newer deployment; this was not confirmed. It did not recur in that window. Saving changes
and signing out were not checked.

## Issues found and fixed

| Issue | Fix |
| --- | --- |
| Listings page jumped while loading (shift 0.30) | Full-height loading screen |
| First listing photo and hero not prioritised; heavy images | Eager high priority; AVIF |
| No sitemap, robots.txt, canonical links or sharing preview | Added; preview states the demo is fictional |
| Header logo's spoken name did not match its text | Visible text plus "home" |
| Open chat announced a second page banner | Title bar is no longer a `header` element |
| No security headers beyond HSTS; framework name advertised | Headers added; `X-Powered-By` removed |
| Chat processed the whole submitted history before capping it | Capped first |

## Reviewed without change

Database permissions, authorization, secret exposure, CSV safety, injection handling and
dependencies: see [SECURITY.md](SECURITY.md). Business workflow and dashboard cases in the brief
(duplicates, consent, invalid input, database and Telegram failure, retries, stages,
appointments, export, analytics) are covered by existing tests, which pass. Gemini terms
(effective 2026-03-23) and free-tier pricing for both configured models were re-read on
2026-12-04; they match what the application states. Billing status was last seen as "Free tier"
in the owner's screenshot that day.

Test results: [TESTING.md](TESTING.md). 129 unit, 100 database and 142 browser tests pass with
stand-ins for Gemini and Telegram.

## Deployment review

| Checked | Result |
| --- | --- |
| Repository and branch | Merges to `main` of `SANG-SOKEWIN/UrbanNest` deploy to the live site |
| Region and HTTPS | Responses served from `hnd1`; HSTS present |
| Variables | Names seen in the owner's screenshot: concierge, Gemini, enquiry, Telegram and Supabase secret entries |
| Live health | `db:verify` 16 of 16 on 2026-12-04, before this phase's code |
| **Not checked** | Vercel build logs, framework setting, preview variable separation, deployment protection |

Deployment changes in this branch: response headers, AVIF images, optional `SITE_URL`. No
database migration and no new required variable.

## Open issues

**Critical:** none known. **High:** none known.

| Priority | Issue |
| --- | --- |
| Medium | Vercel build logs and project settings not reviewed; runtime logs seen for 30 minutes only |
| Medium | Public AI chat versus Google's "not for consumer use" and under-18 terms ([concierge.md](concierge.md#concierge-limitations)). The owner was told and chose on 2026-12-04 to keep it public |
| Medium | Safari, Firefox, physical devices and screen readers untested |
| Medium | Several production paths never exercised: dashboard editing, upload, alert retry, CSV export, tester property and consultation enquiries |
| Medium | Khmer wording not reviewed by a native speaker |
| Low | Content Security Policy does not restrict scripts |
| Low | No rate limit on search, basic chat or guided search; none of our own on sign-in or the tester code |
| Low | Fallback AI model, usage limits and region block not exercised live |
| Low | Notification retries are manual; a crash between send and record can duplicate |
| Low | Free-tier pauses or model changes can break the demo |
| Low | Personal email visible in GitHub merge commits |
| Low | No code licence chosen |

The project should not be called production-ready for real customers. As a portfolio
demonstration it has no known critical or high issue, subject to production verification.

## Remaining steps

[v1.0.0](https://github.com/SANG-SOKEWIN/UrbanNest/releases/tag/v1.0.0) was published on
2026-12-04 ([notes](RELEASE_NOTES.md)).

1. Review Vercel build logs and settings (needs the owner's sign-in).
2. Have a Khmer speaker review the wording.
3. Optional: repository topics `nextjs`, `typescript`, `supabase`, `tailwindcss`, `telegram-bot`,
   `gemini-api`, `real-estate`, `portfolio-project`.

## Commits on `feature/production-readiness`

| Commit | Milestone |
| --- | --- |
| `de42f6d` | 7A: brief and baseline |
| `27bde8a` | 7B: SEO and performance |
| `c2c60a4` | 7C: accessibility fix |
| `779ddd8` | 7D: security headers and tests |
| `eaf1bc0` and later | 7F: documentation |

7E (regression testing) changed no code: the full suite was run on the finished branch.

## Project structure

```
src/app/            (site) public pages · admin · demo/admin · api · sitemap, robots, icons
src/components/     concierge, detail, discovery, enquiry, admin, layout, property, seo, ui
src/lib/            properties, enquiries, admin, concierge, demo, supabase
supabase/migrations/  schema
scripts/            seed, verify, admin, telegram
tests/              unit, integration, e2e
docs/               reference, reports, screenshots
```
