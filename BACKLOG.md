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
17. **Bug: "We didn't catch any speech, record again"** keeps appearing for a candidate (reported by Sahil's wife). Investigate speech capture: browser and device support (Safari/iOS, Firefox, in-app browsers), microphone permission, the en-IN language setting, silence detection, and a fallback to typing or server-side transcription. **Details (25 Nov):** Chrome on Android; it happened on some questions only, others recorded fine. So intermittent, not a missing feature: suspect Chrome's speech recognition ending early or on silence/network hiccups, restart handling, or the transcript being read before final results arrive. Add server-side transcription of the recording as a fallback.
