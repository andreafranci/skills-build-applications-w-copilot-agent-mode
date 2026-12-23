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

Implementation decisions:

- Presentation tier decision: Use one typed, reusable capability view with the shared API client; each route supplies its endpoint, empty-state text, and item renderer. Keep loading, empty, and error states accessible.
- Logic tier decision: Keep request validation and domain behavior in explicit service functions; translate invalid input, malformed IDs, and missing records into deliberate 4xx responses.
- Data tier decision: Enforce required fields and sensible numeric constraints in Mongoose schemas. Keep the existing additive, idempotent seed strategy and preserve unrelated records.
- Activity tracking approach: Validate input and existing user/team references, save the activity with points derived from minutes and a server-generated occurrence time.
- Team management approach: Require a non-empty name and mascot, validate supplied member IDs and records, and return the saved team with its member references.
- Leaderboard approach: Sum activity points per team, include teams with no activity at zero, and assign deterministic 1-based ranks.
- Workout suggestions approach: Find the user by email, prefer workouts matching their fitness goal, then recent activity pattern; include a human-readable reason and return 404 for an unknown user.

## Test plan

Run the focused data and API contracts before the frontend contract, then build each application. Data failures indicate invalid or incomplete persistence rules; API failures indicate incorrect validation or business behavior; frontend failures indicate broken rendering or UI states; build failures indicate type or bundling errors.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
- API command: `npm run test:api --prefix octofit-tracker/backend`
- Frontend command: `npm test --prefix octofit-tracker/frontend`
- Backend build command: `npm run build --prefix octofit-tracker/backend`
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
- Latest verification: all listed commands passed (data: 5 tests, API: 4 tests, frontend: 15 tests; both builds succeeded).
