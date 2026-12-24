# OpenStock AI

An open-source inventory and sales management starter for small businesses. Built with Next.js, React, TypeScript, Prisma and PostgreSQL.

**Status: early preview (v0.4.0).** The dashboard still stores business records in browser local storage. PostgreSQL APIs, an initial owner login flow and organization membership roles are now scaffolded, but the dashboard is not yet synchronized with the database. This is not production-ready and must not be used as the sole record for real business operations.

## Current preview features

- Chinese-language inventory dashboard with product search and CSV exports
- Purchase stock-in, sales stock-out preview workflows and stock ledger
- Low-stock and out-of-stock indicators
- PostgreSQL data model for organizations, users, memberships, products and stock movements
- Email/password login using bcrypt password hashes
- Signed HTTP-only session cookies
- Organization-scoped product and stock movement APIs
- OWNER, ADMIN, STAFF and VIEWER membership roles; VIEWER is read-only for business APIs
- Atomic stock movement transaction with insufficient-stock checks
- Docker Compose setup with PostgreSQL persistent volume

**Important:** Login currently protects dashboard access and server APIs, but the dashboard's product and transaction data still use local storage. Do not mistake this for a completed cloud-synced application.

## Quick start with Docker

1. Install Docker Engine or Docker Desktop with the Compose plugin.
2. Copy `.env.example` to `.env`.
3. Set unique values for `POSTGRES_PASSWORD`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (at least 12 characters), and `SESSION_SECRET` (at least 32 random characters).
4. Start the application:

```bash
docker compose up --build -d
```

5. Open http://localhost:3000 and sign in with the owner email and password from `.env`.

The container waits for PostgreSQL, applies Prisma migrations and provisions the first workspace owner. PostgreSQL data is stored in the `openstock-db` Docker volume.

## Run locally

Requirements: Node.js 22 or later and PostgreSQL.

```bash
npm install
cp .env.example .env
npm run db:setup
npm run dev
```

Open http://localhost:3000.

## Environment variables

- `DATABASE_URL`: PostgreSQL connection string.
- `OPENSTOCK_ORGANIZATION_ID`: workspace identifier used by the initial single-workspace bootstrap.
- `OPENSTOCK_ORGANIZATION_NAME`: workspace display name.
- `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_PASSWORD`: first owner account provisioned by the seed script.
- `SESSION_SECRET`: at least 32 characters, used to sign session cookies.

Do not commit `.env` or publish secrets.

## API preview

The browser session is an HTTP-only cookie. Endpoints:

- `GET /api/health`: PostgreSQL health check.
- `POST /api/auth/login`: sign in with `email` and `password`.
- `POST /api/auth/logout`: clear the session cookie.
- `GET /api/auth/me`: current user and workspace session.
- `GET /api/products`: list active products for the signed-in workspace.
- `POST /api/products`: create a product (OWNER, ADMIN and STAFF).
- `GET /api/transactions`: list up to 500 stock movements.
- `POST /api/transactions`: record PURCHASE, SALE, ADJUSTMENT_IN or ADJUSTMENT_OUT movements (OWNER, ADMIN and STAFF).

The API derives the organization from the signed session, not from a client-supplied organization ID. VIEWER members can read but cannot create products or stock movements. Passwords are stored as bcrypt hashes. Session cookies are HTTP-only, SameSite=Lax and Secure in production.

## Security and operational limitations

- The first release supports one workspace membership per login session; workspace switching and invitations are not implemented.
- Public self-registration, password reset, MFA, login rate limiting and detailed audit logs are not implemented.
- The current UI still uses local storage and has not yet been wired to the PostgreSQL APIs.
- Docker volume persistence is not a backup. Configure external, tested backups before storing important records.
- Do not expose a public production deployment until rate limiting, CSRF/origin controls, monitoring, backup/restore and security review are completed.
- No formal accounting, tax, or regulated-inventory guarantees are provided.
- Change all example credentials and secrets before deployment.

## Roadmap

1. Connect dashboard product and transaction workflows to PostgreSQL APIs.
2. Add user invitation, password reset, rate limiting and stronger session lifecycle controls.
3. Add automated unit/integration tests and verify concurrent inventory updates.
4. Add backup/restore, audit history and deployment monitoring.
5. Add reports and optional AI-assisted insights with explicit user consent.

## Contributing

Issues and pull requests are welcome. Please include steps to reproduce bugs and tests for behavior changes.

## License

MIT. See [LICENSE](./LICENSE).
