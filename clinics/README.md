# Proveo Clinics

Clinics apply, build a three-language site with AI, get `<name>.proveo.in`, and keep it for as long as Autopay is on. This is a separate app: it shares no code, database or sign-in with proveo.in.

- `npm run dev` keeps records in `.data/`, shows sign-in codes on the page and uses a practice bank.
- `npm test` checks the billing, wording and AI fact rules.
- Preview deployments are test copies: practice payments, no emails, a clock that can be moved.

## Settings (Vercel project `proveo-clinics`)

| Name | What it is |
| --- | --- |
| `BLOB_READ_WRITE_TOKEN` | Added by the connected storage |
| `ANTHROPIC_API_KEY` | AI. `CLAUDE_MODEL` can override the model, `CLINICS_AI_DAILY_USD` the daily limit (3) |
| `APP_SECRET` | A long random text for sign-in cookies |
| `CLINICS_ADMINS` | Emails that may approve clinics, separated by commas |
| `BREVO_API_KEY` | Sending email |
| `CRON_SECRET` | Lets the daily job run |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Autopay. Webhook: `/api/webhook/razorpay`, all `subscription.*` events |
| `CLINICS_REAL_PAYMENTS` | Must be `yes` before live Razorpay keys are used |

Addresses: the project needs the domains `clinics.proveo.in` and `*.proveo.in`. Names with their own DNS record (studio, mail) are not affected.
