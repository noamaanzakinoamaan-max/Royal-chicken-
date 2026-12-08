import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';

// Daily (Vercel Cron): flag shops expiring in 5 days / 1 day and expired. Logs reminders; WhatsApp sent when configured.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const admin = createServiceClient();
  const today = new Date(); const ist = new Date(today.getTime() + 5.5 * 3600000);
  const d = (offset: number) => new Date(ist.getTime() + offset * 86400000).toISOString().slice(0, 10);
  const { data: shops } = await admin.from('shops').select('id,name,owner_phone,subscription_end,trial_ends_at,subscription_status').eq('status', 'active');
  let reminded = 0; let expired = 0;
  for (const s of shops || []) {
    const end = s.subscription_end || s.trial_ends_at; if (!end) continue;
    if (end === d(5) || end === d(1)) {
      await admin.from('notification_log').insert({ shop_id: s.id, channel: 'whatsapp', recipient: s.owner_phone, message: `ChickenOS reminder: ${s.name} subscription expires on ${end}. Renew at ₹199/month to avoid billing pause.`, status: process.env.WHATSAPP_TOKEN ? 'queued' : 'queued_no_credentials', provider: 'meta' });
      reminded++;
    }
    if (end < d(0) && s.subscription_status !== 'expired') { await admin.from('shops').update({ subscription_status: 'expired' }).eq('id', s.id); expired++; }
  }
  return NextResponse.json({ ok: true, reminded, expired_marked: expired });
}
