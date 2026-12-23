# Proveo: handover for an independent second-AI review

Prepared 3 Dec 2026 for a second reviewer (Gemini). Repository: `sahildesai4u-star/interview-coach` (branch `main`). Live site: https://proveo.in.

**What we want from you:** an independent check of security, correctness and broken flows. Please challenge what is written here rather than trust it: open the code, find what we missed, and report each issue with file, line, a concrete failure scenario and a suggested fix. Rank findings by severity (critical / high / medium / low). Section 9 lists the specific questions we most want answered.

---

## 1. What Proveo is

An Indian job-readiness and hiring platform with two sides:

- **Candidates (B2C):** AI mock interviews (chat, audio, video) built from their own CV and target role; a spoken English test; CV Studio (ATS score + paid ATS-friendly rewrite); "Proveo Verified" shareable certificate; interview guides by role.
- **Employers (B2B):** organisations ("workspaces") that rank uploaded CVs against a job description, send aptitude or spoken English tests by email, run consistent AI interviews with locked question banks, compare candidates on a board and share reports. Self-serve 14-day trial, monthly plans, pay-as-you-go pack, test packs.
- **Admins:** internal console for accounts, payments, tickets, employer orgs, feature switches, offers, traffic and health checks. Two levels: `support` and `super`.

AI feedback is guidance only; hiring decisions stay with people (stated on the site and in prompts).

## 2. Architecture

| Layer | Technology |
| --- | --- |
| Web app | Next.js 15.5 App Router, React 19, TypeScript, Tailwind v4. Server components + route handlers under `src/app/api/**/route.ts`. |
| Hosting | Vercel (Hobby plan), region `sin1`. Crons in `vercel.json`: `/api/cron/reminders` daily 04:30 UTC, `/api/cron/billing` daily 03:00 UTC. |
| Database / auth / storage | Supabase (Postgres + RLS, Auth, Storage). Project ref `hxfiywgevfngcwyfvxwj`. Private buckets `cvs` (candidate CVs) and `org-cvs` (employer uploads). |
| AI | Anthropic Claude via raw HTTPS in `src/lib/claude.ts` (structured outputs, `output_config.format`). Models from env: `CLAUDE_MODEL` (default `claude-sonnet-5-5`), `CLAUDE_FAST_MODEL` (default `claude-haiku-5-5`). |
| Speech | Browser speech recognition on device (`src/lib/client/speech.ts`). Optional server fallback transcription (`src/lib/transcribe.ts`, OpenAI-compatible endpoint) only when live captions caught nothing; audio is never stored. |
| Video analysis | MediaPipe Tasks Vision in the browser (eye contact, posture). Video never leaves the device; only numeric metrics are sent. |
| Payments | Razorpay Orders + Checkout (one-off purchases, employer plan payments), Razorpay Subscriptions for employer autopay. |
| Email | Brevo transactional API (`src/lib/email.ts`). Inbound email-to-ticket built but dormant (DNS not yet configured). |

Key libraries: `@supabase/ssr`, `@supabase/supabase-js`, `@mediapipe/tasks-vision`, `unpdf` and `mammoth` (CV text extraction), `docx` (CV export).

### Supabase clients
- `src/lib/supabase/server.ts` `getUser()`: cookie-based session client (RLS applies).
- `src/lib/supabase/admin.ts` `createAdminClient()`: service-role client (bypasses RLS). Used widely in route handlers **after** the handler checks identity and ownership itself. Reviewing those checks is the main job.
- `src/middleware.ts`: refreshes the session and redirects signed-out users away from protected page prefixes (`/dashboard`, `/verified`, `/onboarding`, `/tests`, `/interview`, `/results`, `/support`, `/admin`, `/cv`, `/employers`). API routes are excluded from middleware and must check auth themselves.

### Environment variables
`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `CLAUDE_MODEL`, `CLAUDE_FAST_MODEL`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `DEV_FREE_UNLOCK`, `TRANSCRIBE_*`, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`, `INBOUND_EMAIL_SECRET`, `CRON_SECRET`, `ORG_GST_PERCENT`, `RAZORPAY_BASE`, `INBOUND_EMAIL_DOMAIN`, `SUPPORT_INBOX`, `NEXT_PUBLIC_SUPPORT_EMAIL`, `NEXT_PUBLIC_BUSINESS_NAME`, `NEXT_PUBLIC_BUSINESS_ADDRESS`, `VERCEL_ENV` (set by Vercel), feature flags `NEXT_PUBLIC_GOOGLE_LOGIN`, `NEXT_PUBLIC_MICROSOFT_LOGIN`, `NEXT_PUBLIC_LINKEDIN_LOGIN`. `.env*` is git-ignored; only `.env.example` is committed.

