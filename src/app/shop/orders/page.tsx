'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { useShop } from '@/lib/shop-context';
import { PageHeader, Badge } from '@/components/ui';
import { inr } from '@/lib/format';

const STATUSES=['pending','confirmed','preparing','ready','out_for_delivery','delivered','cancelled'];
export default function OrdersPage() {
  const { shop, subValid, userId } = useShop();
  const [orders,setOrders]=useState<any[]>([]); const [products,setProducts]=useState<any[]>([]);
  const [form,setForm]=useState<any>({customer_name:'',phone:'',order_type:'takeaway',delivery_address:'',notes:'',product_id:'',quantity_kg:'1',delivery_charge:'0'}); const [msg,setMsg]=useState('');
  async function load(){ if(!shop) return; const s=createClient();
    const {data}=await s.from('orders').select('*').eq('shop_id',shop.id).order('created_at',{ascending:false}).limit(60); setOrders(data||[]);
    const {data:p}=await s.from('products').select('*').eq('shop_id',shop.id).eq('active',true); setProducts(p||[]);
  }
  useEffect(()=>{load();},[shop?.id]); // eslint-disable-line
  async function create(e:React.FormEvent){ e.preventDefault(); if(!subValid){setMsg('Subscription expired — renew to create orders.');return;}
    const prod=products.find(p=>p.id===form.product_id); const qty=Number(form.quantity_kg||0);
    const total=(prod?Number(prod.price)*qty:0)+Number(form.delivery_charge||0);
    const s=createClient(); const {error}=await s.from('orders').insert({shop_id:shop!.id,customer_name:form.customer_name||'Walk-in Customer',phone:form.phone||null,order_type:form.order_type,delivery_address:form.delivery_address||null,notes:form.notes||null,delivery_charge:Number(form.delivery_charge||0),items:prod?[{product_id:prod.id,name:prod.name,quantity_kg:qty,unit_price:Number(prod.price)}]:[],total,created_by:userId});
    setMsg(error?error.message:'Order created.'); if(!error) load();
  }
  async function setStatus(o:any,status:string){ const s=createClient(); await s.from('orders').update({status,updated_at:new Date().toISOString()}).eq('id',o.id); load(); }
  async function setPay(o:any,payment_status:string){ const s=createClient(); await s.from('orders').update({payment_status}).eq('id',o.id); load(); }
  return (<div><PageHeader title="Orders & Delivery" desc="Takeaway, phone, WhatsApp and delivery orders with live status."/>
    {msg&&<p className="mb-3 text-sm bg-zinc-100 dark:bg-zinc-800 rounded-xl px-3 py-2">{msg}</p>}
    <form onSubmit={create} className="card p-4 grid md:grid-cols-4 gap-3 mb-4">
      <div><label className="label">Customer Name</label><input className="input" value={form.customer_name} onChange={e=>setForm({...form,customer_name:e.target.value})} placeholder="Name"/></div>
      <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></div>
      <div><label className="label">Type</label><select className="input" value={form.order_type} onChange={e=>setForm({...form,order_type:e.target.value})}><option value="takeaway">Takeaway</option><option value="delivery">Delivery</option><option value="phone">Phone</option><option value="whatsapp">WhatsApp</option></select></div>
      <div><label className="label">Delivery ₹</label><input className="input" type="number" value={form.delivery_charge} onChange={e=>setForm({...form,delivery_charge:e.target.value})}/></div>
      <div><label className="label">Product</label><select className="input" value={form.product_id} onChange={e=>setForm({...form,product_id:e.target.value})}><option value="">Select…</option>{products.map(p=><option key={p.id} value={p.id}>{p.name} — {inr(p.price)}/kg</option>)}</select></div>
      <div><label className="label">Qty (KG)</label><input className="input" type="number" step="0.001" value={form.quantity_kg} onChange={e=>setForm({...form,quantity_kg:e.target.value})}/></div>
      <div className="md:col-span-2"><label className="label">Delivery Address / Notes</label><input className="input" value={form.delivery_address} onChange={e=>setForm({...form,delivery_address:e.target.value})} placeholder="Address"/></div>
      <div className="md:col-span-4"><button className="btn-primary">Create Order</button></div>
    </form>
    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">{orders.map(o=>(<div key={o.id} className="card p-4"><div className="flex justify-between"><b>{o.customer_name}</b><Badge tone={o.status==='delivered'?'green':o.status==='cancelled'?'red':'amber'}>{o.status.replaceAll('_',' ')}</Badge></div>
      <p className="text-xs text-zinc-500 mt-1">{o.order_type} · {o.phone||''} · {new Date(o.created_at).toLocaleString('en-IN',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</p>
      <p className="text-sm mt-2">{(o.items||[]).map((i:any)=>`${i.name} × ${i.quantity_kg}kg`).join(', ')||'—'}</p>
      {o.delivery_address&&<p className="text-xs text-zinc-500">📍 {o.delivery_address}</p>}
      <p className="font-bold mt-2">{inr(o.total)} <span className="text-xs font-normal text-zinc-500">({o.payment_status})</span></p>
      <div className="flex flex-wrap gap-1.5 mt-3"><select className="input !w-auto !py-1.5 !text-xs" value={o.status} onChange={e=>setStatus(o,e.target.value)}>{STATUSES.map(s=><option key={s} value={s}>{s.replaceAll('_',' ')}</option>)}</select>
      <button className="btn-secondary !py-1.5 !px-2 !text-xs" onClick={()=>setPay(o,o.payment_status==='paid'?'unpaid':'paid')}>{o.payment_status==='paid'?'Mark Unpaid':'Mark Paid'}</button></div></div>))}</div>
    {orders.length===0&&<p className="text-sm text-zinc-500 card p-6 text-center mt-3">No orders yet.</p>}
  </div>);
}
