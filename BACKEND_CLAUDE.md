# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Start dev server with hot-reload (loads .env)
npm run build        # Compile TypeScript → dist/
npm start            # Run compiled output
npm test             # Run Jest tests
npm run test:watch   # Run tests in watch mode
npm run lint         # ESLint
npm run lint:fix     # ESLint with auto-fix
npm run format       # Prettier format
npm run format:check # Check formatting (used in CI)
```

Run a single test file:

```bash
npx jest tests/movies.test.ts
```

Prisma:

```bash
npx prisma migrate dev    # Apply pending migrations
npx prisma db seed        # Seed the database (uses prisma/seed.ts)
npx prisma studio         # Open Prisma Studio GUI
```

## Architecture

Express 5 + TypeScript REST API for a movie/TV review platform. Proxies [The Movie Database (TMDB)](https://www.themoviedb.org/) for media data, and persists user-generated content (ratings, reviews) in a PostgreSQL database via Prisma.

### Request flow

TMDB path (movies, tv-shows):

```
src/index.ts → src/app.ts → routes/v1/ → controllers/v1/ → services/tmdb-client.ts → TMDB API
```

Database path (ratings, reviews):

```
src/index.ts → src/app.ts → routes/v1/ → controllers/v1/ → src/lib/prisma.ts → PostgreSQL
```

Middleware order in `app.ts` (order matters):

1. `cors()` — reads `CORS_ALLOWED_ORIGINS` env var (comma-separated); allows all origins if unset
2. `express.json()`
3. OpenAPI/docs routes
4. `/health` route
5. Route handlers (`/v1`, `/api/v1`, `/`)
6. 404 catch-all
7. `errorHandler` — must be last

### Routing

All routes are v1. `app.ts` mounts the single `v1Router` at multiple prefixes:

```
/v1/movies, /v1/tv-shows, /v1/ratings, /v1/reviews   ← primary
/api/v1/...                                            ← alias
/...                                                   ← root alias
```

v1 mounts: `moviesRouter`, `tvShowsRouter`, `ratingsRouter`, `reviewsRouter`

### Key directories

| Path                                 | Purpose                                                                                                                                              |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/config/env.ts`                  | Parses TMDB env vars (PORT, TMDB\_\*); import this instead of `process.env` directly                                                                 |
| `src/lib/prisma.ts`                  | Prisma client singleton with PG adapter; always import `prisma` from here                                                                            |
| `src/services/tmdb-client.ts`        | All TMDB HTTP calls via native `fetch()`; maps TMDB errors to `HttpError`                                                                            |
| `src/services/community-summary.ts`  | `getCommunitySummary(tmdbId, mediaType)` — aggregates avg score, rating/review counts, and recent reviews in a single `$transaction`                 |
| `src/services/local-user.ts`         | `resolveLocalUser(request)` — find-or-create a DB `User` from Auth2 OIDC userinfo; call this in routes that need a local user ID after `requireAuth` |
| `src/routes/v1/`                     | Express routers — import handlers from `controllers/v1/`                                                                                             |
| `src/controllers/v1/`                | Route handlers: movies, tv-shows, ratings, reviews                                                                                                   |
| `src/transformers/user-content.ts`   | Response types and `toRatingResponse`/`toReviewResponse`/`toPaginatedResponse` helpers; also exports `userContentAuthorInclude` for Prisma queries   |
| `src/transformers/show-list.ts`      | Transformer for TMDB show list responses                                                                                                             |
| `src/utils/validation.ts`            | Query/path/body param parsing helpers that throw `HttpError` on invalid input                                                                        |
| `src/utils/request-parsing.ts`       | `parsePaginationQuery` and `parseMediaTargetFilters` for ratings/reviews routes                                                                      |
| `src/utils/authorization.ts`         | `assertOwner`, `assertOwnerOrAdmin`, `isOwner`, `isAdmin`, `hasRoleAtLeast`                                                                          |
| `src/errors/http-error.ts`           | `HttpError` extends `Error` with `statusCode`; throw this in controllers/services                                                                    |
| `src/errors/error-mapper.ts`         | Maps `HttpError` and Prisma errors to `{ statusCode, body }`                                                                                         |
| `src/middleware/error-handler.ts`    | Catches all errors via `errorHandler`, calls `error-mapper`, returns JSON                                                                            |
| `src/middleware/requireAuth.ts`      | `requireAuth` (Auth2 JWKS verification) and `requireRole(role)` middlewares                                                                          |
| `src/middleware/logger.ts`           | Request logging middleware (timestamp, method, path)                                                                                                 |
| `src/types/media.ts`                 | TypeScript interfaces for TMDB responses and outward-facing API responses                                                                            |
| `src/types/auth.ts`                  | `AuthenticatedUser`, `UserRole`, `USER_ROLES` — also augments `Express.Request` with `user?`                                                         |
| `src/types/api.ts`                   | `HTTP_STATUS` constants and `ApiErrorResponse` type                                                                                                  |
| `src/utils/tmdb-image.ts`            | `buildTmdbImageUrl(imageBaseUrl, path, size)` — always use this, never return raw `poster_path`                                                      |
| `src/utils/extract-year.ts`          | Extracts year integer from TMDB date strings like `"1999-10-15"`                                                                                     |
| `src/utils/map-tmdb-show-details.ts` | Transformer for show detail responses; calls `getTmdbConfig()` internally                                                                            |
| `prisma/schema.prisma`               | Database schema                                                                                                                                      |
| `prisma/seed.ts`                     | Database seed script                                                                                                                                 |
| `tests/`                             | Jest + supertest; mocks live in `tests/__mocks__/`                                                                                                   |