## 3. Main user flows

1. **Sign-up / sign-in** (`src/components/auth-card.tsx`, used by `/login` and the "how it works" pages `/start/[action]`): email + password, email magic link, Google OAuth; LinkedIn (OIDC, provider `linkedin_oidc`) behind a flag. Callbacks: `/auth/callback` (code exchange) and `/auth/confirm` (token hash). Redirect targets pass through `src/lib/safe-next.ts`.
2. **Get started** (`/start`): chooser "job hunting" vs "hiring" → `/start/practice | english-test | cv-studio | hiring` → sign-up → candidate onboarding (`/onboarding`) or employer instant trial (`/employers/start`). Signed-in users are redirected straight to the action.
3. **Candidate interview:** onboarding uploads a CV (`/api/profile`, ≤5 MB, PDF/DOCX, upload count limit, name-identity lock across CVs) → `/api/interview/start` generates questions → `/api/interview/[id]/answer` saves each answer → `/api/interview/[id]/finish` scores it with Claude → `/results/[id]` shows the overall score free; full report needs payment, a credit, the Week Pass, or the ₹19 first-report price.
4. **Payments (candidate):** `/api/payments/order` computes the amount server-side and creates a Razorpay order + `payments` row (`status = created`) → Razorpay Checkout → `/api/payments/verify` checks the HMAC signature and flips the row `created → paid` with a conditional update, then `fulfil()` (`src/lib/payments.ts`) delivers exactly once. `/api/webhooks/razorpay` handles `order.paid` as a backup delivery, plus subscription events for employer autopay.
5. **English test / aptitude test:** `assessments` rows with a 64-hex token; `/api/assessments/start`, `/[id]/begin` (consent for employer tests), `/[id]/submit` (claims the row first, then scores; English via Claude, aptitude against a server-only answer key in `src/lib/assessments/aptitude-bank.ts`).
6. **CV Studio:** `/api/cv/ats` (free monthly check, then credits), `/api/cv/build` (rewrite; preview free, max 2 unpaid builds/24 h), `/cv/[id]`, `/api/cv/[id]/docx` (paid only).
7. **Employers:** `requireOrg` / `requireOwner` in `src/lib/employers.ts`; quotas via `consume_org_quota` RPC; `/api/employers/screen` (bulk CV upload, ≤4 MB each, PDF/DOCX, ranking by Claude), roles + question bank (`/api/employers/roles`, `/roles/draft`), invites (`/api/employers/invites`, `/direct-invite`, `/invite/[token]/accept`), share links (`/api/employers/share`, `/share/...`), team, billing (`/api/employers/billing/*`), trial (`/api/employers/trial`).
8. **Support:** tickets (`/api/support`, `/api/support/[id]`, admin reply), email notifications to support and customer (`src/lib/ticket-mail.ts`), inbound email to ticket (`/api/inbound/email`, `?key=INBOUND_EMAIL_SECRET`, currently not connected to any mail provider).
9. **Growth:** role guides (`/interview-questions/[slug]`), owner-only share cards (`/api/share-card/[kind]/[id]`), cookieless page-view tracking (`/api/track` → `page_views`), sign-up attribution (`/api/attribution`), admin Traffic page.

## 4. Data model (public schema)

SQL lives in `supabase/schema.sql` and `supabase/migration-002.sql` … `migration-017.sql`, applied by hand in the Supabase SQL editor. **Known gap:** some tables used by the code are not defined in the repo's SQL files (they were created in migrations that are missing from the repo): `ats_checks`, `cv_builds`, `cv_build_results`, `app_settings`, and possibly others. Their live RLS state was checked on 3 Dec 2026 (section 6).

| Table | Purpose | RLS (from repo SQL) |
| --- | --- | --- |
| `profiles` | One row per auth user: name, CV text, target role, credits, pass, admin flags (`is_admin`, `admin_level`), `blocked`, attribution | Select own only. Live check 3 Dec: no update policy, so `is_admin` cannot be set by users. |
| `interviews` | Questions, answers, status, mode, price, `paid`, `org_id` for employer-sponsored | Select own and `org_id is null` |
| `interview_feedback` | Full report | Select own only when paid |
| `payments` | Candidate Razorpay orders (`created` / `paid`) | Select own |
| `support_tickets`, `ticket_messages` | Tickets, email token, source | Select own |
| `admin_actions` | Audit log | No policies (server only) |
| `organizations`, `org_members`, `org_roles`, `cv_screens`, `candidate_invites`, `org_interview_reports`, `org_share_links`, `org_payments` | Employer side | Select for members via `is_org_member` / `is_org_role_member` (security definer helpers) |
| `employer_requests`, `org_pending_members`, `org_billing_admin`, `assessments`, `page_views` | Server only | RLS on, no policies |
| `certificates` | Proveo Verified | RLS on |
| `ats_checks`, `cv_builds`, `cv_build_results`, `app_settings` | CV Studio, settings | Not in repo SQL. Live: owner-only select (results only when paid); `app_settings` RLS on, no policies |

