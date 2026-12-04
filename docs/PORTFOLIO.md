# Portfolio and interview notes

Everything here refers to what the repository implements. Limits are in
[FINAL_AUDIT.md](FINAL_AUDIT.md). Read the answers, check them against the code, and put them
in your own words before an interview.

## Description

UrbanNest Cambodia is a fictional real estate platform: bilingual property discovery, lead
capture with Telegram alerts, a CRM dashboard and an AI-assisted property concierge. Built with
Next.js, TypeScript and Supabase, using AI-assisted development.

## CV bullets

- Delivered a full-stack real estate demo (Next.js, TypeScript, Supabase, Vercel) by directing
  AI-assisted development in seven phases, reviewing and testing each before release.
- Shipped a lead workflow with server validation, Row Level Security, Telegram alerts and a CRM
  with pipeline, appointments, analytics and CSV export.
- Launched an English and Khmer property concierge on Google Gemini's free tier, grounded in the
  database, with usage limits and a non-AI fallback; found defects in live testing that
  automated tests had missed.

## Technical summary

Server-rendered Next.js application over PostgreSQL. Row Level Security protects data; writes
that need privilege go through narrow database functions. Integrations (Telegram, Gemini) run on
the server and fail safely. Covered by unit, database and browser tests, with stand-ins for
external services.

## The business problem

A small agency loses enquiries that arrive in different places, follows up late and cannot see
which listings attract interest. UrbanNest shows one path from discovery to a tracked lead.
It is a demonstration: no real agency or customer is involved.

## The automation workflow

A visitor submits a form. The server validates it and checks consent. One database transaction
saves the lead, any viewing request and a pending notification. The server then sends a Telegram
alert without contact details and records the result; failures stay for retry. Staff move the
lead through the pipeline and schedule viewings, and the database refuses overlapping ones.

## AI-assisted development and my role

Claude Code (an AI coding assistant) wrote the code, tests and documentation from my briefs.
I defined requirements and constraints, set up the accounts and secrets (GitHub, Supabase,
Vercel, Telegram, Google AI Studio), approved every push and deployment, and tested the product
by hand. My testing found real defects, for example Khmer text spaced letter by letter, replies
changing language after the fact, and a district abbreviation the chat did not understand.
Commits with AI-written changes carry a `Co-Authored-By` trailer. Phases 1 and 2 predate version
control, so their commits group finished code and are not a step-by-step history.

## Ten interview questions

1. **How do you stop visitors reading enquiries?** Row Level Security with no anonymous policy on
   private tables, plus no table privileges. Writes go through a function only the server's
   secret key can run.
2. **Why check authorization three times?** The proxy is a convenience redirect, the server check
   protects each page and action, and database policies hold even if application code is wrong.
3. **What happens if Telegram is down?** The lead is already saved with a pending notification.
   It is marked failed and can be retried, up to five attempts.
4. **How are duplicate submissions handled?** Each form carries one key; a repeat returns the
   first record and sends no second alert.
5. **How do you stop the AI inventing properties?** It only returns structured search criteria.
   Replies come from templates and database rows.
6. **What did live AI testing teach you?** Gemini left optional fields out even when the message
   stated them, which the mock never did. All fields are now required and a keyword parser fills
   gaps.
7. **How do you control AI cost?** Free tier without billing, plus per-visitor, per-minute and
   daily limits counted atomically in the database. If the check fails, no request is made.
8. **How is the public CRM demo safe?** It uses generated data and gets no actions; a test fails
   if its imports can reach the database or services.
9. **What did you improve for performance?** The listings page had a layout shift of 0.30 from a
   short loading screen, and a lazy-loaded first photo. Both were fixed; local mobile score went
   from 80 to 98.
10. **What would you do before real use?** A real privacy review, paid AI terms, monitoring, a
    script-restricting Content Security Policy, scheduled notification retries, backups, and
    testing on Safari, Firefox and real devices.

## Three-minute demonstration

| Time | Show | Say |
| --- | --- | --- |
| 0:00 | Home page | Fictional agency; portfolio project; AI-assisted |
| 0:20 | Search by city and type, open a home, save it | Filters run in the database and live in the URL |
| 0:55 | Concierge: decline AI first, then agree and ask in English and Khmer | It answers from the database; works without AI |
| 1:40 | Request a viewing without a code | Public mode stores nothing; testers' entries trigger Telegram |
| 2:05 | `/demo/admin`: pipeline, appointments, analytics | Read-only, fictional; the real one needs sign-in |
| 2:40 | README and tests | Security rules, test counts, known limits |

Try the chat shortly before a live demonstration: free models and limits can change, and a free
database can be paused when idle.

## Skills demonstrated

Requirements writing and review · AI-assisted delivery · Next.js and TypeScript · PostgreSQL and
Row Level Security · authentication and authorization · API integration (Telegram, Gemini) ·
business process automation · accessibility and performance work · automated testing · Git
workflow · deployment on Vercel and Supabase.
