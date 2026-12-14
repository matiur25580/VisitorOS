# VisitorOS security test matrix

This matrix distinguishes automated HTTP evidence from assurance work still required. Untested controls are not necessarily vulnerabilities.

## Automated evidence in this change

| Area | Evidence | Remaining boundary |
|---|---|---|
| HTTP foundation | Liveness, stable 404, platform metadata, security header and registration validation | No active database-readiness probe or full CORS/body-size matrix |
| Authentication | Anonymous requests rejected for all 20 protected route/method combinations; malformed bearer token rejected | No DB-backed expiry, refresh reuse or revoked membership test |
| Tenant context | Valid signed token without organization header rejected; forged organization header without token cannot authenticate | No two-tenant database isolation test in this change |
| Visitor privacy | Redaction candidates/action, site activity report and audit CSV included in protected-route matrix | No DB-backed retention, field-redaction, report privacy or CSV formula-injection test |

## P0 — required before production

- Two-organization isolation tests for sites, visits, contractors, badges, occupancy, reports, redaction and audit exports.
- Cross-tenant parent/child checks for site, visit, host, contractor sponsor and badge references.
- Full RBAC matrix for owner/admin/reception/host/security/viewer, including host ownership and viewer read-only behavior.
- Access-token expiry/tampering, secret rotation, disabled user and membership removal/downgrade tests.
- Refresh rotation/reuse, replay, expiry, logout revocation and concurrent refresh race tests.
- Registration provisioning rollback and audit-write failure behavior.
- Visit approval/check-in/check-out/cancellation/no-show transition and concurrency invariants; no-show uses a single conditional database update to avoid stale-read overwrites.
- Badge return/check-out race tests and prevention of duplicate/unauthorized badge operations.
- Privacy review of redaction, legal holds, backups, logs and downstream copies before personal data is accepted.

## P1 — workflow and data integrity

- Site code uniqueness, site status, timezone validation and pagination bounds.
- Visit date ordering, visit window, host/site membership, contact normalization and approval ownership.
- Contractor sponsor/site validation and tenant ownership.
- Badge issue/return lifecycle and tenant/visit linkage.
- Occupancy aggregation consistency, overdue boundaries, tenant scope and incomplete check-in/out caveats.
- Access-log cap, badge association and no cross-tenant disclosure.
- Cancellation/no-show role, status, time-window and audit attribution.
- Site activity date-window cap, name/contact exclusion and tenant-scoped aggregation.
- Redaction eligibility, repeated redaction, exact fields cleared, retained references and audit reason privacy.
- Audit CSV filters, 5,000-row cap, 366-day range, formula-leading cells and metadata redaction.
- Malformed IDs/JSON, body cap, log redaction and error disclosure.

## P2 — operational hardening

- Secure HttpOnly/SameSite cookie sessions, CSRF defenses, MFA/SSO, invitation lifecycle and account recovery.
- Live database readiness, rate limiting, credential-stuffing defenses and security alerting.
- Approved configurable retention schedule, legal-hold workflow and verified downstream deletion.
- Tamper-evident/WORM audit retention, managed secret rotation, backup/restore and disaster recovery.
- Independent penetration testing, dependency/container scanning and periodic privacy/legal review.

## Validation

CI runs `npm install`, `npm run typecheck`, `npm test`, `npm audit --omit=dev --audit-level=high` and `npm run build`. Evidence applies only to the exact PR head SHA. No deployment, identity verification or legal compliance certification is implied.

## Transactional workflow concurrency coverage
| Scenario | Automated evidence | Boundary |
|---|---|---|
| Two simultaneous check-in requests | MongoDB replica-set integration test expects one transition and one audit event | Requires replica-set transaction support |
| Badge issue racing with check-out | Integration test verifies a checked-out visit cannot retain a newly issued active badge | Tests VisitorOS records only; no physical badge or door-control system |
| Badge return and audit persistence | Integration test verifies the badge update and matching audit record | Does not validate a physical badge return |
