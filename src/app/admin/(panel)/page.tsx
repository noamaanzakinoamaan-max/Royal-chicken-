'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase-browser';
import { PageHeader, StatCard, Badge } from '@/components/ui';
import { inr, fmtDate } from '@/lib/format';

export default function AdminDashboard() {
  const [d,setD]=useState<any>(null); const [pending,setPending]=useState<any[]>([]); const [expiring,setExpiring]=useState<any[]>([]);
  useEffect(()=>{ (async()=>{ const s=createClient();
    const {data:shops}=await s.from('shops').select('*').order('created_at',{ascending:false});
    const {data:pays}=await s.from('subscription_payments').select('*, shops(name)').order('created_at',{ascending:false}).limit(100);
    const approved=(pays||[]).filter(p=>p.status==='approved'); const revenue=approved.reduce((a:number,p:any)=>a+Number(p.amount),0);
    const monthRev=approved.filter(p=>new Date(p.created_at).getMonth()===new Date().getMonth()).reduce((a:number,p:any)=>a+Number(p.amount),0);
    const active=(shops||[]).filter(x=>x.subscription_status==='active').length; const trial=(shops||[]).filter(x=>x.subscription_status==='trial').length; const expired=(shops||[]).filter(x=>x.subscription_status==='expired').length;
    const soon=(shops||[]).filter(x=>{ const end=x.subscription_end||x.trial_ends_at; if(!end) return false; const days=Math.round((new Date(end+'T00:00:00').getTime()-Date.now())/86400000); return days>=0&&days<=5; });
    setD({total:(shops||[]).length,active,trial,expired,revenue,monthRev,pendingCount:(pays||[]).filter(p=>p.status==='pending').length});
    setPending((pays||[]).filter(p=>p.status==='pending').slice(0,5)); setExpiring(soon);
  })(); },[]);
  if(!d) return <div className="py-16 text-center text-sm text-zinc-500">Loading platform data…</div>;
  return (<div><PageHeader title="Platform Dashboard" desc="ChickenOS by Noamaan Shaikh — all shops, revenue and approvals at a glance."/>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4"><StatCard label="Total Shops" value={String(d.total)} sub={`${d.active} paid · ${d.trial} trial · ${d.expired} expired`} accent/><StatCard label="Platform Revenue (All Time)" value={inr(d.revenue)} sub="Approved subscription payments"/><StatCard label="This Month" value={inr(d.monthRev)}/><StatCard label="Pending Approvals" value={String(d.pendingCount)} sub="Action needed"/></div>
    <div className="grid lg:grid-cols-2 gap-4 mt-4"><div className="card p-5"><div className="flex justify-between"><h3 className="font-bold">Pending Payments</h3><Link href="/admin/payments" className="text-sm text-orange-600 font-bold">Review all →</Link></div>
      {pending.length===0?<p className="text-sm text-zinc-500 mt-2">No pending payments. 🎉</p>:pending.map(p=>(<div key={p.id} className="flex justify-between text-sm py-2 border-b border-zinc-100 dark:border-zinc-800"><span>{p.shops?.name} · UTR {p.utr}</span><b>{inr(p.amount)}</b></div>))}</div>
    <div className="card p-5"><h3 className="font-bold">Expiring in 5 Days</h3>{expiring.length===0?<p className="text-sm text-zinc-500 mt-2">None expiring soon.</p>:expiring.map(x=>(<div key={x.id} className="flex justify-between text-sm py-2 border-b border-zinc-100 dark:border-zinc-800"><span>{x.name}</span><Badge tone="amber">{fmtDate(x.subscription_end||x.trial_ends_at)}</Badge></div>))}</div></div>
  </div>);
}
