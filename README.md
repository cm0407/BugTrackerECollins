# Bug Tracker — Frontend

A public bug-report form built with Next.js. Visitors submit bug reports against the deployed backend API — no login required.

**Live app:** https://group-2-bug-tracker-fe.onrender.com  
**Backend API:** https://group-2-9289.onrender.com  
**API docs:** https://group-2-9289.onrender.com/api-docs

---

## Tech Stack

- Next.js 15 (App Router) + React 19
- TypeScript (strict mode)
- Tailwind CSS v3
- Turbopack (dev only)

---

## Local Setup

### 1. Clone the repo

```bash
git clone https://github.com/YOUR-USERNAME/YOUR-REPO-NAME.git
cd YOUR-REPO-NAME
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create your environment file

Copy the example file and fill in the value:

```bash
cp .env.example .env.local
```

Open `.env.local` and set:

```
NEXT_PUBLIC_API_URL=https://group-2-9289.onrender.com
```

> For local backend development, change this to `http://localhost:3000`.

### 4. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Available Commands

| Command         | Description                        |
| --------------- | ---------------------------------- |
| `npm run dev`   | Start dev server (Turbopack)       |
| `npm run build` | Build for production               |
| `npm start`     | Run the production build           |
| `npm run lint`  | Run ESLint                         |

---

## Environment Variables

| Variable              | Required | Description                      |
| --------------------- | -------- | -------------------------------- |
| `NEXT_PUBLIC_API_URL` | Yes      | Base URL of the backend REST API |

**Never commit `.env.local` or any file containing real secrets.** Use `.env.example` as a template with placeholder values only.

---

## Project Structure

```
app/
  page.tsx              # Entry point — renders the bug report form
components/
  BugReportForm.tsx     # Main form component (all UI states handled here)
lib/
  api.ts                # submitIssue() — typed API call with discriminated union result
```

---

## How the Form Works

The form calls `POST /v1/issues` on the backend. No authentication is required.

**Request body:**
```json
{
  "title": "string (required)",
  "description": "string (required)",
  "reproductionSteps": "string (optional)",
  "reporterContact": "string (optional)"
}
```

**UI states handled:**
- **Success (201)** — confirmation message, form resets
- **Validation error (400)** — inline error shown next to the offending field
- **Network/server failure (5xx)** — friendly message, typed content preserved for retry

---

## Deployment

This app is designed to deploy on **Render** or **Vercel**.

Set `NEXT_PUBLIC_API_URL` as an environment variable on the platform before deploying.

After deploying, add the live frontend URL to `CORS_ALLOWED_ORIGINS` in the **backend's** Render environment and redeploy the backend so cross-origin requests are allowed.