Privileged RPCs (security definer, execute revoked from `public, anon, authenticated`, granted to `service_role`): `use_credit`, `add_credits`, `refund_credit`, `add_ats_credit`, `consume_ats_credit`, `add_english_credit`, `consume_english_credit`, `add_pass`, `add_cv_credit`, `use_cv_credit`, `consume_org_quota`, `refund_org_quota`, `release_org_test`.

Storage: `cvs` bucket policies allow a user to insert/select/update objects under their own `user_id/` prefix; `org-cvs` readable by org members; files are opened through 2-minute signed URLs.

## 5. Payments in detail

- Amounts are always computed on the server from `src/lib/config.ts` and `src/lib/pricing.ts` (launch offer from `app_settings`), never taken from the browser.
- Candidate: order route → `payments(created)` → signature check (`HMAC_SHA256(order_id|payment_id, KEY_SECRET)`, timing-safe compare) → conditional `update ... where status='created' and user_id=me` → `fulfil()`.
- Employer: `/api/employers/billing/pay` (owner only, feature switch, GST from `ORG_GST_PERCENT`) → `org_payments(created)` → `/verify` → `deliverOrgPayment()` (`src/lib/org-payment-delivery.ts`, conditional update, then renew plan / add test pack / start PAYG).
- Webhook `/api/webhooks/razorpay`: HMAC of raw body with `RAZORPAY_WEBHOOK_SECRET`; `order.paid` → same conditional updates as above (backup delivery); `subscription.charged` inserts a unique `org_payments` row keyed on payment id then renews; `halted/cancelled/completed` turns autopay off.
- `DEV_FREE_UNLOCK=true` makes purchases free when Razorpay keys are missing; it is ignored when `VERCEL_ENV=production`.
- Prices (Dec 2026): audio report ₹79, video ₹149, first report ₹19, Week Pass ₹299 (7 days, 10 reports, 1 CV rewrite, 1 English test), Verified ₹149, CV rewrite ₹99, extra ATS check ₹19, English retest ₹99; employer Tests ₹1,999/month, PAYG ₹2,499, Starter ₹4,999/month, Growth ₹11,999/month, test pack ₹999 for 30.

## 6. Security posture (after the 3 Dec 2026 review)

