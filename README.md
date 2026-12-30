# Proveo Sites

Small businesses apply, build a three-language site with AI, get `<name>.proveo.in`, and keep it for as long as Autopay is on. This is a separate app: it shares no code, database or sign-in with proveo.in.

- `npm run dev` keeps records in `.data/`, shows sign-in codes on the page and uses a practice bank.
- `npm test` checks the billing, wording and AI fact rules.
- Preview deployments are test copies: practice payments, practice WhatsApp phones, a made-up Google sign-in and map answer until there are keys, and a clock that can be moved. Emails go only to support@proveo.in, and only with `CLINICS_BREVO_KEY`.

## Settings (Vercel project `proveo-clinics`)

| Name | What it is |
| --- | --- |
| `BLOB_READ_WRITE_TOKEN` | Added by the connected storage |
| `ANTHROPIC_API_KEY` | AI. `CLAUDE_MODEL` can override the model, `CLINICS_AI_DAILY_USD` the daily limit (3). On Netlify the name is `CLINICS_ANTHROPIC_KEY`. Its scope in the Claude Console must be one workspace, not the organization. A new key takes effect with the next release, and `scripts/key-check.mjs` stops that release if the AI turns the key away. |
| `APP_SECRET` | A long random text for sign-in cookies |
| `CLINICS_ADMINS` | Emails that may approve sites, separated by commas. Each must add an authenticator first |
| `CLINICS_BREVO_KEY` or `BREVO_API_KEY` | Sending email from support@proveo.in. A test copy uses only the first |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in. Allowed return address: `https://proveo.in/api/google/back` |
| `GOOGLE_MAPS_KEY` | Looking up a pasted Maps link. Restrict the key to "Places API (New)" |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_WORD` | Meta's WhatsApp Cloud API. Webhook: `/api/sites/whatsapp`, field `messages`. A test copy never uses them. The templates to submit are the ones marked `template` in `src/lib/wa-words.ts` |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, `BING_SITE_TAG` | The two search tags on the front |
| `CRON_SECRET` | Lets the daily job run |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Autopay. Webhook: `/api/sites/razorpay`, all `subscription.*` events |
| `CLINICS_REAL_PAYMENTS` | Must be `yes` before live Razorpay keys are used. Fixed while building, in `netlify.toml` |
| `AUTOPAY_TEST_SITES` | Site numbers (in `netlify.toml`) that may try Autopay while test keys are in. Everyone else reads that payments aren't open yet. `GET /api/sites/razorpay` tells whether the keys and the webhook's secret work |

A business's own domain (`src/lib/domains.ts`, rules in `domain-rules.ts`, page `/c/<id>/address`): the owner adds a TXT record with a code, and an A and a CNAME record. The site checks them through Google's and Cloudflare's public address books, on the button, on the admin's button and in the daily job. When all are right, Proveo adds the domain as an alias in Netlify by hand. `domain/<name>` in storage says whose it is, and is written only after the code was seen. The proveo.in address never depends on any of this.

Addresses: the project needs the domains `proveo.in`, `www.proveo.in` and `*.proveo.in`. Names with their own DNS record (studio, interview, mail) are not affected.
