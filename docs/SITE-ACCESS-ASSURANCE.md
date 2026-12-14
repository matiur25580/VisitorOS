# Site occupancy and access assurance

## Scope
Milestone 3 adds site-level operational counts, recent access logs and explicit visit exception workflows. The data is derived from VisitorOS records only; it does not represent every person physically present at a facility.

## Site occupancy analytics
GET /api/v1/analytics/site-occupancy returns, per active tenant site, the count of checked-in visitors, approved visits scheduled in the next 24 hours, overdue checked-in visits and outstanding badge references. Access is limited to owner/admin/reception/security roles.

## Access logs
GET /api/v1/sites/:id/access-log returns up to 100 recent tenant-scoped visits and associated badge reference metadata for an active site. Names and visit-purpose fields should remain synthetic in this prototype.

## Visit exceptions
- POST /api/v1/visits/:id/cancel permits an authorized host or operator to cancel pending or approved visits with a reason.
- POST /api/v1/visits/:id/no-show permits owner/admin/reception/security to mark an approved visit as no-show only after its scheduled end time.
- Check-out is blocked while any badge reference for that visit remains unreturned. Badge return is permitted only while the linked visit is checked in.

All actions emit organization-scoped audit events. The no-show status is a recordkeeping outcome, not a disciplinary or risk determination.

## Limitations
This module is not a physical access-control system, emergency muster tool, life-safety system, identity verification product or people-location tracker. Counts may be incomplete if site staff do not record arrivals and departures. It does not integrate with door controllers, badge printers, emergency services or building management systems. Use synthetic data only.

## Transactional concurrency
Approval, check-in, check-out, badge issue/return, cancellation and no-show operations serialize through a per-visit workflow revision. Their audit records are written in the same MongoDB transaction. Badge issue and check-out cannot race into a state where a checked-out visit retains an active badge reference. MongoDB must run as a replica set or sharded cluster for these guarantees.
