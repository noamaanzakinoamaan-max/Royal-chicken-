'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { PageHeader, Badge } from '@/components/ui';
import { inr } from '@/lib/format';

export default function AdminPayments() {
  const [pays,setPays]=useState<any[]>([]); const [filter,setFilter]=useState('pending'); const [msg,setMsg]=useState('');
  async function load(){ const s=createClient(); const {data}=await s.from('subscription_payments').select('*, shops(name, owner_name, owner_phone)').order('created_at',{ascending:false}).limit(100); setPays(data||[]); }
  useEffect(()=>{load();},[]);
  async function review(p:any,approve:boolean){ const s=createClient(); let reason:string|null=null;
    if(!approve){ reason=prompt('Rejection reason (owner will see this):'); if(!reason) return; }
    else if(!confirm(`Approve ${inr(p.amount)} from ${p.shops?.name}? This adds ${p.months||1} month. Cannot be undone / double-approved.`)) return;
    const {error}=await s.rpc('review_payment',{p_payment:p.id,p_approve:approve,p_reason:reason}); setMsg(error?error.message:(approve?'Approved — subscription extended.':'Rejected.')); load(); }
  async function viewProof(p:any){ if(!p.screenshot_url){ setMsg('No screenshot uploaded.'); return; } const s=createClient(); const {data,error}=await s.storage.from('payment-proofs').createSignedUrl(p.screenshot_url,300); if(error){ setMsg(error.message); return; } window.open(data.signedUrl,'_blank'); }
  const filtered=filter==='all'?pays:pays.filter(p=>p.status===filter);
  return (<div><PageHeader title="Payment Approvals" desc="Verify UTR in your bank/UPI app, then approve. Approval adds exactly 1 month — duplicates are blocked by the database."/>
    {msg&&<p className="mb-3 text-sm bg-zinc-100 dark:bg-zinc-800 rounded-xl px-3 py-2">{msg}</p>}
    <div className="flex gap-2 mb-3">{['pending','approved','rejected','all'].map(f=>(<button key={f} onClick={()=>setFilter(f)} className={`rounded-xl px-3 py-2 text-xs font-bold capitalize ${filter===f?'bg-orange-600 text-white':'bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700'}`}>{f}</button>))}</div>
    <div className="card overflow-x-auto"><table className="w-full min-w-[860px]"><thead><tr className="border-b border-zinc-200 dark:border-zinc-800"><th className="th">Submitted</th><th className="th">Shop</th><th className="th">UTR</th><th className="th">Amount</th><th className="th">Proof</th><th className="th">Status</th><th className="th">Action</th></tr></thead>
    <tbody>{filtered.map(p=>(<tr key={p.id} className="border-b border-zinc-100 dark:border-zinc-800"><td className="td">{new Date(p.created_at).toLocaleString('en-IN')}</td><td className="td"><b>{p.shops?.name}</b><span className="block text-xs text-zinc-500">{p.shops?.owner_phone||''}</span></td><td className="td font-mono text-xs">{p.utr}</td><td className="td"><b>{inr(p.amount)}</b></td><td className="td">{p.screenshot_url?<button className="text-orange-600 text-xs font-bold" onClick={()=>viewProof(p)}>View</button>:'—'}</td><td className="td"><Badge tone={p.status==='approved'?'green':p.status==='rejected'?'red':'amber'}>{p.status}</Badge>{p.rejection_reason&&<span className="block text-xs text-zinc-500">{p.rejection_reason}</span>}</td>
    <td className="td">{p.status==='pending'&&<div className="flex gap-1.5"><button className="btn-primary !py-1.5 !px-3 !text-xs" onClick={()=>review(p,true)}>Approve +1 mo</button><button className="btn-danger !py-1.5 !px-3 !text-xs" onClick={()=>review(p,false)}>Reject</button></div>}</td></tr>))}</tbody></table></div>
  </div>);
}
