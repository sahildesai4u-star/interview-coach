# Changes made 29 Nov 2026 (so any can be reversed)

## Decisions applied
- GST: ORG_GST_PERCENT default 0 (not registered). Billing copy says "no GST charged". Set ORG_GST_PERCENT in Vercel to bring it back.
- Free ATS check: 1 per rolling 30 days (ATS_FREE_PER_MONTH / ATS_FREE_WINDOW_DAYS in src/lib/config.ts); extra check Rs 10 (ATS_CHECK_PRICE).
- No setup fee anywhere on the site (none was present; nothing added).
- Founding partner plan never named to other employers (billing copy and change-plan error made generic).

## New features
- Invite by email (role > "Invite by email"): name, email, CV, audio/video; 1 interview from allowance; no CV screen; open invites show on the invitee's dashboard banner but not in their history.
- Spoken English test: /tests (candidate), 1 free per account then Rs 49 (ENGLISH_TEST_PRICE); employer-sent tests free for the candidate.
- Employer tests: role > "Tests" tab; aptitude (15 Qs, 20 min) and English; send to role candidates or any typed email; free within 200/day (ORG_DAILY_TEST_CAP). Employers see results; candidates don't see employer-test scores.
- Reminder emails (1 day and 3 days after an unpaid finished interview, only interviews finished in the last 4-6 days), unsubscribe at /unsubscribe. Needs BREVO_API_KEY + BREVO_SENDER_EMAIL.
- With the Brevo key set, all invitations (interview, direct invite, tests) are sent as our own branded email to anyone, account or not.

## Copy and pages
- Homepage: Spoken English test banner, ATS monthly/price line, conditional privacy line; employer page: tests and invite-by-email cards, "Unlimited recruiters" replaced.
- Menus: English test and employer test links. Pricing page: ATS monthly, English test section. Privacy: test answers. Refund: English test attempts.
- Admin: switches grouped Candidate side / Employer side; admin Members panel shows HR logins used.
- Bug fix: /employers/billing crash. /tests added to the signed-in-only routes.

## Database migrations (all applied)
011 ATS credits; 012 direct invites; 013 assessments + English credits; 014 reminder email tracking.

## Rename to Proveo (29 Nov, late)
- Product name changed from Interviewly to Proveo everywhere: APP_NAME and BUSINESS_NAME default (src/lib/config.ts), header logo (letter P), Razorpay checkout and autopay names, email text (invites, nudges), page titles, legal pages (they read APP_NAME), .env.example.
- New: icon.svg (favicon, replaces favicon.ico), social share image (opengraph-image.tsx), robots.ts and sitemap.ts, canonical domain https://proveo.in via NEXT_PUBLIC_SITE_URL, richer page metadata.
- To reverse: revert the commit titled "Rename to Proveo".
