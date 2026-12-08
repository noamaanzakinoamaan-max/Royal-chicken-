'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { useShop } from '@/lib/shop-context';
import { PageHeader, Badge } from '@/components/ui';
import { inr } from '@/lib/format';

export default function SalesPage() {
  const { shop, role } = useShop();
  const [sales,setSales]=useState<any[]>([]); const [search,setSearch]=useState(''); const [msg,setMsg]=useState('');
  async function load(){ if(!shop) return; const s=createClient(); const {data}=await s.from('sales').select('*, sale_items(quantity_kg,unit_price, products(name))').eq('shop_id',shop.id).order('created_at',{ascending:false}).limit(100); setSales(data||[]); }
  useEffect(()=>{load();},[shop?.id]); // eslint-disable-line
  async function refund(sale:any){ const reason=prompt('Refund reason (required):'); if(!reason) return; const s=createClient(); const {error}=await s.rpc('refund_sale',{p_sale:sale.id,p_reason:reason}); setMsg(error?error.message:`Refunded ${sale.invoice_no||'bill'} — stock restored.`); if(!error) load(); }
  const filtered=sales.filter(s=>(s.invoice_no||'').toLowerCase().includes(search.toLowerCase())||(s.customer_name||'').toLowerCase().includes(search.toLowerCase()));
  const total=filtered.filter(s=>s.status!=='refunded').reduce((a,s)=>a+Number(s.total),0);
  return (<div><PageHeader title="Invoice History" desc={`Showing ${filtered.length} bills · Total ${inr(total)} (excluding refunds)`}/>
    {msg&&<p className="mb-3 text-sm bg-zinc-100 dark:bg-zinc-800 rounded-xl px-3 py-2">{msg}</p>}
    <input className="input mb-3" placeholder="Search by invoice no or customer…" value={search} onChange={e=>setSearch(e.target.value)}/>
    <div className="card overflow-x-auto"><table className="w-full min-w-[760px]"><thead><tr className="border-b border-zinc-200 dark:border-zinc-800"><th className="th">Invoice</th><th className="th">Date</th><th className="th">Customer</th><th className="th">Items</th><th className="th">Payment</th><th className="th">Total</th><th className="th">Status</th>{role==='owner'&&<th className="th">Action</th>}</tr></thead>
    <tbody>{filtered.map(s=>(<tr key={s.id} className="border-b border-zinc-100 dark:border-zinc-800"><td className="td"><b>{s.invoice_no||'—'}</b></td><td className="td">{new Date(s.created_at).toLocaleString('en-IN',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</td><td className="td">{s.customer_name}</td><td className="td text-xs">{(s.sale_items||[]).map((i:any)=>`${i.products?.name} ${i.quantity_kg}kg`).join(', ')}</td><td className="td uppercase text-xs">{s.payment_method}</td><td className="td"><b>{inr(s.total)}</b>{Number(s.credit_amount)>0&&<span className="block text-xs text-red-600">Udhaar {inr(s.credit_amount)}</span>}</td><td className="td"><Badge tone={s.status==='refunded'?'red':s.status==='partial'?'amber':'green'}>{s.status}</Badge></td>{role==='owner'&&<td className="td">{s.status!=='refunded'&&<button className="text-red-600 text-xs font-bold" onClick={()=>refund(s)}>Refund</button>}</td>}</tr>))}</tbody></table></div>
  </div>);
}
