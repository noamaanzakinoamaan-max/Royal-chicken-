'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { useShop } from '@/lib/shop-context';
import { PageHeader, StatCard } from '@/components/ui';
import { inr } from '@/lib/format';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export default function ReportsPage() {
  const { shop } = useShop();
  const [range, setRange] = useState(30);
  const [data, setData] = useState<any>(null); const [chart,setChart]=useState<any[]>([]); const [top,setTop]=useState<any[]>([]);
  useEffect(()=>{ if(!shop) return; (async()=>{
    const s=createClient(); const since=new Date(Date.now()-range*86400000).toISOString();
    const {data:sales}=await s.from('sales').select('id,total,created_at,sale_items(quantity_kg,unit_price,unit_cost,products(name))').eq('shop_id',shop.id).gte('created_at',since).neq('status','refunded');
    const {data:exp}=await s.from('expenses').select('amount').eq('shop_id',shop.id).gte('created_at',since);
    const {data:pur}=await s.from('purchases').select('total').eq('shop_id',shop.id).gte('created_at',since);
    let revenue=0,cogs=0; const byDay:Record<string,{date:string,revenue:number,profit:number}>={}; const byProd:Record<string,{name:string,kg:number,profit:number}>={};
    (sales||[]).forEach((sale:any)=>{ revenue+=Number(sale.total); let saleCost=0;
      (sale.sale_items||[]).forEach((i:any)=>{ const c=Number(i.unit_cost)*Number(i.quantity_kg); saleCost+=c; const nm=i.products?.name||'Product'; byProd[nm]=byProd[nm]||{name:nm,kg:0,profit:0}; byProd[nm].kg+=Number(i.quantity_kg); byProd[nm].profit+=(Number(i.unit_price)-Number(i.unit_cost))*Number(i.quantity_kg); });
      cogs+=saleCost; const d=new Date(sale.created_at).toLocaleDateString('en-IN',{day:'2-digit',month:'short'}); byDay[d]=byDay[d]||{date:d,revenue:0,profit:0}; byDay[d].revenue+=Number(sale.total); byDay[d].profit+=Number(sale.total)-saleCost-(Number(sale.discount_amount)||0)*0; });
    const expenses=(exp||[]).reduce((a:number,e:any)=>a+Number(e.amount),0);
    const gross=revenue-cogs; setData({revenue,cogs,gross,expenses,net:gross-expenses,bills:(sales||[]).length,purchases:(pur||[]).reduce((a:number,p:any)=>a+Number(p.total),0)});
    setChart(Object.values(byDay)); setTop(Object.values(byProd).sort((a:any,b:any)=>b.profit-a.profit).slice(0,6));
  })(); },[shop,range]); // eslint-disable-line
  function exportCsv(){ if(!chart.length) return; const csv='Date,Revenue,Profit\n'+chart.map(c=>`${c.date},${c.revenue},${c.profit}`).join('\n'); const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'})); a.download='chickenos-report.csv'; a.click(); }
  return (<div><PageHeader title="Profit & Loss Reports" desc="Real profit = sales minus actual purchase cost (incl. wastage via stock adjustments) minus expenses." action={<div className="flex gap-2"><select className="input !w-auto" value={range} onChange={e=>setRange(Number(e.target.value))}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option></select><button className="btn-secondary" onClick={exportCsv}>Export CSV</button></div>}/>
    {data&&<><div className="grid grid-cols-2 lg:grid-cols-4 gap-4"><StatCard label="Revenue" value={inr(data.revenue)} sub={`${data.bills} bills`} accent/><StatCard label="Cost of Goods" value={inr(data.cogs)} sub={`Purchases: ${inr(data.purchases)}`}/><StatCard label="Gross Profit" value={inr(data.gross)}/><StatCard label="Net Profit" value={inr(data.net)} sub={`After expenses ${inr(data.expenses)}`}/></div>
    <div className="card p-5 mt-4"><h3 className="font-bold mb-3">Revenue vs Profit</h3><div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={chart}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="date" fontSize={11}/><YAxis fontSize={11}/><Tooltip formatter={(v:any)=>inr(Number(v))}/><Bar dataKey="revenue" fill="#ea580c" radius={[4,4,0,0]}/><Bar dataKey="profit" fill="#16a34a" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div></div>
    <div className="card p-5 mt-4"><h3 className="font-bold mb-3">Most Profitable Products</h3>{top.map((p:any)=>(<div key={p.name} className="flex justify-between text-sm py-2 border-b border-zinc-100 dark:border-zinc-800 last:border-0"><span>{p.name} · {p.kg.toFixed(2)} kg sold</span><b className="text-green-600">{inr(p.profit)}</b></div>))}</div></>}
  </div>);
}
