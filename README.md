# VisitorOS

**Enterprise visitor and contractor access operations platform** for offices and facilities, coordinating pre-registration, host approvals, reception workflows, contractor visits and auditable site-access records.

## Milestone 1 — Enterprise foundation
- React 19 + TypeScript + Vite frontend shell.
- Node.js 22 + Express 5 + TypeScript API and Mongoose/MongoDB connection bootstrap.
- Zod environment validation and Pino structured logging with identity/contact-field redaction.
- Helmet, explicit CORS, bounded JSON parser and stable error responses.
- Liveness, readiness and platform metadata endpoints.
- Vitest + Supertest API tests.
- Dockerfile, MongoDB Compose stack and GitHub Actions CI.
- Architecture, security, local setup and scope-boundary documentation.

## Local development
1. Copy `.env.example` to `.env`.
2. Run `npm install` using Node.js 22+ and npm 10+.
3. Start MongoDB locally.
4. Run `npm run dev` for the API and `npm run dev:web` for the frontend.
5. API liveness: `GET http://localhost:4000/health/live`; frontend: `http://localhost:5173`.

Alternatively run `docker compose up --build` for MongoDB and API.

## Scope boundaries
This is a foundation preview, not an identity verification or physical access-control system. Authentication, tenant isolation, visitor records, host approvals, contractor workflows, check-in/check-out, badge issuance and audit history are not implemented. No identity verification, access credential or door-control integration is claimed. Use synthetic data only; do not enter real visitor PII, identity documents, biometric data or sensitive facility details.

See [Architecture](docs/ARCHITECTURE.md) and [Security](docs/SECURITY.md).
