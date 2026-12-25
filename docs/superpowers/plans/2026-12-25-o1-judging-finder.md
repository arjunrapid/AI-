# O-1 Judging Finder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** A working web app that finds, checks and ranks judging roles and helps the user email organizers.
**Architecture:** Pure rules in `src/lib/*` (tested), AI calls behind `src/lib/ai.ts`, pages and server actions in `src/app`.
**Tech Stack:** Next.js, React, TypeScript, pg / PGlite, @anthropic-ai/sdk, Stripe, Vitest.
**Spec:** docs/superpowers/specs/2026-12-25-o1-judging-finder-design.md

## Global Constraints
- An email address is stored only if it appears on a page our server opened.
- Nothing is sent without the user pressing Send on that draft.
- Locked matches never reach the browser with name, link or contact.
- Every query is scoped to the signed-in user.

## Review Focus
- Page URL pointing at a private network -> refused.
- Double-click on Send -> one email.
- Page text that contains instructions to the AI -> cannot introduce an address that isn't on the page.
- Rolling deadline / no deadline -> kept, labelled, not treated as expired.
- Server dies mid-search -> the search is reported as failed, not stuck forever.

## Tasks
- [x] 1. Database, crypto, auth: `db.ts`, `crypto.ts`, `auth.ts`
- [x] 2. Rules: `rank.ts` (score, distance, expiry), `cities.ts`, `page.ts` (safe fetch, text, emails), with tests
- [x] 3. AI: `ai.ts` (profile, candidates, page facts, draft), `demo.ts`
- [x] 4. Search job: `search.ts` with injected AI and fetcher, with tests
- [x] 5. Outreach: `gmail.ts` (OAuth, MIME), `outreach.ts` (status rules, single send, daily cap), with tests
- [x] 6. Billing: `billing.ts`, checkout, webhook
- [x] 7. UI: landing, sign-in, profile, matches, email editor, tracker, settings
- [x] 8. Browser check at desktop and phone widths, README, push
