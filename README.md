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

## API and security assurance
See [API reference](docs/API.md), [security test matrix](docs/security-test-matrix.md), [security controls](docs/SECURITY.md), [site access assurance](docs/SITE-ACCESS-ASSURANCE.md) and [privacy/reporting](docs/PRIVACY-RETENTION-REPORTING.md).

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


---

## Enterprise project guide

### Product positioning
Workplace security teams coordinate visitor pre-registration, host workflows, arrival, identity-check status, badge records, access zones and emergency muster lists.

### Capability map
- Visitor operations command center
- Visitor and host directory
- Pre-registration workspace
- Arrival and check-in queue
- Identity verification status
- Badge issuance register
- Access zone authorization
- Contractor and vendor visits
- Emergency muster roster
- Visitor policy acknowledgement
- Visit history and analytics
- Security audit explorer

### Architecture and engineering approach
Build on the repository's existing React, TypeScript, Express and MongoDB/Mongoose foundation. Keep domain rules and authorization in the API, validate untrusted input at boundaries, and preserve tenant scope and auditable workflow decisions where implemented.

### Security and operational guidance
- Keep production secrets outside source control; use managed secret injection and HTTPS.
- Apply least privilege, bounded pagination, validated lifecycle transitions and server-side authorization.
- Treat the frontend as a user-experience layer, not a security boundary.
- The feature and integration boundaries documented in the milestone notes remain authoritative.

### Quality gates
Run the repository's documented typecheck, test, lint/format and build commands before release. Verify CI against the exact commit being reviewed.

### Industry-aligned roadmap candidates
Potential future investments include SSO/MFA, lifecycle-based provisioning, event-driven integrations with retry/idempotency contracts, richer observability and service objectives, accessibility verification, retention controls, recovery exercises and threat-model review. These are candidates, not claims of delivered functionality.

## Illustrative dashboard gallery
The 12 dashboard concepts below are arranged in a **single vertical column**. All records, counts and chart values are fictional sample data. These are illustrative mockups, not captured product screenshots, live metrics or proof that every pictured workflow is implemented.

![VisitorOS — 12 illustrative dashboard concepts](docs/assets/dashboard-gallery.svg)

1. **Visitor operations command center** — A concept view showing the workflow context, operational signals and review priorities for visitor operations command center.
2. **Visitor and host directory** — A concept view showing the workflow context, operational signals and review priorities for visitor and host directory.
3. **Pre-registration workspace** — A concept view showing the workflow context, operational signals and review priorities for pre-registration workspace.
4. **Arrival and check-in queue** — A concept view showing the workflow context, operational signals and review priorities for arrival and check-in queue.
5. **Identity verification status** — A concept view showing the workflow context, operational signals and review priorities for identity verification status.
6. **Badge issuance register** — A concept view showing the workflow context, operational signals and review priorities for badge issuance register.
7. **Access zone authorization** — A concept view showing the workflow context, operational signals and review priorities for access zone authorization.
8. **Contractor and vendor visits** — A concept view showing the workflow context, operational signals and review priorities for contractor and vendor visits.
9. **Emergency muster roster** — A concept view showing the workflow context, operational signals and review priorities for emergency muster roster.
10. **Visitor policy acknowledgement** — A concept view showing the workflow context, operational signals and review priorities for visitor policy acknowledgement.
11. **Visit history and analytics** — A concept view showing the workflow context, operational signals and review priorities for visit history and analytics.
12. **Security audit explorer** — A concept view showing the workflow context, operational signals and review priorities for security audit explorer.

## Transactional access workflow requirement
Visitor approval, check-in/check-out, badge issue/return, cancellation and no-show updates are committed with their audit events in MongoDB transactions. Configure MongoDB as a replica set or sharded cluster. Docker Compose and CI initialize a single-node replica set for local/integration workflows. This does not provide physical identity verification, badge printing or door-access control.
