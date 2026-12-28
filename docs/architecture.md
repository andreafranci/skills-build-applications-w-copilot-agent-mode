# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Use one typed, reusable capability view and the shared API client. Each route supplies its endpoint, response key, empty-state text, and item renderer. Announce loading with a status and failures with an alert. The workout view currently requests suggestions for the seeded `mona@example.com` user.
- Logic tier decision: Keep validation and domain behavior in service functions. Routes return named JSON collections or created records; malformed input produces `400`, missing referenced records produce `404`, and unexpected errors reach the API error handler.
- Data tier decision: Enforce required fields and numeric constraints in Mongoose schemas. Seed demo records additively and idempotently, preserving unrelated records and maintaining demo user/team membership.
- Activity tracking approach: Require existing user and team IDs, a non-empty type, and finite minutes of at least one. Save one point per minute and a server-generated occurrence time.
- Team management approach: Require a non-empty name and mascot. Accept an optional array of existing member IDs, remove duplicates, and return the saved team with its member references.
- Leaderboard approach: Sum activity points per team, include teams with no activity at zero, sort ties by team name, and assign sequential 1-based ranks.
- Workout suggestions approach: Look up the normalized email, then prefer an available focus matching the user's goal or most recent activity, in that order. Otherwise use the first available focus. Include a human-readable reason and return `404` for an unknown user.
- **Authentication:** Do not add authentication in this exercise; leave it as a follow-up challenge.

## Test plan

Work from data to logic to presentation, making small changes and rerunning the relevant contract before proceeding. Run both builds last.

| Order | Command | Existing coverage |
| --- | --- | --- |
| 1. Data | `npm run test:data --prefix octofit-tracker/backend` | Required model fields, team members, and repeatable seed data that preserves unrelated records. |
| 2. API | `npm run test:api --prefix octofit-tracker/backend` | Activity creation/listing and invalid IDs, team creation/listing, leaderboard totals and ordering, and user-specific suggestions including an unknown user. |
| 3. Presentation | `npm test --prefix octofit-tracker/frontend` | Capability rendering and workout request, plus loading, empty, and error states for each route. Requests are mocked. |
| 4. Builds | `npm run build --prefix octofit-tracker/backend` and `npm run build --prefix octofit-tracker/frontend` | Backend type checking; frontend type checking and Vite bundling. |

The backend tests use isolated in-memory MongoDB instances; they do not require or modify the application database. The frontend tests mock API responses, so they do not verify the live browser-to-API proxy or database integration. Add focused tests for any behavior changed beyond these existing checks.

Latest verification: all listed commands passed (data: 5 tests, API: 4 tests, frontend: 15 tests; both builds succeeded).
