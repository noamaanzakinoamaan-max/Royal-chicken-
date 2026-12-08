import { NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase-server';

// Real Meta WhatsApp Cloud API send when WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID are configured.
// Otherwise the message is queued in notification_log (visible in Integrations) — never faked as "sent".
export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const b = await req.json();
    const { data: mem } = await supabase.from('memberships').select('shop_id').eq('user_id', user.id).limit(1);
    if (!mem || mem.length === 0) return NextResponse.json({ error: 'No shop linked' }, { status: 403 });
    const shopId = mem[0].shop_id;
    const to = String(b.to || '').replace(/\D/g, '');
    const message = String(b.message || '');
    if (to.length < 10 || !message) return NextResponse.json({ error: 'Valid phone and message required' }, { status: 400 });
    const token = process.env.WHATSAPP_TOKEN; const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const admin = createServiceClient();
    if (!token || !phoneId) {
      await admin.from('notification_log').insert({ shop_id: shopId, channel: 'whatsapp', recipient: to, message, status: 'queued_no_credentials', provider: 'meta', created_by: user.id });
      return NextResponse.json({ status: 'queued', note: 'WhatsApp credentials not configured by Super Admin yet. Message saved in log.' });
    }
    const intl = to.length === 10 ? '91' + to : to;
    const resp = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', to: intl, type: 'text', text: { body: message } }),
    });
    const json = await resp.json().catch(() => ({}));
    await admin.from('notification_log').insert({ shop_id: shopId, channel: 'whatsapp', recipient: to, message, status: resp.ok ? 'sent' : 'failed', provider: 'meta', provider_response: json, created_by: user.id });
    if (!resp.ok) return NextResponse.json({ error: 'WhatsApp API rejected the message', detail: json }, { status: 502 });
    return NextResponse.json({ status: 'sent' });
  } catch (e: any) { return NextResponse.json({ error: e.message || 'Failed' }, { status: 500 }); }
}
