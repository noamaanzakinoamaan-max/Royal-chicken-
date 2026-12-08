'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { useShop } from '@/lib/shop-context';
import { PageHeader, Badge } from '@/components/ui';
import { kg, fmtDate } from '@/lib/format';

export default function InventoryPage() {
  const { shop, role } = useShop();
  const [products, setProducts] = useState<any[]>([]);
  const [movements, setMovements] = useState<any[]>([]);
  const [adj, setAdj] = useState<Record<string, { qty: string; type: string }>>({});
  const [msg, setMsg] = useState('');
  async function load() { if (!shop) return; const s = createClient();
    const { data } = await s.from('products').select('*').eq('shop_id', shop.id).order('name'); setProducts(data||[]);
    const { data: m } = await s.from('stock_movements').select('*, products(name)').eq('shop_id', shop.id).order('created_at',{ascending:false}).limit(30); setMovements(m||[]);
  }
  useEffect(()=>{ load(); }, [shop?.id]); // eslint-disable-line
  async function apply(p: any) {
    const a = adj[p.id]; if (!a?.qty) return; const s = createClient();
    const { error } = await s.rpc('adjust_stock', { p_shop: shop!.id, p_product: p.id, p_quantity: Number(a.qty), p_type: a.type||'adjustment', p_note: 'From inventory page' });
    setMsg(error ? error.message : `Updated ${p.name}`); if (!error) load();
  }
  const canAdj = role==='owner' || role==='manager';
  return (
    <div>
      <PageHeader title="Inventory & Stock" desc="Live KG stock. Purchases add stock, billing deducts it, wastage/adjustments are tracked below." />
      {msg && <p className="mb-3 text-sm bg-zinc-100 dark:bg-zinc-800 rounded-xl px-3 py-2">{msg}</p>}
      <div className="card overflow-x-auto mb-4"><table className="w-full min-w-[720px]"><thead><tr className="border-b border-zinc-200 dark:border-zinc-800"><th className="th">Product</th><th className="th">Type</th><th className="th">Stock</th><th className="th">Alert Below</th><th className="th">Expiry</th>{canAdj&&<th className="th">Adjust / Wastage</th>}</tr></thead>
      <tbody>{products.map(p=>(<tr key={p.id} className="border-b border-zinc-100 dark:border-zinc-800"><td className="td"><b>{p.name}</b></td><td className="td">{p.category}</td><td className="td"><b className={Number(p.stock)<=Number(p.low_stock_kg)?'text-red-600':''}>{kg(p.stock)}</b> {Number(p.stock)<=Number(p.low_stock_kg)&&<Badge tone="red">Low</Badge>}</td><td className="td">{kg(p.low_stock_kg)}</td><td className="td">{fmtDate(p.expiry_date)}</td>
      {canAdj&&<td className="td"><div className="flex gap-1.5"><input className="input !w-24 !py-1.5" type="number" step="0.001" placeholder="+/- KG" value={adj[p.id]?.qty||''} onChange={e=>setAdj({...adj,[p.id]:{qty:e.target.value,type:adj[p.id]?.type||'adjustment'}})}/><select className="input !w-32 !py-1.5" value={adj[p.id]?.type||'adjustment'} onChange={e=>setAdj({...adj,[p.id]:{qty:adj[p.id]?.qty||'',type:e.target.value}})}><option value="adjustment">Adjustment</option><option value="wastage">Wastage</option><option value="expiry">Expiry loss</option></select><button className="btn-secondary !py-1.5 !px-3" onClick={()=>apply(p)}>Apply</button></div></td>}</tr>))}</tbody></table></div>
      <h3 className="font-bold mb-2">Stock Movement History</h3>
      <div className="card overflow-x-auto"><table className="w-full min-w-[640px]"><thead><tr className="border-b border-zinc-200 dark:border-zinc-800"><th className="th">When</th><th className="th">Product</th><th className="th">Type</th><th className="th">Change</th><th className="th">Balance After</th></tr></thead>
      <tbody>{movements.map(m=>(<tr key={m.id} className="border-b border-zinc-100 dark:border-zinc-800"><td className="td">{new Date(m.created_at).toLocaleString('en-IN',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</td><td className="td">{m.products?.name}</td><td className="td"><Badge tone={m.type==='sale'?'amber':m.type==='purchase'?'green':'zinc'}>{m.type}</Badge></td><td className="td">{Number(m.quantity_kg)>0?'+':''}{m.quantity_kg} kg</td><td className="td">{m.balance_after} kg</td></tr>))}</tbody></table></div>
    </div>
  );
}
