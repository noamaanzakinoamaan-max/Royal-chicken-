# ChickenOS — early foundation

A local-first demonstration and initial implementation of a chicken shop management application. **This is not production-ready.** It does not yet implement the requested super-admin portal, staff administration, payment review, supplier/purchase workflows, refunds, expenses, audit UI, database-level tenant isolation, backups, reminders, WhatsApp, telephony, printing, or deployment hardening. Do not use it for real shop or payment data.

## Run locally

Requires Node 22. `npm install && npm start`, then visit port 3000. The default local demo login is `owner@chickenos.demo` / `chickenos123`. The sample shop, products, customers and transactions are clearly demo data. Set `DEMO_MODE=false` to disable demo bootstrap; account provisioning is not yet implemented. SQLite data is stored in `data/chickenos.db` and excluded from git.

Implemented: server-side session login, tenant-scoped reads and writes for the demo owner, inventory and customer creation, basic single-item sales with stock deduction, subscription expiry guard on new sales, and pending payment-reference submission. References are not verified or approved. The in-memory session store, random development secret, SQLite and experimental Node SQLite API are not suitable for production. Production requires persistent sessions, managed database with enforced row-level security, secure provisioning, CSRF protection, rate limiting, and a complete security review.

## Supabase foundation (not connected to the prototype)

`supabase/migrations/202612080001_foundation.sql` is an initial PostgreSQL schema with row-level policies, tenant-bound foreign keys and transactional functions for single-item sales and manual subscription review. The foundation was applied to the dedicated ChickenOS Supabase project. A rollback-only SQL smoke test checked tenant reads, cross-tenant sale rejection, stock deduction, expiry blocking, and payment approval authorization; comprehensive security and concurrency testing is still required. The local prototype still uses SQLite. Before production, add account and admin provisioning, a real Supabase-authenticated application, comprehensive isolation/concurrency tests, and the missing modules listed above. Never put a service-role key in browser code. A payment reference is not proof of payment; review must follow independent verification.

## Hosted Supabase adapter (work in progress)

`npm run build` creates a static Vercel-compatible build in `dist/` when `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are set. Only use a publishable/anon key, never a service-role or secret key. The hosted build uses Supabase Auth, keeps the session in memory, and calls the RLS-protected tables and RPCs in the foundation migration. Reloading the page requires signing in again. The SQLite demo remains available through `npm start` and is separate from the hosted build.

**Do not deploy for real shops yet:** users and shop memberships cannot be provisioned from the application, and the admin portal and many required features remain absent. The hosted adapter and its authorization boundaries have not yet been integration-tested. Dashboard lists are capped at 1,000 records, so their totals are not reliable for larger datasets. Test all RLS, subscription, concurrent sales, and recovery workflows against a disposable database before any production use.

### Purchasing and expenses milestone

The Supabase schema now includes owner-only suppliers, purchases and expenses. Recording a purchase atomically increases product stock and changes the product's current unit cost; it is not weighted-average costing and does not yet account for wastage. Owner-only expense and purchasing database permissions, stock increment and expense creation passed a rollback-only Supabase SQL smoke test. The hosted adapter exposes these flows, but browser-to-Supabase integration tests and comprehensive concurrency, security, recovery and profit/loss tests remain outstanding. Do not use this milestone for real data.
