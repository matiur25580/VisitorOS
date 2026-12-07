# VisitorOS API reference — Milestone 4

Base path: `/api/v1`. JSON request/response bodies except audit CSV. The API manages tenant-scoped visitor and contractor workflows and operational records; it is not a physical access-control, identity-verification or life-safety system.

## Authentication and tenant context

Public routes:
- `POST /auth/register`: organizationName, displayName, email, password (12–128 characters); creates user, organization, owner membership and refresh session.
- `POST /auth/login`: email/password; returns access/refresh tokens, user and active organizations.
- `POST /auth/refresh`: refreshToken; revokes presented active refresh session and issues a replacement pair.
- `POST /auth/logout`: refreshToken; revokes a matching active session and returns 204.

Protected routes require `Authorization: Bearer <accessToken>` and `X-Organization-Id: <organizationId>`. The server verifies active membership on every tenant request and derives role from that membership. Roles: owner, admin, reception, host, security, viewer. The organization header alone never grants access.

Passwords use scrypt with random salts. Access tokens are HMAC-SHA256 signed and expire after 15 minutes. Refresh tokens are opaque random values stored as SHA-256 hashes and expire after 30 days. Configure a unique ACCESS_TOKEN_SECRET of at least 32 characters. Registration uses compensating cleanup, not a MongoDB transaction.

## Health and platform

| Method | Path | Access | Behavior |
|---|---|---|---|
| GET | `/health/live` | Public | Process liveness |
| GET | `/health/ready` | Public | Static readiness response; not a live database probe |
| GET | `/api/v1/platform` | Public | API version and implemented capabilities |

## Sites, visits, hosts and contractors

| Method | Path | Access | Contract |
|---|---|---|---|
| GET | `/sites` | Any active member | Lists active sites in tenant |
| POST | `/sites` | owner, admin | Creates site: name, code, optional addressLabel/timezone |
| GET | `/visits?page=1&limit=20` | Any active member | Tenant visit register; limit capped at 100 |
| POST | `/visits` | owner, admin, reception, host | Pre-registers fullName, visitPurpose, hostUserId, siteId, visitStart, visitEnd; optional organizationName/contactEmail; validates time window, active tenant site and host |
| PATCH | `/visits/:id/approval` | owner, admin, host, security | decision approved/rejected, optional note; host restricted to own hosted visit |
| PATCH | `/visits/:id/check-in` | owner, admin, reception, security | Approved visit only within scheduled arrival window |
| PATCH | `/visits/:id/check-out` | owner, admin, reception, security | Checked-in visit only after all badge references returned |
| POST | `/visits/:id/badge` | owner, admin, reception, security | Creates badge reference metadata for checked-in visit |
| PATCH | `/badges/:id/return` | owner, admin, reception, security | Returns badge reference only while linked visit is checked in |
| GET | `/contractors?page=1&limit=20` | Any active member | Tenant contractor register; limit capped at 100 |
| POST | `/contractors` | owner, admin, security | Creates contractor; site must be active and sponsor an active tenant member |
| GET | `/audit?page=1&limit=20` | owner, admin, security | Tenant-scoped audit events |

Visit status begins at pending_approval; approval/rejection, check-in and check-out are guarded transitions. Badge values are references only, not live access credentials.

## Site occupancy and access assurance

| Method | Path | Access | Contract |
|---|---|---|---|
| GET | `/analytics/site-occupancy` | owner, admin, reception, security | Per-active-site counts: checked-in visitors, approved arrivals in next 24 hours, overdue checked-in visits and outstanding badge references |
| GET | `/sites/:id/access-log` | owner, admin, reception, security | Up to 100 recent tenant visits and badge-reference metadata |
| POST | `/visits/:id/cancel` | owner, admin, reception, host | Requires reason; pending/approved visits only; host restricted to own visit |
| POST | `/visits/:id/no-show` | owner, admin, reception, security | Requires note; performs a single conditional update and changes only an approved visit whose scheduled end has elapsed; competing status changes cannot be overwritten by a stale read |

Occupancy is derived from application records and may not represent everyone physically present. It is not an emergency muster or life-safety count.

## Privacy lifecycle and reporting

| Method | Path | Access | Contract |
|---|---|---|---|
| GET | `/reports/site-activity?from=&to=` | owner, admin, reception, security | Tenant counts by site/status over maximum 90-day range; excludes visitor names/contact fields |
| GET | `/visits/redaction-candidates` | owner, admin | Up to 200 terminal visits at least 30 days past scheduled end; no names/contact details |
| POST | `/visits/:id/redact` | owner, admin | Requires reason; rechecks terminal status and 30-day threshold, redacts personal fields and audits attribution |
| GET | `/audit/export.csv?from=&to=&action=&resourceType=&limit=` | owner, admin, security | Tenant CSV; default 90-day range, max 366-day window and 5,000 rows |

The 30-day threshold is a prototype default, not legal guidance. Redaction replaces fullName/visitPurpose, clears organizationName/contactEmail, and retains operational references. It does not erase backups, logs, external systems or downstream exports. CSV values are quoted and formula-leading cells prefixed to reduce spreadsheet formula injection.

## Common HTTP behavior

- Validation: 422 VALIDATION_ERROR; invalid date range: 422 INVALID_DATE_RANGE.
- Authentication: 401 UNAUTHENTICATED or INVALID_TOKEN; missing organization: 400 ORGANIZATION_REQUIRED; inactive/non-member organization: 403 FORBIDDEN.
- Missing route/resource: 404; invalid lifecycle operation: often 409; duplicate unique value: 409 CONFLICT.
- Paginated collections generally return items, page, limit and total.
- Helmet, configured-origin CORS, strict 32 KiB JSON limit, Zod validation, stable errors and disabled Express identification header are enabled.

## Explicit limitations

No identity-document vault, biometric verification, screening, physical badge printing, door-controller integration, emergency muster, visitor messaging, MFA/SSO, rate limiting, password recovery, invitations, session/device management, automated retention scheduler or tamper-proof audit store is implemented. Browser tokens use localStorage in this prototype; production requires reviewed Secure/HttpOnly/SameSite cookie sessions and CSRF controls. Use synthetic data only; do not enter government IDs, identity scans, biometrics, private phone numbers, personal addresses or sensitive facility-security details.