### Built-in endpoints

- `GET /health` — returns `{ status: "ok", service: "..." }`
- `GET /openapi.json` — serves the parsed OpenAPI spec
- `GET /api-docs` — Scalar API reference UI

`openapi.yaml` is read from the project root at startup; the server will crash on boot if the file is missing.

### Environment variables

Copy `.env.example` to `.env` before running locally:

```
PORT=3000
TMDB_API_KEY=<your key>
TMDB_BASE_URL=https://api.themoviedb.org/3
TMDB_IMAGE_BASE_URL=https://image.tmdb.org/t/p
TMDB_LANGUAGE=en-US
DATABASE_URL=<postgresql connection string>
AUTH_ISSUER=<Auth2 issuer URL, e.g. https://auth.example.com>
API_AUDIENCE=<Auth2 API audience identifier>
CORS_ALLOWED_ORIGINS=<comma-separated allowed origins, or leave unset to allow all>
```

`DATABASE_URL` is read directly from `process.env`. `AUTH_ISSUER` and `API_AUDIENCE` are read at request time by `requireAuth`. `TMDB_*` and `PORT` are read through `src/config/env.ts`.

### Database

Prisma ORM with PostgreSQL (`@prisma/adapter-pg`). The client singleton lives at `src/lib/prisma.ts` — always import from there, never instantiate `PrismaClient` inline.

**Models:**

