'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { useShop } from '@/lib/shop-context';
import { PageHeader } from '@/components/ui';
import { inr } from '@/lib/format';

export default function ExpensesPage() {
  const { shop } = useShop();
  const [list,setList]=useState<any[]>([]); const [form,setForm]=useState<any>({description:'',amount:'',category:'General'}); const [msg,setMsg]=useState('');
  async function load(){ if(!shop) return; const s=createClient(); const {data}=await s.from('expenses').select('*').eq('shop_id',shop.id).order('created_at',{ascending:false}).limit(60); setList(data||[]); }
  useEffect(()=>{load();},[shop?.id]); // eslint-disable-line
  async function save(e:React.FormEvent){ e.preventDefault(); const s=createClient();
    // record_expense RPC keeps audit; category stored via follow-up update is not in RPC, so insert category with second call pattern: use RPC then patch
    const {data,error}=await s.rpc('record_expense',{p_shop:shop!.id,p_description:form.description,p_amount:Number(form.amount)});
    if(!error && data && form.category!=='General'){ await s.from('expenses').update({category:form.category}).eq('id',data); }
    setMsg(error?error.message:'Expense saved.'); if(!error){ setForm({description:'',amount:'',category:'General'}); load(); } }
  const total=list.reduce((a,e)=>a+Number(e.amount),0);
  return (<div><PageHeader title="Expenses" desc={`Total recorded: ${inr(total)} · Rent, staff, transport, ice, packing etc.`}/>
    {msg&&<p className="mb-3 text-sm bg-zinc-100 dark:bg-zinc-800 rounded-xl px-3 py-2">{msg}</p>}
    <form onSubmit={save} className="card p-4 grid md:grid-cols-4 gap-3 mb-4"><div className="md:col-span-2"><label className="label">Description</label><input className="input" required value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="e.g. Shop rent"/></div>
    <div><label className="label">Category</label><select className="input" value={form.category} onChange={e=>setForm({...form,category:e.target.value})}><option>General</option><option>Rent</option><option>Staff Salary</option><option>Transport</option><option>Ice & Packing</option><option>Utilities</option><option>Other</option></select></div>
    <div><label className="label">Amount ₹</label><input className="input" type="number" step="0.01" required value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/></div>
    <div className="md:col-span-4"><button className="btn-primary">Add Expense</button></div></form>
    <div className="card overflow-x-auto"><table className="w-full min-w-[560px]"><thead><tr className="border-b border-zinc-200 dark:border-zinc-800"><th className="th">Date</th><th className="th">Description</th><th className="th">Category</th><th className="th">Amount</th></tr></thead>
    <tbody>{list.map(e=>(<tr key={e.id} className="border-b border-zinc-100 dark:border-zinc-800"><td className="td">{new Date(e.created_at).toLocaleDateString('en-IN')}</td><td className="td">{e.description}</td><td className="td">{e.category||'General'}</td><td className="td"><b>{inr(e.amount)}</b></td></tr>))}</tbody></table></div>
  </div>);
}
