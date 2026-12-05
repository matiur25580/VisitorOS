# Security baseline and privacy boundary

## Implemented
- Helmet security headers; Express identification header disabled.
- Exact-origin CORS configuration and 32 KB JSON request limit.
- Zod environment validation before server startup.
- Pino redaction for authorization, passwords, tokens and visitor identity/contact-like fields.
- Stable error envelopes without internal exception details.
- Bounded MongoDB server selection timeout and graceful SIGTERM/SIGINT shutdown.

## Not implemented
Authentication, tenant isolation, role-based authorization, rate limiting, identity verification, badge credential generation, physical access-control integration, encrypted document storage, audit immutability, backup/retention policy and independent security assessment are not part of Milestone 1.

Do not store real visitor identity documents, government identifiers, phone numbers, personal addresses, biometric data or sensitive facility details in this preview. Use synthetic data only. This foundation does not verify identities or authorize physical entry.
