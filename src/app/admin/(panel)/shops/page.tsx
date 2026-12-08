'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { PageHeader, Badge } from '@/components/ui';
import { inr, fmtDate } from '@/lib/format';

export default function AdminShops() {
  const [shops,setShops]=useState<any[]>([]); const [search,setSearch]=useState(''); const [msg,setMsg]=useState('');
  const [form,setForm]=useState<any>({shop_name:'',owner_name:'',owner_email:'',password:'',phone:'',city:'',trial_days:'7'});
  async function load(){ const s=createClient(); const {data}=await s.from('shops').select('*').order('created_at',{ascending:false}); setShops(data||[]); }
  useEffect(()=>{load();},[]);
  async function create(e:React.FormEvent){ e.preventDefault(); const res=await fetch('/api/admin/create-shop',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(form)}); const j=await res.json(); setMsg(res.ok?`Shop created. Owner login: ${j.owner_email} with the password you set.`:(j.error||'Failed')); if(res.ok){ setForm({shop_name:'',owner_name:'',owner_email:'',password:'',phone:'',city:'',trial_days:'7'}); load(); } }
  async function act(shop:any,action:string){ const s=createClient();
    if(action==='suspend'||action==='activate'){ const {error}=await s.rpc('admin_set_shop_status',{p_shop:shop.id,p_status:action==='suspend'?'suspended':'active'}); setMsg(error?error.message:`${shop.name} ${action}d.`); }
    if(action==='extend'){ const days=prompt('Extend by how many days?','30'); if(!days) return; const {error}=await s.rpc('admin_extend_subscription',{p_shop:shop.id,p_days:Number(days)}); setMsg(error?error.message:`Extended ${shop.name} by ${days} days.`); }
    if(action==='delete'){ if(!confirm(`Delete shop "${shop.name}"? This suspends access (data is retained in DB for audit).`)) return; const {error}=await s.rpc('admin_set_shop_status',{p_shop:shop.id,p_status:'deleted'}); setMsg(error?error.message:'Shop deleted (soft).'); }
    load(); }
  const filtered=shops.filter(x=>x.name.toLowerCase().includes(search.toLowerCase())||(x.owner_email||'').includes(search));
  return (<div><PageHeader title="Shops & Tenants" desc="Create shops, manage trials, suspend/activate and extend subscriptions."/>
    {msg&&<p className="mb-3 text-sm bg-zinc-100 dark:bg-zinc-800 rounded-xl px-3 py-2">{msg}</p>}
    <form onSubmit={create} className="card p-4 grid md:grid-cols-4 gap-3 mb-4">
      <div><label className="label">Shop Name *</label><input className="input" required value={form.shop_name} onChange={e=>setForm({...form,shop_name:e.target.value})}/></div>
      <div><label className="label">Owner Name</label><input className="input" value={form.owner_name} onChange={e=>setForm({...form,owner_name:e.target.value})}/></div>
      <div><label className="label">Owner Login Email *</label><input className="input" type="email" required value={form.owner_email} onChange={e=>setForm({...form,owner_email:e.target.value})}/></div>
      <div><label className="label">Owner Password *</label><input className="input" required minLength={6} value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="Set for owner"/></div>
      <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></div>
      <div><label className="label">City</label><input className="input" value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/></div>
      <div><label className="label">Free Trial Days</label><input className="input" type="number" value={form.trial_days} onChange={e=>setForm({...form,trial_days:e.target.value})}/></div>
      <div className="flex items-end"><button className="btn-primary w-full">Create Shop</button></div>
    </form>
    <input className="input mb-3" placeholder="Search shops…" value={search} onChange={e=>setSearch(e.target.value)}/>
    <div className="card overflow-x-auto"><table className="w-full min-w-[900px]"><thead><tr className="border-b border-zinc-200 dark:border-zinc-800"><th className="th">Shop</th><th className="th">Owner</th><th className="th">Plan</th><th className="th">Subscription</th><th className="th">Valid Till</th><th className="th">Status</th><th className="th">Actions</th></tr></thead>
    <tbody>{filtered.map(x=>(<tr key={x.id} className="border-b border-zinc-100 dark:border-zinc-800"><td className="td"><b>{x.name}</b><span className="block text-xs text-zinc-500">{x.city||''} · Joined {fmtDate(x.created_at)}</span></td><td className="td">{x.owner_name||'—'}<span className="block text-xs text-zinc-500">{x.owner_email||''} {x.owner_phone||''}</span></td><td className="td">{inr(x.monthly_price)}/mo</td><td className="td"><Badge tone={x.subscription_status==='active'?'green':x.subscription_status==='trial'?'blue':x.subscription_status==='suspended'?'zinc':'red'}>{x.subscription_status}</Badge></td><td className="td">{fmtDate(x.subscription_end||x.trial_ends_at)}</td><td className="td"><Badge tone={x.status==='active'?'green':'red'}>{x.status}</Badge></td>
    <td className="td"><div className="flex flex-wrap gap-1.5"><button className="btn-secondary !py-1 !px-2 !text-xs" onClick={()=>act(x,'extend')}>Extend</button>{x.status==='active'?<button className="btn-secondary !py-1 !px-2 !text-xs" onClick={()=>act(x,'suspend')}>Suspend</button>:<button className="btn-secondary !py-1 !px-2 !text-xs" onClick={()=>act(x,'activate')}>Activate</button>}<button className="btn-danger !py-1 !px-2 !text-xs" onClick={()=>act(x,'delete')}>Delete</button></div></td></tr>))}</tbody></table></div>
  </div>);
}
