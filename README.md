# VisitorOS

Enterprise visitor and contractor access operations workspace for offices and facilities, coordinating pre-registration, host approvals, reception check-in/out, contractor visits and auditable site-access records.

## Milestone 1 — Enterprise foundation
React 19 + TypeScript + Vite, Express 5 + TypeScript API, MongoDB/Mongoose bootstrap, Zod configuration, Pino redaction, Helmet/CORS/body limits, health endpoints, tests, Docker/Compose, CI and architecture/security docs.

## Milestone 2 — Tenant visitor operations
- Organization registration/login, scrypt password hashing, 15-minute HMAC access tokens and hashed refresh sessions with one-time rotation/revocation.
- Server-verified active organization membership; client organization header is not an authorization grant.
- RBAC roles: owner, admin, reception, host, security and viewer.
- Tenant-scoped site directory, visitor pre-registration and host approval/rejection workflow.
- Reception check-in/out with validated lifecycle transitions and visit-window checks.
- Contractor directory with organization member sponsorship validation.
- Badge reference metadata linked to checked-in visits; no live credentials are generated.
- Organization-scoped audit records, bounded pagination, request validation and responsive operator workspace.

## Local development
Copy `.env.example` to `.env`, set a unique `ACCESS_TOKEN_SECRET` of at least 32 characters, run `npm install`, start MongoDB, then run `npm run dev` and `npm run dev:web`. API: http://localhost:4000; web: http://localhost:5173.

## Security and scope boundaries
Prototype tokens are stored in localStorage; production should use Secure HttpOnly SameSite cookies and CSRF protection. No MFA, SSO, rate limiting, password recovery or invitations. Organization provisioning uses compensating cleanup, not a MongoDB transaction. Audit events are append-oriented by application convention, not tamper-proof. Badge references are metadata only: no identity verification, physical badge printing, door unlocking or access-control integration exists. Use synthetic data only; do not enter real visitor identity documents, biometrics, personal contact details or sensitive facility information.

## Milestone 3 — Site occupancy & access assurance
- Site-level counts for checked-in visitors, next-24-hour arrivals, overdue visits and outstanding badge references.
- Tenant-scoped recent site access logs.
- Visit cancellation with reason and no-show recording after the scheduled visit window.
- Check-out is blocked until all issued badge references are returned.
- Responsive site occupancy and access-exception workspace.
- No physical access control, identity verification, emergency muster or life-safety integration is claimed.

## Milestone 4 — Privacy lifecycle & audit reporting
- Tenant-scoped site activity reporting with bounded date ranges and no visitor names in report rows.
- Owner/admin redaction candidates for terminal visits at least 30 days past scheduled end.
- Controlled personal-field redaction with retained operational references and audit attribution.
- Role-gated audit CSV export with bounded rows and spreadsheet formula-injection mitigation.
- Privacy/reporting workspace for site activity, redaction and audit export.
- The 30-day retention period is a prototype default, not legal guidance; production policy must be configured by the organization.
