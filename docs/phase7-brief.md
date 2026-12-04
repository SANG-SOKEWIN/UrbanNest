# Phase 7 brief: Final Production Readiness Audit

Saved as received from the project owner, in three parts, on 2026-12-04. Part 2 was sent
twice; the complete second version is kept.

---

Proceed to Phase 7 of UrbanNest Cambodia: Final Production Readiness Audit.
Phases 1–6 are complete.
Live website: https://urbannest-five.vercel.app
CRM demonstration: https://urbannest-five.vercel.app/demo/admin
GitHub: https://github.com/SANG-SOKEWIN/UrbanNest
This is Part 1 of 3. Do not begin implementation until all three parts have been received.
1. Project preparation

* Inspect the current main branch and production deployment.
* Create a feature/production-readiness branch.
* Review all existing functionality, documentation and known limitations.
* Establish a baseline for performance, accessibility and automated testing.
* Preserve existing designs, functionality and production records.

2. Search engine optimization
Audit and improve:

* Page titles and meta descriptions.
* Canonical URLs.
* Open Graph metadata.
* Social media sharing previews.
* Dynamic property detail metadata.
* Sitemap.xml.
* Robots.txt.
* Heading hierarchy.
* Semantic HTML.
* Descriptive image alt text.
* Internal navigation and links.
* Custom 404 pages.
* Favicon and application branding.

Add appropriate structured data where accurate.
Do not present UrbanNest as a genuine operating real estate agency in search results. Preserve its fictional portfolio demonstration disclosure.
Prevent private administrative pages and authentication routes from being indexed. Do not treat robots.txt as a security mechanism.
3. Performance optimization
Run Lighthouse audits against the production website and relevant local pages.
Audit:

* Homepage
* Property listings
* Property detail pages
* Public CRM demo
* AI concierge interface

Review and optimize:

* Largest Contentful Paint.
* Interaction to Next Paint, where measurable.
* Cumulative Layout Shift.
* Image sizes and formats.
* Font loading.
* JavaScript bundle sizes.
* Unnecessary client-side rendering.
* Database query efficiency.
* Caching strategies.
* Lazy loading.
* Third-party API requests.

Aim for Lighthouse scores of 90 or higher across performance, accessibility, best practices and SEO where practical.
Report actual scores before and after optimization. Do not manipulate metrics or remove useful functionality merely to increase a score.
4. Accessibility and responsive design
Test:

* Keyboard navigation.
* Visible focus indicators.
* Screen-reader labels.
* Color contrast.
* Form validation.
* Custom dropdowns.
* Dialog focus management.
* Chart accessibility.
* Reduced-motion preferences.
* Mobile navigation.
* Khmer typography and character rendering.

Inspect the website and dashboard at 390px, 768px, 1024px, 1280px and 1440px widths.
Test Chrome, Safari and Firefox where available.
Fix meaningful visual and functional defects without redesigning the approved interfaces.
Wait for Parts 2 and 3 before implementing.

---

This is Part 2 of 3 of the Phase 7 brief.
5. Security audit
Perform a comprehensive defensive security review of:

* Supabase Row Level Security policies.
* Authentication and session management.
* Administrator authorization.
* Server-side API authorization.
* Public demo isolation.
* Environment variable handling.
* Git history and credential exposure.
* Input validation.
* Cross-site scripting protection.
* Cross-site request forgery protection where applicable.
* SQL injection prevention.
* Rate limiting.
* Dependency vulnerabilities.
* Security headers.
* Error message handling.
* CSV export formula injection protection.

Verify that anonymous users cannot retrieve private leads, appointments, notification logs or administrator records.
Confirm that privileged Supabase credentials, Telegram tokens, Gemini API keys and tester access codes are not exposed through browser bundles, logs or public repository files.
Do not perform destructive security testing against production.
Do not weaken existing protections to resolve functional issues.
6. AI concierge audit
Verify:

* English conversations.
* Khmer conversations.
* Mixed-language conversations.
* Multi-turn context.
* Accurate customer qualification.
* Database-grounded recommendations.
* Property comparison.
* No-result handling.
* Privacy acknowledgment.
* Public AI usage limits.
* Daily quota protection.
* Prompt injection resistance.
* Malformed AI response handling.
* Gemini outage handling.
* Deterministic fallback.

Confirm that the AI cannot access private customer records, modify database records or trigger unauthorized administrative actions.
Review current Gemini free-tier limits and privacy terms against official documentation.
Ensure that paid billing remains disabled.
Use mocked responses for routine tests and obtain approval before additional live API tests.
7. Business automation audit
Verify the complete workflow:
Customer inquiry → server validation → Supabase persistence → Telegram notification → administrative CRM.
Test:

* Property inquiries.
* Consultation requests.
* Viewing requests.
* Duplicate submission prevention.
* Consent refusal.
* Invalid input.
* Database failure.
* Telegram failure.
* Notification retries.
* Lead status changes.
* Viewing appointment management.

