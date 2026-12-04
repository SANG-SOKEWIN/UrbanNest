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
