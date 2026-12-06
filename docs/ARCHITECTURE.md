# VisitorOS architecture — Milestone 2

## Tenant identity
Registration creates an organization, user and owner membership. Passwords use scrypt with random salts. Access tokens are HMAC-SHA256 signed with a 15-minute expiry. Refresh token values are stored only as SHA-256 hashes, have a 30-day TTL and rotate through a conditional one-time revocation update. A selected organization header is only a selector: each tenant API request rechecks active membership before setting the server-side tenant context.

## Domain modules
- Sites: organization-scoped facilities with unique site codes.
- Visitors: pre-registration, visit purpose, host, site, visit window and approval lifecycle.
- Approvals: host/authorized staff decision with reviewer note and actor reference.
- Reception: approved visit check-in and checked-in visit check-out transitions.
- Contractors: company, contact, work scope, sponsor and site references.
- Badge records: badge reference metadata linked to an active visit; no credential is minted.
- Audit events: organization-scoped application event records.

List APIs use bounded pagination. Every site, visit, contractor, badge and audit lookup is tenant-filtered. Host and contractor sponsor references are validated against active organization membership.

## Physical security boundary
Badge records are metadata references only. The app does not verify identity, print or cryptographically issue credentials, unlock doors, enforce anti-passback, or connect to physical access-control hardware. Site staff remain responsible for all identity checks and entry decisions.

## Site access assurance — Milestone 3
- Site occupancy is derived from tenant-scoped Visitor, Site and BadgeRecord data; it reports recorded check-ins, upcoming approved visits, overdue checked-in visits and unreturned badge references.
- Site access logs return a bounded recent set of visit and badge metadata after validating the site in the active organization.
- Pending/approved visits can be cancelled by an authorized host or operator; approved visits may be marked no-show only after their visit window ends.
- Check-out requires issued badge references to be returned first.

## Privacy lifecycle and reporting — Milestone 4
- Site activity reporting groups tenant-scoped visit records by site and status within a bounded 90-day window and excludes visitor names/contact details.
- Redaction candidates include only terminal visits whose scheduled end is at least 30 days old and whose personal fields have not already been redacted.
- Redaction replaces visitor name/purpose and clears organization/contact fields while preserving operational linkage and recording an audit event.
- Audit CSV export is tenant-scoped, role-gated and bounded to 5,000 rows / 366 days.
