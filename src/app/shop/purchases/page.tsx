'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { useShop } from '@/lib/shop-context';
import { PageHeader } from '@/components/ui';
import { inr, kg } from '@/lib/format';

export default function PurchasesPage() {
  const { shop } = useShop();
  const [suppliers, setSuppliers] = useState<any[]>([]); const [products, setProducts] = useState<any[]>([]); const [purchases, setPurchases] = useState<any[]>([]);
  const [form, setForm] = useState<any>({ supplier_id:'', product_id:'', quantity_kg:'', unit_cost:'' }); const [msg,setMsg]=useState('');
  async function load(){ if(!shop) return; const s=createClient();
    const {data:sup}=await s.from('suppliers').select('*').eq('shop_id',shop.id).order('name'); setSuppliers(sup||[]);
    const {data:pr}=await s.from('products').select('*').eq('shop_id',shop.id).eq('active',true).order('name'); setProducts(pr||[]);
    const {data:pu}=await s.from('purchases').select('*, suppliers(name), products(name)').eq('shop_id',shop.id).order('created_at',{ascending:false}).limit(50); setPurchases(pu||[]);
  }
  useEffect(()=>{load();},[shop?.id]); // eslint-disable-line
  async function save(e:React.FormEvent){ e.preventDefault(); const s=createClient();
    const {error}=await s.rpc('record_purchase',{p_shop:shop!.id,p_supplier:form.supplier_id,p_product:form.product_id,p_quantity:Number(form.quantity_kg),p_unit_cost:Number(form.unit_cost)});
    setMsg(error?error.message:'Purchase saved — stock updated.'); if(!error){ setForm({supplier_id:'',product_id:'',quantity_kg:'',unit_cost:''}); load(); }
  }
  return (<div><PageHeader title="Purchases" desc="Buying stock from suppliers. Stock and latest cost update automatically."/>
    {msg&&<p className="mb-3 text-sm bg-zinc-100 dark:bg-zinc-800 rounded-xl px-3 py-2">{msg}</p>}
    <form onSubmit={save} className="card p-4 grid md:grid-cols-5 gap-3 mb-4">
      <div><label className="label">Supplier</label><select className="input" required value={form.supplier_id} onChange={e=>setForm({...form,supplier_id:e.target.value})}><option value="">Select…</option>{suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
      <div><label className="label">Product</label><select className="input" required value={form.product_id} onChange={e=>setForm({...form,product_id:e.target.value})}><option value="">Select…</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      <div><label className="label">Quantity (KG)</label><input className="input" type="number" step="0.001" required value={form.quantity_kg} onChange={e=>setForm({...form,quantity_kg:e.target.value})}/></div>
      <div><label className="label">Cost ₹/kg</label><input className="input" type="number" step="0.01" required value={form.unit_cost} onChange={e=>setForm({...form,unit_cost:e.target.value})}/></div>
      <div className="flex items-end"><button className="btn-primary w-full">Add Stock</button></div>
      {form.quantity_kg&&form.unit_cost&&<p className="md:col-span-5 text-sm text-zinc-500">Total purchase value: <b>{inr(Number(form.quantity_kg)*Number(form.unit_cost))}</b></p>}
    </form>
    <div className="card overflow-x-auto"><table className="w-full min-w-[640px]"><thead><tr className="border-b border-zinc-200 dark:border-zinc-800"><th className="th">Date</th><th className="th">Supplier</th><th className="th">Product</th><th className="th">Qty</th><th className="th">Cost/kg</th><th className="th">Total</th></tr></thead>
    <tbody>{purchases.map(p=>(<tr key={p.id} className="border-b border-zinc-100 dark:border-zinc-800"><td className="td">{new Date(p.created_at).toLocaleDateString('en-IN')}</td><td className="td">{p.suppliers?.name}</td><td className="td">{p.products?.name}</td><td className="td">{kg(p.quantity_kg)}</td><td className="td">{inr(p.unit_cost)}</td><td className="td"><b>{inr(p.total)}</b></td></tr>))}</tbody></table></div>
  </div>);
}
