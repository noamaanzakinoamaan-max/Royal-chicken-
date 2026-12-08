'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { useShop } from '@/lib/shop-context';
import { PageHeader, Spinner, Badge } from '@/components/ui';
import { inr, kg } from '@/lib/format';
import type { Product } from '@/lib/types';

const CATS = ['Whole Chicken','Boneless','Wings','Legs','Liver','Custom'];
export default function ProductsPage() {
  const { shop, role } = useShop();
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState<any>({ name: '', category: 'Whole Chicken', price: '', cost: '', barcode: '', low_stock_kg: 2 });
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  async function load() { if (!shop) return; const s = createClient(); const { data } = await s.from('products').select('*').eq('shop_id', shop.id).order('name'); setProducts((data||[]) as Product[]); }
  useEffect(()=>{ load(); }, [shop?.id]); // eslint-disable-line
  async function save(e: React.FormEvent) {
    e.preventDefault(); if (!shop) return; const s = createClient();
    const payload = { shop_id: shop.id, name: form.name.trim(), category: form.category, price: Number(form.price), cost: Number(form.cost||0), barcode: form.barcode||null, low_stock_kg: Number(form.low_stock_kg||2) };
    const { error } = editing ? await s.from('products').update(payload).eq('id', editing).eq('shop_id', shop.id) : await s.from('products').insert(payload);
    if (error) { setMsg(error.message); return; }
    setForm({ name:'', category:'Whole Chicken', price:'', cost:'', barcode:'', low_stock_kg:2 }); setEditing(null); setMsg('Saved.'); load();
  }
  async function toggle(p: Product) { const s = createClient(); await s.from('products').update({ active: !p.active }).eq('id', p.id); load(); }
  if (!products && !shop) return <Spinner/>;
  return (
    <div>
      <PageHeader title="Products & Prices" desc="Selling price per KG. Cost is used for real profit — visible only to owner." />
      {msg && <p className="mb-3 text-sm text-zinc-600 dark:text-zinc-300">{msg}</p>}
      {role==='owner' && (
        <form onSubmit={save} className="card p-4 grid md:grid-cols-6 gap-3 mb-4">
          <div className="md:col-span-2"><label className="label">Product Name</label><input className="input" required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="e.g. Boneless"/></div>
          <div><label className="label">Category</label><select className="input" value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{CATS.map(c=><option key={c}>{c}</option>)}</select></div>
          <div><label className="label">Sell ₹/kg</label><input className="input" type="number" step="0.01" required value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/></div>
          <div><label className="label">Cost ₹/kg</label><input className="input" type="number" step="0.01" value={form.cost} onChange={e=>setForm({...form,cost:e.target.value})}/></div>
          <div><label className="label">Barcode</label><input className="input" value={form.barcode} onChange={e=>setForm({...form,barcode:e.target.value})} placeholder="Optional"/></div>
          <div className="md:col-span-6 flex gap-2"><button className="btn-primary">{editing?'Update Product':'Add Product'}</button>{editing && <button type="button" className="btn-secondary" onClick={()=>setEditing(null)}>Cancel</button>}</div>
        </form>
      )}
      <div className="card overflow-x-auto"><table className="w-full min-w-[640px]"><thead><tr className="border-b border-zinc-200 dark:border-zinc-800"><th className="th">Product</th><th className="th">Sell /kg</th>{role==='owner'&&<th className="th">Cost /kg</th>}<th className="th">Stock</th><th className="th">Status</th><th className="th">Actions</th></tr></thead>
      <tbody>{products.map(p=>(<tr key={p.id} className="border-b border-zinc-100 dark:border-zinc-800"><td className="td"><b>{p.name}</b><span className="block text-xs text-zinc-500">{p.category}</span></td><td className="td">{inr(p.price)}</td>{role==='owner'&&<td className="td">{inr(p.cost)}</td>}<td className="td">{kg(p.stock)}</td><td className="td"><Badge tone={p.active?'green':'zinc'}>{p.active?'Active':'Hidden'}</Badge></td><td className="td"><div className="flex gap-2">{role==='owner'&&<><button className="text-orange-600 text-xs font-bold" onClick={()=>{setEditing(p.id);setForm({name:p.name,category:p.category,price:p.price,cost:p.cost,barcode:p.barcode||'',low_stock_kg:p.low_stock_kg});}}>Edit</button><button className="text-zinc-500 text-xs font-bold" onClick={()=>toggle(p)}>{p.active?'Hide':'Show'}</button></>}</div></td></tr>))}</tbody></table></div>
    </div>
  );
}
