# Backlog (agreed 24 Nov 2026)

## Wed 25 Nov 2026
4. ✅ **Done by Sahil on 25 Nov.** Razorpay goes live. Switch payments from test to live: turn off the free-unlock test mode (`DEV_FREE_UNLOCK`), confirm the live Razorpay keys are the ones in Vercel (Sahil enters keys himself), run one real low-value payment end to end, and confirm receipts and unlocks.

## On or after Sun 29 Nov 2026
1. **Navigation after sign-in.** The For Candidates / For Employers / Pricing menus show only on the public homepage. Signed-in candidates, employers and admins see only their own navigation.
2. **Plan user guide for admins.** A page or panel in Admin that explains every employer plan (price, allowances, overage, who it's for), next to the "add employer on a plan" option.
3. **Multiple employer logins.** Several HR users per workspace for Growth, Founding partner and Enterprise plans (Trial, Starter and PAYG stay single-user).
5. **CV Studio limit.** 1 free ATS check per account per week. After that: pay for another check, or buy the ATS rewrite.
6. **Plan changes with effective date (admins).** Super admin and admin can change an employer's plan with an effective date. Admins see when the current plan expires. Employers set up Razorpay autopay; without autopay they must pay the monthly cost on or before the billing date.
7. **Billing override (super admin only).**
8. **Employer self-serve plan change.** "Change plan" lets the employer pick a plan; it takes effect at the next billing date. It also creates a ticket for admins (retention or resolve). The change happens even if no admin acts on the ticket.
9. **Sign-in.** Hide "Change password" for Google (and Microsoft) sign-ins. Add Microsoft login.
10. **Separate employer accounts from candidate accounts** in Admin → Candidates → Accounts.
11. **More employer detail for admins:** email, current plan, due date, expiry date (if cancelling).
12. **Cancellation requests.** Employers raise cancellation as a ticket. They are charged in advance, so access runs to the end of the paid month. Admins can try retention before or after that date, then activate or deactivate.
13. **Feature switches:** more employer options, grouped into Candidate side and Employer side.
14. **Aptitude test and English (Versant-style) test for employers.** Employers can send candidates an aptitude test and a spoken-English test, alongside or instead of the AI interview. Use our own name for the English test: "Versant" is Pearson's trademark.
15. **Free English test for candidates.** Each candidate gets 1 free English (Versant-style) test; more are paid. To confirm: 1 per account, or 1 per week like the ATS check?
16. **Invite anyone to an AI interview directly.** The employer types a name and email, uploads that person's CV themselves, and chooses video or audio. The candidate gets the email invite and takes the interview without uploading anything. Today an invite has to start from a screened CV on the board; this adds a direct "Invite a candidate" route. **Decided (25 Nov):** it is a one-off invite. It uses 1 interview from the employer's allowance (no CV screen charged, nothing charged to the candidate). It does not appear in the candidate side of the product (no candidate dashboard, no candidate account listing); the person exists only as that employer's invitee.
17. ✅ **Bug: "We didn't catch any speech, record again"** (fixed 29 Nov, needs a real-phone check). Causes found in `speech.ts` / `voice-interview.tsx`: (a) the answer text was read the instant Done was tapped, before Chrome delivered the final words (short answers came back empty); (b) when Chrome ended a session early the restart failed silently and nothing listened for the rest of the answer; (c) Android repeats/resets results, so text could duplicate; (d) the recogniser started last, after the level meter, so it was the one starved of the mic. Fixed: stop waits for the last words, restarts retry with backoff, the whole session text is rebuilt on each event, the recogniser starts first. New fallbacks: the review screen now offers "Type your answer" with a specific hint (blocked / network / mic busy), typed answers are flagged to employers, and a server transcription fallback exists but is OFF until `TRANSCRIBE_API_KEY` is set in Vercel (any OpenAI-compatible provider; privacy, about and invite wording switch automatically).
18. **Nudge candidates who finish an interview but don't pay** (added 29 Nov). Automated soft nudge about the pending result. Email first: 1st nudge about a day after the interview, 2nd after about 3 days, then stop; also stop once they pay or opt out; every email has an unsubscribe link and never shows scores beyond "your result is ready". WhatsApp Business message later: needs Meta business verification, an approved message template and explicit candidate opt-in (add a consent tick at sign-up). Employer-sponsored interviews are excluded (candidates get no report for those).


## Status, 29 Nov 2026 (evening)
- DONE: 1-13, 17 (see earlier commits), 16 direct invite by email, 14/15 spoken English test + employer aptitude test, 18 nudge emails (email part).
- Decisions: not GST registered (ORG_GST_PERCENT default 0); free ATS check 1 per 30 days, extra check Rs 10; no setup fee anywhere on the site; Founding partner plan only visible to the org on it.
- Open: WhatsApp Business nudges (needs Meta business verification, approved template, opt-in at sign-up); Microsoft login (needs Azure app); Razorpay autopay (waiting for Subscriptions approval); transcription provider key for the speech fallback.
- Needs BREVO_API_KEY + BREVO_SENDER_EMAIL in Vercel before nudge emails send.
