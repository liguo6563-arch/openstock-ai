# OpenStock AI

An open-source inventory and sales management starter for small businesses. Built with Next.js, React, TypeScript, Prisma and PostgreSQL.

**Status: early preview (v0.3.0).** The browser dashboard still uses local storage. PostgreSQL schema and authenticated server API endpoints are now included as a separate backend foundation; the current browser UI is not yet connected to those endpoints. This is not production-ready and must not be used as the sole record for real business operations.

## Current preview features

- Chinese-language inventory dashboard
- Product list, search, add product and stock adjustment
- Purchase stock-in and sales stock-out preview workflows
- Stock movement ledger and CSV exports
- Low-stock and out-of-stock indicators
- Responsive desktop and mobile layout
- PostgreSQL data model for organizations, products and stock movements
- Server API endpoints for product records and atomic stock movements
- Bearer-token protection for business API endpoints
- Docker Compose setup with PostgreSQL persistent volume

The dashboard starts with sample data stored in the browser. It is not synchronized with PostgreSQL yet.

## Quick start with Docker

1. Install Docker Engine or Docker Desktop with the Compose plugin.
2. Copy `.env.example` to `.env`.
3. Set a strong, unique `POSTGRES_PASSWORD` and `OPENSTOCK_API_TOKEN` in `.env`.
4. Start the application:

```bash
docker compose up --build -d
```

5. Open http://localhost:3000.

The container waits for PostgreSQL, applies Prisma migrations and creates the configured demo workspace before starting Next.js. PostgreSQL data is stored in the `openstock-db` Docker volume.

## Run locally

Requirements: Node.js 22 or later and npm. A PostgreSQL server is required for database-backed endpoints.

```bash
npm install
cp .env.example .env
npm run db:setup
npm run dev
```

Open http://localhost:3000.

## Database configuration

Set these variables in `.env`:

- `DATABASE_URL`: PostgreSQL connection string.
- `OPENSTOCK_ORGANIZATION_ID`: workspace identifier used by the current single-workspace API scaffold.
- `OPENSTOCK_ORGANIZATION_NAME`: workspace display name created by the bootstrap script.
- `OPENSTOCK_API_TOKEN`: long random bearer token required by the product and transaction APIs.

Useful commands:

```bash
npm run db:generate
npm run db:migrate
npm run db:setup
npm run db:studio
```

## API preview

Business endpoints require an HTTP header:

```
Authorization: Bearer YOUR_OPENSTOCK_API_TOKEN
```

- `GET /api/health`: checks whether PostgreSQL is configured and reachable.
- `GET /api/products`: lists active products for the configured workspace.
- `POST /api/products`: creates a product. Required fields: `sku`, `name`; optional: `category`, `cost`, `price`, `stock`, `minStock`.
- `GET /api/transactions`: lists up to 500 stock movements.
- `POST /api/transactions`: records a movement. Required fields: `productId`, `type` (`PURCHASE`, `SALE`, `ADJUSTMENT_IN`, `ADJUSTMENT_OUT`), `quantity`, `unitPrice`.

Stock movement creation and product stock updates occur in a database transaction. Outgoing movements reject insufficient stock. The transaction API uses serializable isolation and returns a conflict response if a concurrent update must be retried.

## Important security and data limitations

- The current API uses one server-configured workspace and a shared bearer token. It does not yet have individual user accounts, sessions, role-based access, or tenant membership management.
- Do not expose the API publicly or share the bearer token. Put the app behind a trusted network or additional access control until user authentication is implemented.
- The browser dashboard remains local-storage based and does not yet use the PostgreSQL APIs.
- Clearing browser data can delete local preview records. Export CSV backups regularly.
- There is no automated backup/restore procedure yet. The Docker volume is persistence, not a backup.
- No formal accounting, tax, or regulated-inventory guarantees are provided.
- Change all example passwords and secrets before deployment.

## Roadmap

1. Connect the browser dashboard to the PostgreSQL APIs with safe loading and error states.
2. Add individual user authentication, sessions, organization membership and role-based permissions.
3. Add automated unit and integration tests, including concurrent stock update tests.
4. Add database backup/restore, audit logs, product import validation and operational monitoring.
5. Add reports and optional AI-assisted natural-language insights with explicit user consent.

## Contributing

Issues and pull requests are welcome. Please include steps to reproduce bugs and tests for behavior changes.

## License

MIT. See [LICENSE](./LICENSE).
