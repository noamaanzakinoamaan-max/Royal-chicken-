# ChickenOS — Chicken Shop Management SaaS

Multi-tenant SaaS for chicken shops (POS, inventory, CRM/udhaar, orders, staff, subscriptions).
Owned & developed by **Noamaan Shaikh**. ₹199/month per shop.

- **Live app:** deployed on Vercel (see docs/SETUP.md)
- **Database/Auth:** Supabase project `chickenos` (`dppgarqycagakmjxbwgp`, ap-south-1)
- **Stack:** Next.js 15, TypeScript, Tailwind, Supabase (Postgres + RLS + RPC), Recharts

## Roles
- **Super Admin** (`/admin/login`) — creates/suspends shops, approves UPI payments, platform revenue, UPI/QR & pricing config, audit logs, integrations.
- **Shop Owner** (`/login`) — dashboard, POS, inventory, purchases, CRM/udhaar, orders, expenses, profit reports, staff, subscription renewal.
- **Staff** (`/login`) — POS, customers, orders, attendance only. Enforced by Postgres Row Level Security, not just UI.

## Security model
- Every shop's data carries `shop_id`; RLS policies + `SECURITY DEFINER` RPCs verify membership from `auth.uid()` server-side. Tenant IDs from the browser are never trusted for prices/totals (POS totals computed from DB prices).
- Service-role key is server-only (API routes verify caller role first). Never exposed to the browser.

## Run locally
```bash
cp .env.example .env.local  # fill keys
npm install
npm run dev
```

See `docs/SETUP.md` for onboarding, subscription flow and integrations.
