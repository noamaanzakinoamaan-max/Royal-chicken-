# Migrations applied to live Supabase project dppgarqycagakmjxbwgp (chickenos)
1. 20261208013343 foundation (pre-existing: shops, memberships, platform_admins, products, customers, sales, sale_items, subscription_payments, audit_log, suppliers, purchases, expenses + RLS + core RPCs)
2. chickenos_production_v2 — shop/product/customer/sales extensions, orders, stock_movements, daily_stock, customer_payments, attendance, shifts, notification_log, platform_settings, profiles, storage bucket payment-proofs, RLS
3. chickenos_rpc_v2 — shop_subscription_valid, create_sale_multi, refund_sale, collect_customer_payment, adjust_stock, admin_extend_subscription, admin_set_shop_status, submit_payment_v2, hardened review_payment (idempotent, extends by months)
4. chickenos_patch_purchase_storage — record_purchase stock-movement logging, storage policies, reporting view
Full SQL is versioned in Supabase Dashboard > Database > Migrations. Re-apply in order on a fresh project if restoring.
