'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { PageHeader, Badge } from '@/components/ui';

export default function IntegrationsPage() {
  const [origin,setOrigin]=useState(''); const [logs,setLogs]=useState<any[]>([]);
  useEffect(()=>{ setOrigin(window.location.origin); (async()=>{ const s=createClient(); const {data}=await s.from('notification_log').select('*').order('created_at',{ascending:false}).limit(20); setLogs(data||[]); })(); },[]);
  return (<div><PageHeader title="Integrations" desc="Real integrations only. Configure credentials in Vercel env vars — nothing is faked."/>
    <div className="grid lg:grid-cols-2 gap-4">
      <div className="card p-5"><h3 className="font-bold">WhatsApp Business (Meta Cloud API)</h3><Badge tone="amber">Needs credentials</Badge>
      <ul className="text-sm text-zinc-500 mt-3 list-disc pl-5 space-y-1"><li>Set <code>WHATSAPP_TOKEN</code> and <code>WHATSAPP_PHONE_NUMBER_ID</code> in Vercel → Project → Settings → Environment Variables.</li><li>Webhook URL: <code className="break-all">{origin}/api/webhooks/whatsapp</code></li><li>Verify token: <code>WHATSAPP_VERIFY_TOKEN</code> (default chickenos_verify_me — change it).</li><li>Without credentials, messages are queued in the log (status queued_no_credentials) — never shown as sent.</li></ul></div>
      <div className="card p-5"><h3 className="font-bold">Cloud Telephony & IVR (Exotel / Twilio)</h3><Badge tone="amber">Needs credentials</Badge>
      <ul className="text-sm text-zinc-500 mt-3 list-disc pl-5 space-y-1"><li>Webhook URL: <code className="break-all">{origin}/api/webhooks/telephony?secret=YOUR_SECRET</code></li><li>Set <code>TELEPHONY_WEBHOOK_SECRET</code> in Vercel env vars.</li><li>In your provider dashboard, set IVR: Press 1 → new order, Press 2 → transfer to staff numbers.</li><li>All calls are logged below. Payloads stored verbatim — ready for an AI voice agent to consume.</li></ul></div>
      <div className="card p-5"><h3 className="font-bold">Thermal Printer</h3><Badge tone="green">Ready</Badge><p className="text-sm text-zinc-500 mt-2">POS receipt screen supports 80mm printing via browser print. Pair Bluetooth printer to the device, set as default, print after billing.</p></div>
      <div className="card p-5"><h3 className="font-bold">Reminders Cron</h3><Badge tone="green">Ready</Badge><p className="text-sm text-zinc-500 mt-2">Daily Vercel Cron hits <code>/api/cron/reminders</code> — marks expired shops and queues 5-day / 1-day expiry WhatsApp reminders. Set <code>CRON_SECRET</code> in Vercel.</p></div>
    </div>
    <h3 className="font-bold mt-6 mb-2">Recent Integration Activity</h3>
    <div className="card overflow-x-auto"><table className="w-full min-w-[700px]"><thead><tr className="border-b border-zinc-200 dark:border-zinc-800"><th className="th">When</th><th className="th">Channel</th><th className="th">Recipient</th><th className="th">Status</th></tr></thead><tbody>{logs.map(n=>(<tr key={n.id} className="border-b border-zinc-100 dark:border-zinc-800"><td className="td">{new Date(n.created_at).toLocaleString('en-IN')}</td><td className="td">{n.channel}</td><td className="td">{n.recipient}</td><td className="td">{n.status}</td></tr>))}</tbody></table></div>
  </div>);
}
