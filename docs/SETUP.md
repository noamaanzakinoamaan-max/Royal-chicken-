# ChickenOS — Setup & Operations (Owner: Noamaan Shaikh)

## Super Admin
- Login: `/admin/login` with your Super Admin email (shaikhnoamaan13@gmail.com).
- First login: use the temporary password provided at delivery, then change it (Supabase Dashboard → Authentication → Users → reset, or Forgot flow).
- Only accounts listed in DB table `platform_admins` can enter `/admin`. To add another admin: insert their auth user id into `platform_admins`.

## Configure money (do this first)
1. Admin → Platform Settings: set your UPI ID, display name, price (₹199), trial days (7). Save.
2. Shops instantly see your UPI ID + auto-generated QR on Shop → Subscription.

## Onboard a shop (two ways)
- **Admin creates:** Admin → Shops & Tenants → Create Shop (sets owner email/password, trial days). Share login with owner.
- **Self-service:** Owner visits `/register`, creates shop + 7-day trial themselves.

## Subscription workflow
Owner pays UPI → submits UTR (+ optional screenshot) → appears in Admin → Payment Approvals → you verify UTR in your UPI app → Approve (+1 month, duplicate approvals blocked by DB) or Reject with reason.
5-day & 1-day expiry reminders are queued daily by cron; expired shops cannot bill/order but can renew. Data is never deleted.

## Staff
Owner → Staff → Create Login (staff/manager). Staff use the normal Shop Login.

## Integrations (real, credential-gated)
- **WhatsApp (Meta):** Vercel env `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`. Webhook: `/api/webhooks/whatsapp`. Without credentials, messages queue in logs — never faked.
- **Telephony/IVR (Exotel/Twilio):** webhook `/api/webhooks/telephony?secret=...`, env `TELEPHONY_WEBHOOK_SECRET`. Configure IVR + staff transfer numbers in provider dashboard. Call payloads stored for a future AI voice agent.
- **Thermal printer:** POS receipt → Print (80mm CSS).
- **Cron:** `CRON_SECRET` env protects `/api/cron/reminders` (Vercel Cron daily 03:30 UTC).

## Backups
Supabase Dashboard → Database → Backups (enable PITR on paid plan). Report CSV export in Shop → Reports.

## Environment variables (Vercel)
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publishable), `SUPABASE_SERVICE_ROLE_KEY` (sensitive, server-only), `SUPER_ADMIN_EMAIL`, `WHATSAPP_*`, `TELEPHONY_WEBHOOK_SECRET`, `CRON_SECRET`.
