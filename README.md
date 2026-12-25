# O-1 judging finder (working name: Panelwise)

Helps O-1 visa applicants find real judging and peer review roles in their field, email the organizers, and keep proof
that they took part. Change the name in `src/lib/brand.ts`.

## Try it

Needs Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no keys it runs in **demo mode**: a built-in database and made-up sample matches.

## Switch on the real services

Copy `.env.example` to `.env.local` and fill in what you need.

| To get | Set | Where |
|---|---|---|
| Real searches and drafts | `ANTHROPIC_API_KEY` | https://platform.claude.com |
| Sending from the user's Gmail | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google Cloud Console: enable the Gmail API, create a web OAuth client, add `APP_URL/api/gmail/callback` |
| Paid plan | `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET` | Stripe: create a monthly price, enable the customer portal, add a webhook to `APP_URL/api/stripe/webhook` for `checkout.session.completed` and `customer.subscription.*` |
| Going live | `APP_URL`, `APP_SECRET`, `DATABASE_URL` | Any Postgres host. Tables are created on first start |

Gmail sending works for test users you add in Google Cloud. Opening it to everyone needs Google's app verification.
Until then, "Open in Gmail" and "Copy email" work for everybody.

**Hosting.** Searches run after the page responds and need up to 5 minutes, so choose a host that allows 300-second
functions (or run `npm run build && npm start` on a server).

## How a search works

1. Claude searches the web and proposes page addresses only (`src/lib/ai.ts`).
2. Our server opens each page (`src/lib/page.ts`). Private network addresses are refused.
3. Claude reads the page text and reports the facts.
4. Code checks those facts (`check` in `src/lib/search.ts`): the quote and email must be on the site, and closed, paid,
   off-field and too-distant roles are dropped.
5. Code scores the rest (`src/lib/rank.ts`): field 55%, experience 20%, distance 15%, timing 10%.

Pages that block automated visits or only load with JavaScript can't be checked, so they are left out.

## Checks

```bash
npm test
npm run typecheck
npm run build
```

Not built yet: password reset, email address verification, reminder emails (follow-ups show in the tracker).
City data: GeoNames, via `all-the-cities`.

## Front-end preview

`preview/` is a click-through version with sample data and no server, using the app's own stylesheet. Run `python3 -m http.server` in the project folder and open `/preview/`.
