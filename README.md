# OpenStock AI

An open-source inventory and sales management starter for small businesses. Built with Next.js, React, TypeScript, Prisma and PostgreSQL.

**Status: early preview (v0.10.0).** The signed-in dashboard now reads products and stock movements from PostgreSQL and writes product creation, purchases, sales and stock adjustments through server APIs. This is an early preview, not production-ready accounting software.

## Current preview features

- Chinese-language inventory dashboard with product search, CSV exports, product editing and safe product archiving
- Validated atomic CSV product import (up to 500 rows per batch, with duplicate SKU and row-level validation)
- Supplier and customer directory APIs and management screen with organization isolation and role checks
- Database schema and migration for suppliers, customers, purchase orders and sales orders
- Atomic purchase and sales order APIs and management screen that write order lines and stock ledger entries together
- Workspace report API for inventory valuation, sales, purchases and clearly labelled estimated gross profit
- PostgreSQL-backed purchase stock-in, sales stock-out and stock ledger
- Low-stock and out-of-stock indicators
- PostgreSQL data model for organizations, users, memberships, products and stock movements
- Email/password login using bcrypt password hashes
- Signed HTTP-only session cookies
- Organization-scoped product and stock movement APIs
- OWNER, ADMIN, STAFF and VIEWER membership roles; VIEWER is read-only for business APIs
- Atomic stock movement transaction with insufficient-stock checks
- Docker Compose setup with PostgreSQL persistent volume

**Important:** Core product and inventory workflows are connected to PostgreSQL. Supplier/customer directories, purchase/sales order processing and report calculations are available as backend APIs; native XLSX upload, multi-line order entry, partner editing/archiving and full accounting-grade historical cost calculations are not yet complete.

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
- `POST /api/products/import`: validate and atomically import up to 500 CSV product rows.
- `GET/POST /api/suppliers`: list or create supplier records.
- `GET/POST /api/customers`: list or create customer records.
- `GET/POST /api/purchase-orders`: list or create completed purchase orders; creation posts stock receipts and ledger entries atomically.
- `/partners`: supplier and customer directory screen.
- `/orders`: purchase and sales order entry and history screen.
- `GET/POST /api/sales-orders`: list or create completed sales orders; creation checks stock and posts deductions atomically.
- `GET /api/reports`: workspace inventory and operating summary; accepts optional `from` and `to` date parameters.
- `GET /api/transactions`: list up to 500 stock movements.
- `POST /api/transactions`: record PURCHASE, SALE, ADJUSTMENT_IN or ADJUSTMENT_OUT movements (OWNER, ADMIN and STAFF).

The API derives the organization from the signed session, not from a client-supplied organization ID. VIEWER members can read but cannot create products or stock movements. Passwords are stored as bcrypt hashes. Session cookies are HTTP-only, SameSite=Lax and Secure in production.

## Security and operational limitations

- The first release supports one workspace membership per login session; workspace switching and invitations are not implemented.
- Public self-registration, password reset, MFA, login rate limiting and detailed audit logs are not implemented.
- The dashboard's primary product and stock movement workflows use PostgreSQL. Browser local storage is not used as the source of truth.
- Docker volume persistence is not a backup. Configure external, tested backups before storing important records.
- Do not expose a public production deployment until rate limiting, CSRF/origin controls, monitoring, backup/restore and security review are completed.
- No formal accounting, tax, or regulated-inventory guarantees are provided.
- Change all example credentials and secrets before deployment.

## Roadmap

1. Add validated CSV import, supplier/customer records and purchase/sales order workflows.
2. Add user invitation, password reset, rate limiting and stronger session lifecycle controls.
3. Add automated unit/integration tests and verify concurrent inventory updates.
4. Add backup/restore, audit history and deployment monitoring.
5. Add reports and optional AI-assisted insights with explicit user consent.

## Contributing

Issues and pull requests are welcome. Please include steps to reproduce bugs and tests for behavior changes.

## License

MIT. See [LICENSE](./LICENSE).
