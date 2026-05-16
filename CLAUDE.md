# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this app is

A public bug-report form built with Next.js (App Router). Visitors submit bug reports against the deployed backend API — no login required. The single user-facing flow: fill out the form, submit, see success/error feedback.

Deployed at: `https://group-2-bug-tracker-fe.onrender.com` (target)  
Backend API: `https://group-2-9289.onrender.com`  
Backend API docs: `https://group-2-9289.onrender.com/api-docs`  
Full backend context: see `BACKEND_CLAUDE.md` in this repo.

## Commands

```bash
npm run dev      # Start dev server (http://localhost:3000)
npm run build    # Build for production
npm start        # Start production server
npm run lint     # ESLint
```

## Environment variables

```
NEXT_PUBLIC_API_URL=https://group-2-9289.onrender.com
```

Use `NEXT_PUBLIC_API_URL` in all fetch calls — never hardcode the URL in component code.

## The one endpoint this app calls

```
POST /v1/issues
Content-Type: application/json
```

Request body:
```json
{
  "title": "string (required)",
  "description": "string (required)",
  "reproductionSteps": "string (optional)",
  "reporterContact": "string (optional)"
}
```

Responses:
- `201` — `{ id, status, createdAt }` — report accepted
- `400` — `{ error: "title is required" }` — validation failure; surface the `error` field inline
- `5xx` / network failure — show a non-cryptic message; preserve typed content so the user can retry

No `Authorization` header — this route is intentionally public.

## Required UI states

1. **Success** — confirmation message; form clears or redirects
2. **Validation error (400)** — inline error from the API's `error` field next to the offending input
3. **Network/server failure** — friendly message that doesn't blame the user; typed content preserved for retry

## CORS

When deploying, add the FE's production origin to `CORS_ALLOWED_ORIGINS` in the backend's deployment environment and redeploy the backend. The preflight for `POST /v1/issues` must return the FE's origin in `Access-Control-Allow-Origin`.

## Out of scope for this sprint

- Authentication, login, or admin views
- Triage dashboard (`GET /v1/issues`, `PATCH`, `DELETE`)
- NextAuth / OAuth2 (arrives Sprint 6)

## Current build status

The app is fully scaffolded and working. Build passes clean (`npm run build`). A real submission was verified against the live backend (returned `{"id":15,"status":"open",...}`).

**Tech stack decided:** Next.js 15.5.18 (patched, `backport` tag) + React 19 + Tailwind CSS v3 + TypeScript strict mode. Turbopack enabled for dev (`next dev --turbopack`).

**Key files:**
- `lib/api.ts` — typed `submitIssue()` function; returns a discriminated union (`success | validation | server | network`) so the component never inspects raw HTTP status codes
- `components/BugReportForm.tsx` — `'use client'` component; handles all three required UI states; does client-side required-field check before hitting the API to avoid unnecessary network round-trips; focus moves to the first errored field on submit; field errors clear as the user types
- `app/page.tsx` — thin shell that renders `<BugReportForm />`

**Error matching logic (`matchField` in BugReportForm.tsx):** maps the API's `error` string to a field name by substring — `"title"` → title field, `"description"` → description field, `"reproduction"` → reproductionSteps field, `"contact"` → reporterContact field, anything else → general banner.

## Remaining sprint deliverables

- [ ] Write individual workflow writeup (prompts used, what was kept/cut, what you'd do differently) — commit to team repo as `WORKFLOWS.md` or in README
- [ ] Bring this build to team meeting; team picks strongest build or merges
- [ ] Accept Sprint 5 GitHub Classroom group repo; push final build to `main`
- [ ] Deploy to Vercel or Render; set `NEXT_PUBLIC_API_URL` as env var on the platform
- [ ] Update `CORS_ALLOWED_ORIGINS` in the **backend** Render env with the deployed FE origin, then redeploy backend
- [ ] Verify deployed FE → deployed BE end-to-end in browser (not localhost)
- [ ] Add deployed FE URL to partner-facing README in the backend repo; send URL to downstream partner
- [ ] All team members commit to final FE repo

## How to check submitted bug reports

- **Prisma Studio** (easiest): in the backend repo run `npx prisma studio` → open `Issue` table
- **API**: `GET https://group-2-9289.onrender.com/v1/issues` with an admin bearer token (admin role must be set in local DB, not just in the token)
