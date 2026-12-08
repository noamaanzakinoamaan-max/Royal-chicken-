import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const mode = url.searchParams.get('hub.mode'); const token = url.searchParams.get('hub.verify_token'); const challenge = url.searchParams.get('hub.challenge');
  if (mode === 'subscribe' && token === (process.env.WHATSAPP_VERIFY_TOKEN || 'chickenos_verify_me')) return new NextResponse(challenge || '', { status: 200 });
  return NextResponse.json({ error: 'Verification failed' }, { status: 403 });
}
// Incoming WhatsApp messages -> logged as enquiries (order enquiry pipeline). Shop matched by display phone in settings if possible.
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const admin = createServiceClient();
    const entries = body?.entry || [];
    for (const entry of entries) for (const change of entry.changes || []) {
      const msgs = change.value?.messages || [];
      for (const m of msgs) {
        await admin.from('notification_log').insert({ channel: 'whatsapp', direction: 'inbound', recipient: m.from, message: m.text?.body || '[media]', status: 'received', provider: 'meta', provider_response: m });
      }
    }
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ ok: true }); }
}