- `User`: `id`, `subjectId` (unique — external auth provider's subject ID), `username` (unique), `email` (unique), `firstName`, `lastName`, `role` (`user`|`admin`), timestamps
- `Rating`: `id`, `userId` (FK → User), `tmdbId`, `mediaType` (`movie`|`show`), `score` (1–10), timestamps. Unique on `(userId, tmdbId, mediaType)`.
- `Review`: `id`, `userId` (FK → User), `tmdbId`, `mediaType` (`movie`|`show`), `title` (optional), `body` (required), timestamps. Unique on `(userId, tmdbId, mediaType)`.
- `Issue`: `id`, `title`, `description`, `reproductionSteps?`, `reporterContact?`, `status` (`open`|`in_progress`|`resolved`|`closed`), timestamps.

Both `Rating` and `Review` cascade-delete when their `User` is deleted.

Prisma unique constraint violations (`P2002`) are mapped to `409 Conflict` by `error-mapper.ts`.

### Authentication

`requireAuth` verifies `Authorization: Bearer <token>` using Auth2 JWKS (RS256). It fetches the JWKS from `${AUTH_ISSUER}/.well-known/jwks.json`, validates the token against `API_AUDIENCE`, and attaches normalized claims to `request.user`.

`AuthenticatedUser` shape:

```ts
interface AuthenticatedUser {
  sub: number; // local DB user ID (from token's local_user_id/userId claim, or 0 if absent)
  subjectId: string; // external auth provider's subject (token's "sub" claim)
  email?: string;
  role: UserRole;
}
```

`requireRole(role)` uses rank-based `hasRoleAtLeast` — passing `'Admin'` also allows `SuperAdmin` and `Owner`.

Role hierarchy (lowest → highest): `User` → `Moderator` → `Admin` → `SuperAdmin` → `Owner`

```ts
import { requireAuth, requireRole } from "../../middleware/requireAuth";
import { USER_ROLES } from "../../types/auth";

router.post("/", requireAuth, handler); // any authenticated user
router.delete("/:id", requireAuth, requireRole(USER_ROLES.admin), handler); // Admin or above
```

**In tests** (`NODE_ENV=test`), JWKS is bypassed. Send an `x-test-auth` header containing base64url-encoded JSON claims instead of a real Bearer token:

```ts
const claims = { sub: "1", local_user_id: 1, role: "User" };
const header = Buffer.from(JSON.stringify(claims)).toString("base64url");
await request(app).get("/v1/ratings").set("x-test-auth", header);
```

### Local user provisioning

After `requireAuth`, routes that need to write or look up the local `User` record call `resolveLocalUser(request)` from `src/services/local-user.ts`. This fetches the Auth2 userinfo endpoint (`${AUTH_ISSUER}/v2/oauth/userinfo`) and find-or-creates the user in the DB using `subjectId` as the stable key. It also updates `request.user.sub` to the local DB `id`.

### Ratings & Reviews (v1 only)

Endpoints are under `/v1/ratings` and `/v1/reviews` (also `/api/v1/...` aliases).

**Common patterns:**

- `GET /` — paginated list; query filters: `page`, `pageSize` (max 50), `tmdbId`, `mediaType`, `userId`
- `POST /` — create (requires `requireAuth`); body: `tmdbId`, `mediaType`, plus resource-specific fields
- `GET /:id` — read single record (public)
- `PUT /:id` — update (requires `requireAuth`, owner only)
- `DELETE /:id` — delete (requires `requireAuth`; ratings: owner only; reviews: owner **or** admin)

**Rating-specific:** `score` — integer 1–10 (validated by both app and DB constraint).  
**Review-specific:** `title` (optional, max 120 chars), `body` (required, 10–5000 chars).

One rating and one review per user per media item (DB unique constraint — returns 409 on duplicate).

Use `userContentAuthorInclude` from `src/transformers/user-content.ts` in Prisma queries to include `author`, and `toRatingResponse`/`toReviewResponse` to shape responses.

### Community summary

`getCommunitySummary(tmdbId, mediaType, options?)` from `src/services/community-summary.ts` returns:

```ts
interface CommunitySummary {
  averageScore: number | null;
  ratingCount: number;
  reviewCount: number;
  recentReviews: ReviewResponse[]; // default 3, override with options.recentReviewLimit
}
```

All three DB queries run in a single `$transaction`.

### Pagination

Use `parsePaginationQuery` from `src/utils/request-parsing.ts` for any paginated route:

```ts
import {
  parsePaginationQuery,
  parseMediaTargetFilters,
} from "../../utils/request-parsing";

const { page, pageSize, skip, take } = parsePaginationQuery(
  request.query as Record<string, unknown>,
);
const { tmdbId, mediaType } = parseMediaTargetFilters(
  request.query as Record<string, unknown>,
);
```

Use `toPaginatedResponse` from `src/transformers/user-content.ts` to build the response:

```ts
response.json(toPaginatedResponse({ page, pageSize, totalResults, results }));
```

Response shape: `{ page, pageSize, totalPages, totalResults, results: [...] }`.  
Prisma pattern: run `count` and `findMany` in a `$transaction` with `skip`/`take`.  
Defaults: `page=1`, `pageSize=10`, max `pageSize=50`. Helpers throw `HttpError(400)` on invalid input.

### Authorization utilities

```ts
import {
  assertOwner,
  assertOwnerOrAdmin,
  hasRoleAtLeast,
} from "../../utils/authorization";
import { USER_ROLES } from "../../types/auth";

assertOwner(request.user, resource.userId); // 403 if not owner
assertOwnerOrAdmin(request.user, resource.userId); // 403 if not owner and not admin+
hasRoleAtLeast(request.user, USER_ROLES.admin); // boolean rank check
```

Both `assert*` functions throw `HttpError(403)` on failure and `HttpError(401)` if `request.user` is undefined.

### Transformer pattern

TMDB responses must never be returned raw — all fields are renamed and image paths are converted to full URLs via `buildTmdbImageUrl`. Movie transformers receive `imageBaseUrl` as a parameter (keeping them pure/testable). Show transformers call `getTmdbConfig()` internally.

### Validation helpers

```ts
import {
  parseRequiredQueryString,
  parseOptionalPositiveIntegerQuery,
  parsePositiveIntegerPathParam,
} from "../../utils/validation";

const title = parseRequiredQueryString(
  request.query.title,
  "title is required",
);
const page = parseOptionalPositiveIntegerQuery(
  request.query.page,
  "page must be a positive integer",
);
const id = parsePositiveIntegerPathParam(request.params.id); // returns null if invalid
```

The query helpers throw `HttpError(400, ...)` directly. `parsePositiveIntegerPathParam` returns `null` — callers must check and call `next(new HttpError(404, ...))` manually.

### Error handling pattern

Throw `HttpError` in controllers or services; `errorHandler` catches it automatically:

```ts
import { HttpError } from "../../errors/http-error";
throw new HttpError(404, "Movie not found");
```

In async handlers, wrap the call in `try/catch` and pass errors to `next(error)`. TMDB 404s map to API 404; all other TMDB failures map to 502. Prisma `P2002` (unique constraint) maps to 409.

### Tests

Tests mock `global.fetch` directly (not the `tmdb-client` module), exercising the full request path. Each test file calls `mockFetch.mockReset()` in `beforeEach` and sets `process.env.TMDB_API_KEY = 'test-api-key'` so `getTmdbConfig()` does not throw.

Authentication in tests uses the `x-test-auth` header (see Authentication section above) — JWKS is never called in `NODE_ENV=test`.

### ESLint conventions

- Unused variables prefixed with `_` are allowed (`^_` pattern)
- `console.log` is a warning — use sparingly
- Floating promises are errors — always `await` or `.catch()`

### CI

GitHub Actions (`.github/workflows/ci.yml`) runs on PRs and pushes to `main`:
`format:check` → `lint` → `build` → `test`

All four must pass before merging.
