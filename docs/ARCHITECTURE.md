# VisitorOS architecture — Milestone 1

## Monorepo
- `apps/web`: React 19 + TypeScript + Vite foundation shell for reception and facility operations.
- `apps/api`: Express 5 + TypeScript API, environment validation and Mongoose connection bootstrap.
- MongoDB is the persistence boundary; no visitor-domain collections are introduced in this milestone.

## Runtime
Browser -> Helmet and exact-origin CORS -> bounded JSON parser -> versioned API routes -> future domain services -> MongoDB. API startup validates environment variables and establishes MongoDB connectivity before binding the HTTP listener.

## Planned domains
Future milestones may add organizations and memberships, site/location records, visitor pre-registration, host approvals, contractor visits, check-in/check-out, badge metadata, visit logs and audit history. Physical access integrations must remain behind explicit authorization and site policy boundaries.
