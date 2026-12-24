# OpenStock AI

An open-source inventory and sales management starter for small businesses. Built with Next.js, React and TypeScript.

**Current status: early preview (v0.1.0).** The current release is an early front-end preview. Product and transaction data are stored in the browser's local storage and are not yet suitable for production, multi-user use, accounting, or regulated inventory workflows.

## Features in this preview

- Chinese-language inventory dashboard
- Product list with search
- Add product records
- Stock quantity adjustment
- Low-stock and out-of-stock indicators
- Product CSV export
- Purchase stock-in records with automatic stock increases
- Sales stock-out records with stock availability checks
- Stock movement ledger and transaction CSV export
- Basic purchase/sales totals for preview reporting
- Responsive desktop and mobile layout
- Docker and Docker Compose starter deployment

The dashboard starts with clearly labelled sample data. Replace it with your own records before relying on the figures.

## Run locally

Requirements: Node.js 22 or later and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Run with Docker

```bash
docker compose up --build
```

Open http://localhost:3000.

## Data and security notes

- Product records are currently stored in the browser's local storage on the device and browser where they were entered.
- Clearing browser data can delete those records. Export your CSV regularly.
- There is no authentication, server database, audit log, or cloud backup in this preview.
- Do not store sensitive customer, employee, or financial information in this prototype.
- The sample dashboard values are illustrative, not real business data.

## Roadmap

1. Add automated tests and validate the production build.
2. Replace browser-only storage with a server-side database and immutable stock movement ledger.
3. Add PostgreSQL persistence, migrations, authentication and role-based access.
4. Add audit logs, backup/restore, data import validation and multi-tenant isolation.
5. Add reports and optional AI-assisted natural-language insights with explicit user consent.

## Contributing

Issues and pull requests are welcome. Please include steps to reproduce bugs and tests for behavior changes.

## License

MIT. See [LICENSE](./LICENSE).