Ensure notification failures never cause saved customer records to be lost.
Preserve the existing restricted live submission mode and public demonstration mode.
Use fictional records for all tests.
8. Administrative dashboard audit
Verify:

* Administrator sign-in and sign-out.
* Protected routes.
* Property creation and editing.
* Publishing and archival.
* Lead management.
* Sales pipeline.
* Appointment management.
* Notification monitoring.
* Analytics calculations.
* CSV exports.
* Public demo isolation.
* Responsive layouts.

Confirm that analytics are calculated correctly and do not display fabricated metrics in the private dashboard.
9. Regression testing
Run the complete existing test suite, including:

* ESLint.
* Type checking.
* Unit tests.
* Database integration tests.
* Browser tests.
* Production build.

Add regression tests for any defects discovered.
Clearly distinguish mocked, local database and production verification results.
Do not claim that a feature passed unless it was actually tested.
Wait for Part 3 before implementing.

---

This is Part 3 of 3 of the Phase 7 brief. You now have approval to begin the local audit and implementation.
10. Deployment audit
Review the existing Vercel production configuration.
Verify:

* Correct GitHub repository and production branch.
* Next.js framework configuration.
* Required environment variables.
* Production and preview environment separation.
* Supabase connectivity.
* Telegram configuration.
* Gemini configuration.
* Build logs.
* Runtime errors.
* Deployment security.
* Appropriate caching behavior.

Do not expose environment variable values in reports.
Do not modify hosted database records, production configuration or paid service settings without approval.
Prepare any necessary deployment changes and explain their purpose.
11. GitHub repository improvements
Review and improve:

* Repository description.
* Technology topics.
* README presentation.
* Installation instructions.
* Project architecture documentation.
* Contribution guidelines.
* Environment variable examples.
* Test commands.
* Project roadmap.
* Image attribution.
* Known limitations.

Ensure the repository accurately represents the development process and AI-assisted contributions.
Do not fabricate commit history, test results or implemented features.
12. Professional project documentation
Create or update:

* README.md
* PROJECT_PLAN.md
* docs/ARCHITECTURE.md
* docs/SECURITY.md
* docs/TESTING.md
* docs/DEPLOYMENT.md
* docs/FINAL_AUDIT.md

Include:

* Project overview and business objectives.
* Technology stack.
* System architecture diagram.
* Database entity relationship diagram.
* Customer acquisition workflow.
* Telegram notification workflow.
* AI concierge architecture.
* Authentication and authorization.
* Security and privacy architecture.
* Accurate performance metrics.
* Actual testing results.
* Deployment instructions.
* Known limitations.
* Future improvements.

Capture updated screenshots of:

* Homepage.
* Property discovery.
* Property detail pages.
* AI concierge in English.
* AI concierge in Khmer.
* Public CRM overview.
* Sales pipeline.
* Analytics.
* Mobile website and dashboard.

Ensure screenshots contain no credentials or real customer information.
13. Portfolio and interview preparation
Create docs/PORTFOLIO.md containing:

* A concise project description.
* Three strong CV bullet points.
* A technical project summary.
* An explanation of the business problem.
* An explanation of the automation workflow.
* An honest description of AI-assisted development and my role.
* Ten likely technical interview questions with answers.
* A three-minute live demonstration script.
* A list of skills demonstrated by the project.

Ensure all statements are supported by implemented and verified functionality.
14. Final implementation report
Report:

* Issues discovered.
* Issues fixed.
* Remaining limitations.
* Before-and-after Lighthouse scores.
* Automated test results.
* Security review results.
* Production verification results.
* Git commit summary.
* Final project structure.
* Any remaining deployment steps.

Classify unresolved issues as critical, high, medium or low priority.
Do not declare the project production-ready while unresolved critical security or functionality issues remain.
15. Implementation milestones
Complete Phase 7 in this order:

* 7A: Baseline audit.
* 7B: SEO and performance optimization.
* 7C: Accessibility and responsive improvements.
* 7D: Security and AI reliability audit.
* 7E: End-to-end regression testing.
* 7F: Documentation and portfolio preparation.
* 7G: Final deployment verification.

Make logical Git commits after each completed milestone.
Save the full Phase 7 brief in docs/phase7-brief.md.
Final constraints

* Do not add unnecessary new features.
* Preserve all functionality and approved visual designs.
* Stay strictly within free-tier services.
* Never expose credentials.
* Never delete existing production records.
* Do not push, merge, deploy or publish releases without my approval.
* Do not fabricate metrics, test results or security guarantees.
* Document every meaningful unresolved limitation.

Once the local audit is complete, present the final report and request approval for pushing, merging and production deployment verification.
After production verification, prepare a v1.0.0 release for my approval.
This is the final planned development phase of UrbanNest.
You may now begin.
