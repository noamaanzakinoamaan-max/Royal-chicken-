'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { PageHeader } from '@/components/ui';

export default function AdminAudit() {
  const [logs,setLogs]=useState<any[]>([]); const [notifs,setNotifs]=useState<any[]>([]);
  useEffect(()=>{ (async()=>{ const s=createClient();
    const {data}=await s.from('audit_log').select('*').order('created_at',{ascending:false}).limit(80); setLogs(data||[]);
    const {data:n}=await s.from('notification_log').select('*').order('created_at',{ascending:false}).limit(30); setNotifs(n||[]);
  })(); },[]);
  return (<div><PageHeader title="Audit, Activity & Integration Logs" desc="Every bill, purchase, payment review and admin action is recorded. Integration sends/failures appear here too."/>
    <div className="card overflow-x-auto mb-4"><table className="w-full min-w-[760px]"><thead><tr className="border-b border-zinc-200 dark:border-zinc-800"><th className="th">When</th><th className="th">Shop</th><th className="th">Action</th><th className="th">Detail</th></tr></thead>
    <tbody>{logs.map(l=>(<tr key={l.id} className="border-b border-zinc-100 dark:border-zinc-800"><td className="td">{new Date(l.created_at).toLocaleString('en-IN')}</td><td className="td">{l.shop_id ? String(l.shop_id).slice(0,8)+'…' : 'Platform'}</td><td className="td"><b>{l.action}</b></td><td className="td text-xs font-mono">{JSON.stringify(l.detail)}</td></tr>))}</tbody></table></div>
    <h3 className="font-bold mb-2">WhatsApp / Call Logs</h3>
    <div className="card overflow-x-auto"><table className="w-full min-w-[760px]"><thead><tr className="border-b border-zinc-200 dark:border-zinc-800"><th className="th">When</th><th className="th">Channel</th><th className="th">To/From</th><th className="th">Message</th><th className="th">Status</th></tr></thead>
    <tbody>{notifs.map(n=>(<tr key={n.id} className="border-b border-zinc-100 dark:border-zinc-800"><td className="td">{new Date(n.created_at).toLocaleString('en-IN')}</td><td className="td">{n.channel}</td><td className="td">{n.recipient}</td><td className="td text-xs">{n.message}</td><td className="td">{n.status}</td></tr>))}</tbody></table></div>
  </div>);
}
