# Build plan — "For Employers" (recruiter side)

Hand this to a fresh session. Each chunk is independent and testable. Build them in
order, one chunk per session, running `/clear` in between. Sonnet is the right model
for all four chunks — the architecture below is already settled.

## Context a fresh session needs

- Next.js 15 App Router + TypeScript + Tailwind v4 (use `@utility`, NOT `@layer components`).
- Supabase for Postgres/Auth/Storage. **Row Level Security is the paywall** — never
  rely on UI checks alone. Pattern to copy: `supabase/migration-003.sql`.
- Claude calls go through `src/lib/claude.ts` only. Use the existing `structured()`
  helper (it retries once and has a JSON fallback). `tool_choice` must stay `{type:"auto"}`.
- Pricing/branding constants live in `src/lib/config.ts`. Never hardcode a price in a page.
- Protected routes are listed in `PROTECTED` in `src/middleware.ts` — add `/employers` there.
- Existing patterns to copy rather than reinvent: an API route (`src/app/api/cv/ats/route.ts`),
  a page with a loading skeleton (`src/app/dashboard/`), an admin-gated route
  (`src/lib/admin.ts` → `requireAdmin()`).

## Three safeguards — these are requirements, not suggestions

1. **Candidate consent.** Before a candidate starts an invited interview, show a clear
   notice that the hiring firm uses AI to review their CV and interview, and record
   their acceptance (timestamp + invite id). India's DPDP Act expects this.
2. **Score assists, never decides.** No automatic rejection anywhere in the code. A
   recruiter can always open any CV, including below-threshold ones. Below-threshold
   candidates are hidden by a filter, never deleted.
3. **Body-language scores stay with the candidate.** The recruiter-facing report must
   NOT include eye_contact_pct, upright_pct, smile_pct, blink_rate, head_movement or
   gesture_activity. Recruiters see answer quality, role knowledge and communication
   only. Those metrics are coaching signals; as hiring criteria they penalise nerves,
   disability and bad webcams. Enforce this in the query/serialiser, not just the UI.

---

## Chunk 1 — Database (`supabase/migration-006.sql`)

Tables (all with RLS on):

- `organizations` — id, name, slug, status (`pending`/`active`/`suspended`), plan
  (`trial`/`starter`/`growth`/`enterprise`/`payg`/`founding`), included_interviews,
  included_screens, used_interviews, used_screens, period_start, created_at.
  Rows are created by an admin only (approval gate).
- `org_members` — org_id, user_id, role (`owner`/`recruiter`), unique(org_id,user_id).
- `org_roles` — the job openings: org_id, title, jd_text, questions jsonb,
  questions_locked bool, threshold int default 70, created_by, created_at.
- `cv_screens` — org_role_id, candidate_name, candidate_email, storage_path,
  match_pct int, summary text, missing_must_haves jsonb, status
  (`screened`/`invited`/`started`/`completed`), created_at.
- `candidate_invites` — token (unique, random 32 bytes hex), cv_screen_id, org_role_id,
  interview_id nullable, consent_at nullable, expires_at, created_at.

RLS: a member sees only rows whose org_id is in their `org_members`. Add a
`security definer` helper `is_org_member(org_id uuid)` and use it in the policies —
copy the style of the existing admin helpers in migration-003.
Add `consume_org_quota(org_id, kind)` as a `security definer` RPC so quota can't be
bypassed from the client.

Test: run it in the Supabase SQL editor, then confirm a non-member gets zero rows.

## Chunk 2 — Bulk upload + ATS scoring

- `/employers/roles/new` — title + JD paste → calls Claude to draft questions →
  recruiter edits → "Lock questions" sets `questions_locked`.
- `/employers/roles/[id]` — dropzone for 20–50+ CVs (PDF/DOCX). Reuse the extraction
  in `src/lib/cv.ts` (`unpdf` + `mammoth`).
- `/api/employers/screen` — accepts a batch, **processes serially or in small batches
  of 5**, calls `atsReview`-style scoring per CV against the JD, writes `cv_screens`.
  Return progress so the UI can show "12 of 40 screened". Charge one screen of quota
  per CV via `consume_org_quota`.
- Ranked table with match %, one-line reason, missing must-haves, and a threshold
  slider (default 70) that filters the view only.

Cost note: CV screening measured at well under ₹1 per CV, so a 50-CV batch is ~₹30.
Keep a per-org daily cap (suggest 500 screens/day) as an abuse guard.

## Chunk 3 — Invites + locked interviews

- "Invite shortlisted" button → creates a `candidate_invites` row per candidate at or
  above the threshold → sends email via the existing Brevo sender.
- `/invite/[token]` — public page (not in `PROTECTED`). Shows the firm's name, the role,
  the consent notice. Candidate accepts → `consent_at` is set → an interview is created
  with `questions` copied from the locked set and marked as org-sponsored (no payment).
- The org pays, so the candidate never sees a paywall on an invited interview. Set the
  interview as already unlocked at creation, and consume one interview of org quota.
- Expiry: 14 days. An expired token shows a friendly page, not an error.

## Chunk 4 — Recruiter dashboard + pricing

- `/employers` — per role: invited / started / completed counts, and each completed
  candidate's report **with the body-language fields stripped** (safeguard 3).
- `/employers/billing` — plan, included vs used, and the pricing table. This page is
  behind login by design: commercials must not be publicly visible.
- Landing page: add "For Candidates" / "For Employers" tabs at the top. The Employers
  tab describes the capability and has a "Request access" form → creates a pending
  organization for admin approval. **No prices on the public page.**
- Admin: a page to approve pending organizations, set plan and included amounts, and
  reset the period.

### Pricing to seed (from `src/lib/config.ts`, add an `ORG_PLANS` block)

| Plan | Price | Interviews | Screens |
|---|---|---|---|
| trial | 0, 30 days | 10 | 100 |
| starter | 4999/mo | 100 | 1000 |
| growth | 11999/mo | 300 | 3000 |
| payg | 2499 one-off | 50 | 500 |
| founding (Sterling) | 5999/mo | 100 | 1000 |

Overage: ₹40 per interview, ₹2 per CV (Sterling: ₹30 / ₹2). Enterprise is custom —
no self-serve row.

Underlying AI cost measured at ~₹6–10 per video interview and under ₹1 per CV screen,
so every tier above has healthy margin even before fixed costs are covered.

## After the four chunks

- Microsoft login (Azure app registration → Supabase provider). Small, independent.
- LinkedIn login — needs a LinkedIn company page for Interviewly first.
- Enterprise SSO (Okta etc.) — needs Supabase paid plan. Defer until a client asks.
