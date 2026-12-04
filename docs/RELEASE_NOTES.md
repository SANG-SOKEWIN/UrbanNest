# v1.0.0 (draft, awaiting approval)

First complete release of UrbanNest Cambodia, a fictional real estate portfolio demonstration
built with AI assistance.

## Included

- Property discovery: search, filters, favorites, detail pages
- Lead capture with demo and tester modes, and Telegram alerts
- Administration dashboard and read-only public demo
- English and Khmer property concierge with a non-AI fallback
- Search metadata, security headers, accessibility and performance fixes

## Verified

129 unit, 100 database and 142 browser tests, with stand-ins for Gemini and Telegram. Live site
checks and Lighthouse scores: [FINAL_AUDIT.md](FINAL_AUDIT.md).

## Known limitations

No known critical or high issue. Not for real customer data. Chrome is the only tested browser,
Khmer wording is unreviewed, and several production paths have not been exercised. The full list
is in [FINAL_AUDIT.md](FINAL_AUDIT.md#open-issues).
