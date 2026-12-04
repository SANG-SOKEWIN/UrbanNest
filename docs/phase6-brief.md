# Phase 6 brief: Bilingual AI Property Concierge and Intelligent Customer Qualification

Saved as received from the project owner (sent in parts on 2026-12-04). The text of section 6
stops at "Explain why recommendations"; the rest of that section was not received. It is
implemented as: explain why each recommendation matches the visitor's criteria.

Phases 1–5 are complete. Live website: https://urbannest-five.vercel.app · CRM demo:
https://urbannest-five.vercel.app/demo/admin · Repository: https://github.com/SANG-SOKEWIN/UrbanNest

Preserve all existing website functionality, administrative dashboard features, database security,
lead collection, Telegram automation, deployment configuration and Git history.

## 1. Inspect the existing architecture
Review the Supabase schema and property repository; property search and filtering logic; inquiry
and viewing request workflows; security policies and environment variables; components, tests and
documentation. Identify reusable functionality. Avoid duplicating business logic.

## 2. Git workflow
Create `feature/ai-property-concierge` from the latest stable main. Small logical milestones with
Conventional Commit messages. Do not push, merge or deploy without approval.

## 3. AI concierge interface
A premium conversational property assistant named **UrbanNest Concierge**:
floating launcher on the public website; refined responsive panel; full-screen on mobile; welcome
messages; suggested starters; user and assistant bubbles; typing and loading indicators; property
recommendation cards; retry and reset; clear AI availability and error states. Match the public
website's identity (forest green and ivory). Clean sans-serif within the chat. Avoid generic
chatbot styling, excessive animation and decoration. Preserve the existing design.

## 4. Bilingual communication
Khmer and English. Identify the preferred language automatically; reply in it; manual switching;
mixed input; appropriate Khmer font with correct rendering; natural professional tone; preserve
property names, prices and numbers accurately.

## 5. Intelligent customer qualification
Extract: buying or renting; city or district; property type; minimum and maximum budget; bedrooms
and bathrooms; preferred amenities; intended move-in date where relevant. Ask follow-ups only when
essential information is missing. Keep context so requirements can be refined.

## 6. Database-grounded recommendations
Use the existing Supabase property repository. Published listings only. Recommend only properties
returned by the database. Accurate prices, locations, availability and specifications. Images and
detail-page links. Explain why recommendations (remainder not received).

## 7. AI provider and cost
Gemini as primary provider, strictly free tier, no paid billing. Verify current models, limits and
data terms from official documentation. Configurable primary and optional fallback model. Key in
`.env.local`, never committed. Timeouts, limited retries, response validation, graceful errors.

## 8. Public access
Recruiters can explore without credentials, but cannot consume the whole quota: durable per-visitor
and global limits; configurable daily budget below the verified free limit; server-side abuse
protection; bounded authorised tester mode if appropriate; non-AI guided search when limits are
reached. **Public AI stays disabled until live testing and deployment are approved.**

## 9. Graceful degradation
Deterministic guided search (buy or rent, location, type, budget, bedrooms) from Supabase. Handle
429, 503, 504, timeouts and malformed responses. Website, CRM, lead collection and Telegram must
not depend on Gemini.

## 10. Business workflow integration
Open detail pages, save favorites, request a viewing, contact an agent, request a consultation,
reusing existing forms and automation. Prefill only non-sensitive preferences. Never create leads,
confirm appointments or trigger Telegram without explicit customer action and consent.

## 11. Knowledge base
Controlled source from existing information: locations, categories, services, viewing, buying and
renting enquiry procedures, FAQs, demonstration limitations, privacy. Do not invent business
information, mortgage rates, legal advice or investment guarantees.

## 12. Privacy and security
Disclose Google Gemini processing and free-tier terms accurately; require acknowledgment before
sending; never ask for names, phone numbers, email or sensitive data in chat; warn against it;
contact details only in the existing forms; avoid storing conversations; sanitise logs and errors;
limit message length and history; resist prompt injection; validate AI-generated parameters; render
safely. The AI never accesses customer records, admin information, secrets or privileged database
operations. Do not weaken RLS, authentication or authorization.

## 13. Public demonstration
Khmer and English starters, for example: "Find a villa in Phnom Penh under $300,000", "Show me
apartments available for rent", "Compare properties in Kampot and Siem Reap", "Find a
three-bedroom family home", "Find properties suitable for my budget". Clear availability states and
a working non-AI fallback.

## 14. Testing
Cover English, Khmer and mixed conversations; multi-turn context; criteria extraction; grounded
recommendations; comparison; no matches; malformed AI output; prompt injection; unauthorised access;
outages and rate limits; public limits; privacy acknowledgment; fallback; mobile; enquiry and
viewing integration. Mock Gemini in routine tests. No live requests until the key is configured and
testing approved; then live English and Khmer tests verified against Supabase. Run lint, types,
unit, integration, browser tests and build.

## 15. Documentation
README and PROJECT_PLAN: architecture, conversation workflow, qualification logic, grounding,
Gemini configuration, environment variables, privacy and security, limits and cost control,
fallback, screenshots, results, limitations. Roadmap: Phase 6 AI concierge, Phase 7 final SEO,
performance, security and deployment audit.

## 16. Milestones
Commit each separately after testing: 6A chat interface; 6B qualification and retrieval; 6C Gemini
and bilingual communication; 6D deterministic fallback and workflow integration; 6E security,
privacy, limits and testing.

## Final constraints
Preserve the website and CRM and Phase 4 automation; strictly free tier; no AnyChat or Make.com;
never expose credentials; never allow fabricated recommendations; core application must not depend
on AI; no push, merge or deploy without approval; do not claim live AI integration before verifying
it. Finish with a report, screenshots, test results, commit summary, configuration instructions and
limitations, then stop for review.
