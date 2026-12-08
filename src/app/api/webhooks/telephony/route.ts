import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase-server';

// Cloud telephony / IVR webhook (Exotel/Twilio compatible payloads).
// Configure this URL in your telephony provider: POST /api/webhooks/telephony?secret=TELEPHONY_WEBHOOK_SECRET
// Incoming calls are logged; IVR flow + staff transfer are handled by the provider using numbers in Admin > Integrations.
// Architecture is AI-voice-agent ready: payloads are stored verbatim for an agent to consume.
export async function POST(req: Request) {
  const url = new URL(req.url);
  const secret = process.env.TELEPHONY_WEBHOOK_SECRET;
  if (secret && url.searchParams.get('secret') !== secret) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const ct = req.headers.get('content-type') || '';
    const payload: any = ct.includes('application/json') ? await req.json() : Object.fromEntries(new URLSearchParams(await req.text()));
    const admin = createServiceClient();
    const from = payload.From || payload.from || payload.caller || 'unknown';
    await admin.from('notification_log').insert({ channel: 'ivr', direction: 'inbound', recipient: String(from), message: `Incoming call ${payload.CallSid || payload.call_id || ''}`, status: 'received', provider: 'telephony', provider_response: payload });
    return NextResponse.json({ ok: true, action: 'log_and_ring_staff', note: 'Configure staff transfer numbers in telephony provider dashboard.' });
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: 400 }); }
}
export async function GET() { return NextResponse.json({ ok: true, webhook: 'telephony', ready: true }); }
