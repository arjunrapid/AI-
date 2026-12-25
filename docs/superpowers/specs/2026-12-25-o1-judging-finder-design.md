# O-1 judging finder: design

**Status:** approved in conversation. "Panelwise" is a placeholder name (one constant, `src/lib/brand.ts`).

**Why.** O-1 applicants spend hours hunting for legitimate judging roles, or pay agencies. This finds real openings in
their field, drafts the outreach, and keeps the proof that they actually judged.

## Goals
1. Profile: field, role, years, achievements (or a CV PDF), city, radius, remote and/or in person.
2. Search the web in the background, with live progress.
3. Show only checked results: page opened, deadline not passed, contact email literally present on the page.
4. Rank by field fit first, then seniority, distance, deadline, with reasons.
5. Draft an email from profile facts only. The user edits and approves each one; it goes from their own Gmail.
6. Track New > Drafted > Sent > Replied > Accepted > Judged, with follow-ups due and proof files.
7. Free plan: 3 matches. Paid (Stripe): all.

## Non-goals and anti-goals
- No automatic or bulk sending. No guessed email addresses. No pay-to-judge offers.
- Not legal advice, and no claim that a role will satisfy USCIS.
- No reading of the user's inbox: that needs a restricted Google permission and a security assessment. Users mark replies.

## Approaches considered
- **User approves, sends from own Gmail (picked).** Real sender, replies land in their inbox; needs Google app review.
- Copy and paste only: quickest, but tracking is manual. Kept as the fallback when Gmail isn't connected.
- Fully automatic: looks like spam and risks the applicant's reputation.

## How it works
Next.js, Postgres (embedded PGlite when `DATABASE_URL` is unset, for local use), Claude, Stripe.
Search: Claude with web search proposes page URLs only -> our server opens each page -> Claude reads that page's text and
extracts facts -> code verifies the quote and email are on the page, drops expired and paid roles -> code scores and ranks.

## Builder's calls
- Email and password sign-in; Gmail is connected separately so the app works before Google approves it.
- Free 1 search a day, paid 10. At most 20 emails a day per person.
- Start with a resume or LinkedIn. LinkedIn blocks reading a profile from its address, so people add its "Save to PDF" file.
- Look: white, minimal, one tint per kind of role, match ring on each card.
- CV files are read once and not stored. Gmail tokens are encrypted. Accounts can be deleted with all their data.
- With no Claude key outside production, search returns clearly labelled sample data.
