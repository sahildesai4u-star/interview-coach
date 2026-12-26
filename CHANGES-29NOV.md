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

## Makeover, logo B and new pricing (30 Nov)
- New look: light theme, Plus Jakarta Sans headings, score-ring logo (wordmark "prove" + ring), sidebar app layout for candidates, employers and admins, focus mode for interviews and onboarding.
- Rebuilt: homepage (both sides), candidate dashboard (readiness score, trend, countdown), employer overview (stats, funnel table), admin overview (KPIs, 14-day revenue chart, unlock rate), pricing page (new, both sides), Plan & usage, English test hub, CV Studio header, role page tabs, legal pages, login.
- Prices: audio ₹79, video ₹149, first paid report ₹19 once per account, 5-audio pack ₹299, 5-video pack ₹549, CV rewrite ₹99, extra ATS check ₹19, English retest ₹99. Blanket 50% launch offer switched off (Admin > Offers can still run one).
- New: Interview Week Pass ₹299 (7 days, 10 reports, 1 CV rewrite, 1 English retest); Proveo Verified certificate ₹149 (/verified, public link /v/...); interview date with countdown; locked reports now show a free preview (top fix, first answer's feedback, blurred skill scores).
- Employers: instant 14-day free trial at /employers/start (25 screens, 5 interviews, 10 tests, one per account), "Tests only" plan ₹1,999/month (150 tests), test pack ₹999 (30 tests), per-interview value on plans, annual billing (10 months for 12) arranged on request.
- Database: migration-015 (applied).
- To reverse: revert the merge of branch "makeover"; prices live in src/lib/config.ts.

## Support tickets by email (30 Nov)
- Every new ticket and every customer reply (website or email) emails support@proveo.in. Replying to that email in the mailbox posts the reply on the ticket and emails the customer.
- Team replies on the website are emailed to the customer; the customer can reply by email and it lands on the ticket.
- Emails to support@proveo.in become tickets (no account needed) once the mailbox forwards a copy to inbox@reply.proveo.in. Messages from email show "by email" in the thread.
- Inbound: /api/inbound/email (Brevo inbound parsing, protected by INBOUND_EMAIL_SECRET). Admin > AI health check has "Connect inbound email".
- Database: migration-016 (applied). To reverse: revert the commit "Support tickets by email".

## Growth: guides, share cards, tracking (3 Dec)
- /interview-questions and 10 role guides (customer support, BPO voice, team leader, operations manager, sales, HR/recruiter, freshers, back office, software developer fresher, accountant) with tips, a sample answer, mistakes, FAQ markup for Google, and "practise free" buttons. Linked from the menu, footer and sitemap. Content is in src/lib/interview-guides.ts.
- Share cards: "Share my score" on interview results and the English test page makes a square image (score, role or band, proveo.in). Owner only, no name on the card. Links carry utm_source=share.
- Visitor tracking without cookies: /api/track records page, source, device and country (no IP, no IDs); sign-up source saved on new accounts. Admin > Traffic shows visits, sign-ups, paying customers and revenue by source. Privacy policy updated. Database: migration-017 (applied).
- The "operated by" line with the owner's name was removed from the site-wide footer; the legal name stays only in the Terms, as payment and consumer rules require.
- Fix: the login guard no longer treats /interview-questions as a private page.
