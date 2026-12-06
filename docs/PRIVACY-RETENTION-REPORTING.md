# Privacy lifecycle and audit reporting

## Site activity reporting
GET /api/v1/reports/site-activity?from=&to= returns tenant-scoped counts by site and visit status for a maximum 90-day date window. The report excludes visitor names and contact details.

## Retention candidates
GET /api/v1/visits/redaction-candidates is limited to owner/admin and returns up to 200 terminal visits (checked_out, rejected, cancelled or no_show) whose scheduled end was at least 30 days ago and whose personal fields have not already been redacted. The list intentionally excludes names and contact details.

## Personal-field redaction
POST /api/v1/visits/:id/redact requires owner/admin and a reason. The API rechecks terminal status and the 30-day retention threshold. It replaces fullName and visitPurpose with generic redaction labels and clears organizationName/contactEmail, while retaining site, visit-window, status, approval attribution and badge-reference metadata. The action records an audit event with field names and policy identifier, not the submitted reason text.

## Audit export
GET /api/v1/audit/export.csv is limited to owner/admin/security, scoped to the active organization, bounded to 5,000 rows and a maximum 366-day window. CSV cells are quoted and formula-leading values are prefixed.

## Limitations
The 30-day period is a prototype default, not a legal retention recommendation. Production retention must be configured against applicable privacy law, contracts and organizational policy. Redaction is application-level field replacement; it does not erase backups, logs, external systems or downstream exports. Audit events are not tamper-proof. Use synthetic data only.
