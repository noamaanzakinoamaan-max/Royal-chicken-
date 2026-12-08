# ChickenOS — early foundation

A local-first demonstration and initial implementation of a chicken shop management application. **This is not production-ready.** It does not yet implement the requested super-admin portal, staff administration, payment review, supplier/purchase workflows, refunds, expenses, audit UI, database-level tenant isolation, backups, reminders, WhatsApp, telephony, printing, or deployment hardening. Do not use it for real shop or payment data.

## Run locally

Requires Node 22. `npm install && npm start`, then visit port 3000. The default local demo login is `owner@chickenos.demo` / `chickenos123`. The sample shop, products, customers and transactions are clearly demo data. Set `DEMO_MODE=false` to disable demo bootstrap; account provisioning is not yet implemented. SQLite data is stored in `data/chickenos.db` and excluded from git.

Implemented: server-side session login, tenant-scoped reads and writes for the demo owner, inventory and customer creation, basic single-item sales with stock deduction, subscription expiry guard on new sales, and pending payment-reference submission. References are not verified or approved. The in-memory session store, random development secret, SQLite and experimental Node SQLite API are not suitable for production. Production requires persistent sessions, managed database with enforced row-level security, secure provisioning, CSRF protection, rate limiting, and a complete security review.
