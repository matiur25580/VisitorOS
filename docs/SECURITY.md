# Security and privacy boundary

## Implemented
- Scrypt password hashing with random per-password salts.
- 15-minute HMAC-SHA256 access tokens; opaque refresh token values stored as SHA-256 hashes with single-use rotation and revocation.
- Active organization membership rechecked server-side for every tenant API request.
- RBAC roles: owner, admin, reception, host, security and viewer.
- Organization-scoped MongoDB filters and unique site-code/badge-reference constraints.
- Host and contractor sponsor must be active members of the selected organization.
- Zod request validation, bounded JSON body, Helmet, exact-origin CORS and stable errors.
- Pino redaction includes authorization, password/token and visitor identity/contact-like fields.

## Known limitations
Prototype browser tokens are stored in localStorage; production should use Secure HttpOnly SameSite cookies and CSRF protection. No MFA, SSO, rate limiting, password recovery, invitation workflow, session/device management or independent security assessment is included. Organization registration uses compensating cleanup rather than a MongoDB transaction. Audit events are append-oriented by application convention, not tamper-proof. No encrypted identity-document vault, biometric verification, visitor screening, physical badge printing, door access control, emergency muster integration or retention/legal policy is implemented.

Use synthetic visitor records only. Never store government ID numbers, identity scans, biometrics, private phone numbers, personal addresses or sensitive facility-security details in this prototype.

## Milestone 3 site-access controls
- Occupancy analytics and access logs are tenant-scoped and limited to owner/admin/reception/security roles.
- Visit cancellation and no-show actions use explicit status/time guards and emit audit events.
- Check-out is blocked while an issued badge reference remains outstanding; badge return is limited to an active checked-in visit.
- Occupancy values are derived from application records only and must not be treated as a complete physical headcount or emergency muster record.

## Milestone 4 privacy and reporting controls
- Site activity reports are tenant-scoped, date-bounded and omit visitor names and contact details.
- Only owner/admin can view redaction candidates or redact terminal visits after the prototype 30-day retention threshold.
- Redaction stores generic placeholders and clears contact fields; audit metadata records the policy and field names, not the submitted reason text.
- Audit CSV export is limited to owner/admin/security, tenant-scoped and bounded; CSV formula-leading values are prefixed.
- The 30-day threshold is not legal advice. Redaction does not erase backups, external systems or downstream exports; production requires an approved retention schedule and privacy review.


## API security assurance

See [security test matrix](security-test-matrix.md) for automated HTTP evidence and prioritized P0/P1/P2 assurance gaps.

## Transactional visitor access workflows
- Visitor approval, check-in, check-out, badge issue/return, cancellation and no-show transitions use an optimistic parent visitor workflow revision inside a MongoDB transaction.
- Each successful lifecycle mutation and its audit event commit together; failed or competing transitions do not leave orphan audit records.
- Badge issue and check-out serialize against the same parent visit revision. A badge cannot be issued after check-out, and check-out cannot commit while an active badge reference exists.
- Existing visitor documents without a workflow revision are supported as revision zero.
- These lifecycle guarantees require MongoDB replica-set or sharded-cluster transaction support.
