# Setup guide — Interview Coach

Everything here goes on your **personal** accounts, kept separate from Sterling.
Steps take about 45 minutes in total and can be done from a laptop or phone browser.

## 1. GitHub — the code's home (5 min)
1. github.com → **New repository** → name `interview-coach` → **Private** → Create (leave it empty).
2. Tell Claude it's created. Claude pushes the code there.

## 2. Supabase — database, login and CV storage (10 min)
1. supabase.com → **New project** (not the Sterling one). Name `interview-coach`, region **Mumbai (ap-south-1)**, save the DB password somewhere safe.
2. **SQL Editor → New query** → paste all of `supabase/schema.sql` → **Run**. You should see "Success".
3. **Project Settings → API**: copy the **Project URL**, the **anon public** key and the **service_role** key (keep this one secret).
4. **Authentication → URL Configuration**:
   - Site URL: your Vercel URL from step 5 (update later)
   - Redirect URLs: add `http://localhost:3000/**` and `https://<your-vercel-url>/**`

## 3. Google sign-in (15 min)
1. console.cloud.google.com → create project `Interview Coach`.
2. **APIs & Services → OAuth consent screen** → External → app name, your email → save. Publish the app when ready to launch.
3. **Credentials → Create credentials → OAuth client ID** → Web application.
   - Authorised redirect URI: `https://<your-supabase-project>.supabase.co/auth/v1/callback`
4. Copy the **Client ID** and **Client secret** → Supabase **Authentication → Providers → Google** → enable, paste, save.

Email sign-in links work out of the box (Supabase's built-in email has a low hourly limit; we'll add a proper email sender before launch).

## 4. Anthropic key — separate from Sterling (5 min)
1. console.anthropic.com → **Settings → Workspaces → Create** `Interview Platform`.
2. Open it → **API Keys → Create Key** → copy it.
3. **Spend limits** → set a monthly cap (start with $10).

## 5. Vercel — puts the site online (10 min)
1. vercel.com → **Add New → Project** → import `interview-coach` from GitHub.
2. **Environment Variables** — add each line from `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `ANTHROPIC_API_KEY`, `CLAUDE_MODEL=claude-sonnet-5-5`, `CLAUDE_FAST_MODEL=claude-haiku-5-5`
   - `NEXT_PUBLIC_APP_NAME` (your brand name), `NEXT_PUBLIC_SITE_URL` (the Vercel URL)
   - `DEV_FREE_UNLOCK=true` (testing only — set to `false` before launch)
3. **Deploy**. Then put the Vercel URL into Supabase (step 2.4).

## 6. Later, before launch
- **Razorpay** (UPI + cards): sign up with PAN + bank account once the site has its Terms, Privacy and Refund pages (Claude writes these). Add `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` to Vercel, set `DEV_FREE_UNLOCK=false`.
- **Domain**: buy one (~₹1,000/yr) and connect it in Vercel.

## What's built so far (milestone 1)
- Landing page with pricing
- Sign in with Google or an email link
- Profile: target role, experience, industry, language, CV upload (PDF/Word) → AI reads the CV
- Free chat interview: 6 questions built from the CV and target role
- AI scoring → overall score shown free; full report (skill scores, per-question feedback, better sample answers, next steps) behind payment for paid modes
- Razorpay payment flow (UPI/cards), ready once keys are added
- Cost guards: 3 free chat interviews a day; one unpaid paid-mode report at a time

## Next milestones
2. Audio interview (₹49): speech-to-text, pauses, pace, filler words, tone
3. Video interview (₹99): posture, eye contact, gestures, composure (analysed on the user's phone)
4. Free CV builder, Terms/Privacy/Refund pages, then launch