Done:
- Security headers on every response (`next.config.ts`): HSTS (2 years, subdomains), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` (camera/microphone self only), COOP, `poweredByHeader` off. Enforced CSP: `frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'; upgrade-insecure-requests`. A full script/connect/frame CSP is sent as **Report-Only** until checked against Razorpay Checkout, Supabase and MediaPipe.
- Best-effort in-memory rate limits (`src/lib/rate-limit.ts`) on `/api/track`, `/api/attribution`, `/api/employer-requests`, `/api/employers/trial`, `/api/employers/roles/draft`, interview answer/finish, support ticket creation, inbound email. Per Vercel instance, not global.
- Existing per-user cost guards: interview start limits, transcription attempts per interview, 2 unpaid CV builds per 24 h, monthly free ATS check, CV upload count per 30 days, assessment submit claims the row before scoring.
- Prompt injection: every Claude call's system prompt now states that CVs, job descriptions, answers and transcripts are untrusted data whose instructions must be ignored; CV screening also flags `ai_instruction_in_cv`.
- Redirect validation centralised in `src/lib/safe-next.ts` (blocks `//`, `/\`, absolute URLs, control characters) for the login card and both auth callbacks.
- CV pages and DOCX download check `user_id` (and `paid`) explicitly, not only through RLS.
- Stored file `Content-Type` is fixed from the validated extension, never the browser's claim.
- Webhook backup delivery for one-off payments (`order.paid`).
- Aptitude answer key is `server-only`; share cards are owner-only; unsubscribe links are signed; inbound email requires a secret key and per-ticket tokens.

Known open items (please verify and add to):
1. **Live RLS audit, run 3 Dec 2026:** every public table has RLS on; every policy is SELECT-only (no insert/update/delete policies, so users cannot change `profiles.is_admin`, credits or payments through the REST API even though Supabase's default column grants exist); `ats_checks`, `cv_builds` and `cv_build_results` have owner-only select (results only when paid); no public storage buckets. Migration 018 then removed the client upload/update policies on the `cvs` bucket (the server uploads with the service key) and set a 5 MB, PDF/DOCX-only limit on `cvs` and `org-cvs`. Security-definer functions executable by `anon` are only `handle_new_user` (trigger) and `rls_auto_enable` (event trigger), neither callable directly. Please re-check with `supabase/audit-018.sql`.
2. **Cron routes fail open**: `CRON_SECRET` is not set in Vercel (checked 3 Dec), and the check is `if (secret && …)`, so anyone can call `/api/cron/billing` and `/api/cron/reminders`. Fix: set `CRON_SECRET`, then make the check fail closed.
3. **Rate limits are per instance.** A durable limiter (Upstash Redis or a Postgres table) would make them global.
4. **Finish-interview race:** two concurrent `/finish` calls can both run the Claude evaluation before status flips (cost, not correctness). Consider claiming the row first like assessments do.
5. **Employer test pack** adds tests with a read-then-write (`included_tests + 30`); concurrent deliveries could lose an increment. Use an RPC with `included_tests = included_tests + n`.
6. **Razorpay webhook** must have `order.paid` enabled in the Razorpay dashboard and `RAZORPAY_WEBHOOK_SECRET` set, or the backup delivery never runs.
7. **CSP** is Report-Only for scripts/connections; enforce after testing checkout and video interviews.
8. **Vercel Hobby plan** is non-commercial under Vercel's terms; plan to move to Pro once traffic justifies it.
9. Missing migration files (see section 4) mean the repo cannot rebuild the database from scratch.
10. Unsubscribe links are signed with an HMAC keyed on `SUPABASE_SERVICE_ROLE_KEY` (`src/lib/nudges.ts`); a dedicated secret would be cleaner.
11. Email: Brevo domain authentication (SPF/DKIM/DMARC) and inbound parsing are deferred, so ticket emails may land in spam and inbound email does nothing yet.

## 7. Recent changes worth reviewing first (3 Dec 2026)

- `src/app/start/page.tsx`, `src/app/start/[action]/page.tsx`, `src/lib/start-actions.ts`: new "how it works" pages with embedded sign-up; header "Get started" now goes to `/start` (chooser); all signed-out CTAs point to `/start/*`.
- `src/components/auth-card.tsx` (extracted from `/login`), `src/lib/safe-next.ts`.
- `next.config.ts` headers, `src/lib/rate-limit.ts`, `src/lib/org-payment-delivery.ts`, webhook `order.paid`, `src/lib/claude.ts` injection guard.
- LinkedIn login button (`linkedin_oidc`), off until `NEXT_PUBLIC_LINKEDIN_LOGIN=true`.
- Email-ticket system (`src/lib/ticket-mail.ts`, `/api/inbound/email`), traffic tracking, share cards, role guides (late Nov / early Dec).

## 8. How to run locally

```
npm install
cp .env.example .env.local   # fill Supabase, Anthropic, Razorpay test keys
npx next build && npx next start
```
Type-check: `npx tsc --noEmit`. Lint: `npx next lint`. There is no automated test suite yet (a gap worth flagging).

## 9. What we most want you to check

1. **Authorization on every route handler that uses `createAdminClient()`:** does each one prove the caller owns the row (user id, org membership/role, token) before reading or writing? List any that do not.
2. **RLS:** using the repo SQL plus reasoning about the missing tables, could a signed-in user with the public anon key read or change another user's data, or make themselves admin, through the Supabase REST API directly?
3. **Payments:** any way to get something delivered without paying, pay once and get it twice, pay a lower amount, or unlock another user's report? Consider replayed signatures, swapped order ids between users/orgs, PAYG vs plan edge cases, and the webhook path.
4. **Employer isolation:** can one organisation see another's CVs, screens, reports, invites or share links? Are share links unguessable and expiring?
5. **Tokens:** test tokens, invite tokens, ticket email tokens, share links, unsubscribe links: entropy, expiry, single use where needed.
6. **Uploads:** PDF/DOCX parsing of hostile files (zip bombs, huge pages), size limits enforced before reading the whole body, path handling in storage keys.
7. **AI abuse and cost:** ways to make the app call Claude many times cheaply (multiple accounts, parallel requests, long inputs), and prompt-injection paths that could change an employer-facing score.
8. **Auth flows:** open redirects, session fixation, OAuth callback handling, password reset, email-link reuse, admin pages reachable by non-admins.
9. **Privacy (India DPDP Act):** what personal data is stored, where, for how long; whether candidates are told what employers see; whether anything sensitive is logged.
10. **Broken flows:** the new `/start` pages, sign-up → onboarding → first interview → payment → report; employer trial → role → screen → invite → report; mobile layouts.

Please return: a severity-ranked list (file:line, scenario, fix), anything in section 6 you disagree with, and any quick wins.
