'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { useShop } from '@/lib/shop-context';
import { PageHeader, Badge } from '@/components/ui';
import { inr } from '@/lib/format';

export default function CustomersPage() {
  const { shop } = useShop();
  const [list,setList]=useState<any[]>([]); const [search,setSearch]=useState('');
  const [form,setForm]=useState({name:'',phone:'',address:''}); const [msg,setMsg]=useState('');
  const [collect,setCollect]=useState<Record<string,string>>({});
  async function load(){ if(!shop) return; const s=createClient(); const {data}=await s.from('customers').select('*').eq('shop_id',shop.id).order('name'); setList(data||[]); }
  useEffect(()=>{load();},[shop?.id]); // eslint-disable-line
  async function save(e:React.FormEvent){ e.preventDefault(); const s=createClient(); const {error}=await s.from('customers').insert({shop_id:shop!.id,name:form.name.trim(),phone:form.phone.trim(),address:form.address||null}); setMsg(error?error.message:'Customer added.'); if(!error){setForm({name:'',phone:'',address:''});load();} }
  async function collectPay(c:any){ const amt=Number(collect[c.id]||0); if(!amt) return; const s=createClient(); const {error}=await s.rpc('collect_customer_payment',{p_customer:c.id,p_amount:amt,p_method:'cash',p_note:' collected at shop'}); setMsg(error?error.message:`Collected ${inr(amt)} from ${c.name}`); if(!error) load(); }
  async function whatsapp(c:any){ const res=await fetch('/api/whatsapp/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({to:c.phone,message:`Namaste ${c.name}, ${shop?.name} se: aapka udhaar ${inr(c.credit)} baki hai. Kripya bhugtan karein. Dhanyavaad!`})}); const j=await res.json(); setMsg(j.status==='sent'?'WhatsApp sent.':(j.note||j.error||'Queued')); }
  const filtered=list.filter(c=>c.name.toLowerCase().includes(search.toLowerCase())||c.phone.includes(search));
  const totalUdhaar=list.reduce((a,c)=>a+Number(c.credit||0),0);
  return (<div><PageHeader title="Customers & Udhaar (Khata)" desc={`${list.length} customers · Total udhaar outstanding: ${inr(totalUdhaar)}`}/>
    {msg&&<p className="mb-3 text-sm bg-zinc-100 dark:bg-zinc-800 rounded-xl px-3 py-2">{msg}</p>}
    <form onSubmit={save} className="card p-4 grid md:grid-cols-4 gap-3 mb-4"><div><label className="label">Name</label><input className="input" required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></div><div><label className="label">Mobile</label><input className="input" required value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="98XXXXXXXX"/></div><div><label className="label">Address</label><input className="input" value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></div><div className="flex items-end"><button className="btn-primary w-full">Add Customer</button></div></form>
    <input className="input mb-3" placeholder="Search customer by name or phone…" value={search} onChange={e=>setSearch(e.target.value)}/>
    <div className="card overflow-x-auto"><table className="w-full min-w-[760px]"><thead><tr className="border-b border-zinc-200 dark:border-zinc-800"><th className="th">Customer</th><th className="th">Visits</th><th className="th">Total Bought</th><th className="th">Loyalty Pts</th><th className="th">Udhaar Due</th><th className="th">Collect Payment</th></tr></thead>
    <tbody>{filtered.map(c=>(<tr key={c.id} className="border-b border-zinc-100 dark:border-zinc-800"><td className="td"><b>{c.name}</b><span className="block text-xs text-zinc-500">{c.phone}</span></td><td className="td">{c.visit_count}</td><td className="td">{inr(c.total_purchases)}</td><td className="td">{c.loyalty_points}</td><td className="td">{Number(c.credit)>0?<Badge tone="red">{inr(c.credit)} due</Badge>:<span className="text-green-600 text-sm font-semibold">Clear</span>}</td>
    <td className="td"><div className="flex gap-1.5"><input className="input !w-24 !py-1.5" type="number" placeholder="₹ amount" value={collect[c.id]||''} onChange={e=>setCollect({...collect,[c.id]:e.target.value})}/><button className="btn-secondary !py-1.5 !px-3" onClick={()=>collectPay(c)}>Collect</button>{Number(c.credit)>0&&<button className="btn-secondary !py-1.5 !px-3" onClick={()=>whatsapp(c)}>WhatsApp</button>}</div></td></tr>))}</tbody></table></div>
  </div>);
}
