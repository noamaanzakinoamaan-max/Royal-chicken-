'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { useShop } from '@/lib/shop-context';
import { PageHeader } from '@/components/ui';

export default function SuppliersPage() {
  const { shop } = useShop();
  const [list,setList]=useState<any[]>([]); const [form,setForm]=useState({name:'',phone:''}); const [msg,setMsg]=useState('');
  async function load(){ if(!shop) return; const s=createClient(); const {data}=await s.from('suppliers').select('*').eq('shop_id',shop.id).order('name'); setList(data||[]); }
  useEffect(()=>{load();},[shop?.id]); // eslint-disable-line
  async function save(e:React.FormEvent){ e.preventDefault(); const s=createClient(); const {error}=await s.from('suppliers').insert({shop_id:shop!.id,name:form.name.trim(),phone:form.phone||null}); setMsg(error?error.message:'Supplier added.'); if(!error){setForm({name:'',phone:''});load();} }
  async function del(id:string){ const s=createClient(); const {error}=await s.from('suppliers').delete().eq('id',id); setMsg(error?'Cannot delete: supplier has purchases.': 'Deleted.'); load(); }
  return (<div><PageHeader title="Suppliers" desc="Your chicken suppliers / mandi contacts."/>
    {msg&&<p className="mb-3 text-sm bg-zinc-100 dark:bg-zinc-800 rounded-xl px-3 py-2">{msg}</p>}
    <form onSubmit={save} className="card p-4 flex flex-wrap gap-3 mb-4 items-end"><div className="flex-1 min-w-[200px]"><label className="label">Supplier Name</label><input className="input" required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="e.g. Fresh Poultry Supplier"/></div><div><label className="label">Phone</label><input className="input" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="98XXXXXXXX"/></div><button className="btn-primary">Add Supplier</button></form>
    <div className="grid md:grid-cols-3 gap-3">{list.map(s=>(<div key={s.id} className="card p-4 flex justify-between"><div><b>{s.name}</b><p className="text-sm text-zinc-500">{s.phone||'No phone'}</p></div><button className="text-red-500 text-xs font-bold" onClick={()=>del(s.id)}>Delete</button></div>))}</div>
    {list.length===0&&<p className="text-sm text-zinc-500 card p-6 text-center">No suppliers yet — add your first supplier above.</p>}
  </div>);
}
