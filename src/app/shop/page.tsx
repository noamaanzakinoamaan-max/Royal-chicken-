'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase-browser';
import { useShop } from '@/lib/shop-context';
import { PageHeader, StatCard, Spinner } from '@/components/ui';
import { inr, kg } from '@/lib/format';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export default function Dashboard() {
  const { shop, role, loading } = useShop();
  const [stats, setStats] = useState<any>(null);
  const [chart, setChart] = useState<any[]>([]);
  const [lowStock, setLowStock] = useState<any[]>([]);
  const [recent, setRecent] = useState<any[]>([]);

  useEffect(() => {
    if (!shop) return;
    (async () => {
      const supabase = createClient();
      const start = new Date(); start.setHours(0, 0, 0, 0);
      const { data: salesToday } = await supabase.from('sales').select('id,total,status,sale_items(quantity_kg,unit_price,unit_cost)').eq('shop_id', shop.id).gte('created_at', start.toISOString()).neq('status', 'refunded');
      let revenue = 0, profit = 0;
      (salesToday || []).forEach((s: any) => { revenue += Number(s.total); (s.sale_items || []).forEach((i: any) => { profit += (Number(i.unit_price) - Number(i.unit_cost)) * Number(i.quantity_kg); }); });
      const { data: prods } = await supabase.from('products').select('id,name,stock,low_stock_kg,expiry_date').eq('shop_id', shop.id).eq('active', true);
      const { count: custCount } = await supabase.from('customers').select('id', { count: 'exact', head: true }).eq('shop_id', shop.id);
      const { data: custs } = await supabase.from('customers').select('credit').eq('shop_id', shop.id);
      const udhaar = (custs || []).reduce((a: number, c: any) => a + Number(c.credit || 0), 0);
      const { count: pendingOrders } = await supabase.from('orders').select('id', { count: 'exact', head: true }).eq('shop_id', shop.id).in('status', ['pending', 'confirmed', 'preparing']);
      const { data: last7 } = await supabase.from('sales').select('total,created_at').eq('shop_id', shop.id).gte('created_at', new Date(Date.now() - 7 * 86400000).toISOString()).neq('status', 'refunded').order('created_at');
      const byDay: Record<string, number> = {};
      (last7 || []).forEach((s: any) => { const d = new Date(s.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }); byDay[d] = (byDay[d] || 0) + Number(s.total); });
      const { data: rec } = await supabase.from('sales').select('id,invoice_no,customer_name,total,payment_method,status,created_at').eq('shop_id', shop.id).order('created_at', { ascending: false }).limit(6);
      setStats({ revenue, profit, bills: (salesToday || []).length, stockKg: (prods || []).reduce((a: number, p: any) => a + Number(p.stock), 0), custCount: custCount || 0, udhaar, pendingOrders: pendingOrders || 0 });
      setChart(Object.entries(byDay).map(([date, sales]) => ({ date, sales })));
      setLowStock((prods || []).filter((p: any) => Number(p.stock) <= Number(p.low_stock_kg)));
      setRecent(rec || []);
    })();
  }, [shop]);

  if (loading || !stats) return <Spinner />;
  return (
    <div>
      <PageHeader title={`Namaste, ${shop?.name}`} desc={`Today at your shop · Role: ${role}`} action={<Link href="/shop/pos" className="btn-primary">+ New Bill (POS)</Link>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Today's Sales" value={inr(stats.revenue)} sub={`${stats.bills} bills today`} accent />
        {role === 'owner' && <StatCard label="Today's Est. Profit" value={inr(stats.profit)} sub="Price minus purchase cost" />}
        <StatCard label="Stock in Hand" value={kg(stats.stockKg)} sub="All products combined" />
        <StatCard label="Pending Orders" value={String(stats.pendingOrders)} sub="Need attention" />
        <StatCard label="Customers" value={String(stats.custCount)} />
        <StatCard label="Udhaar Outstanding" value={inr(stats.udhaar)} sub="To collect" />
      </div>
      <div className="grid lg:grid-cols-3 gap-4 mt-4">
        <div className="card p-5 lg:col-span-2">
          <h3 className="font-bold mb-3">Last 7 Days Sales</h3>
          <div className="h-56"><ResponsiveContainer width="100%" height="100%"><LineChart data={chart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" fontSize={11} /><YAxis fontSize={11} /><Tooltip formatter={(v: any) => inr(Number(v))} /><Line type="monotone" dataKey="sales" stroke="#ea580c" strokeWidth={2.5} /></LineChart></ResponsiveContainer></div>
        </div>
        <div className="card p-5">
          <h3 className="font-bold mb-3">⚠ Low Stock / Alerts</h3>
          {lowStock.length === 0 ? <p className="text-sm text-zinc-500">All stock levels healthy.</p> : lowStock.map((p: any) => <div key={p.id} className="flex justify-between text-sm py-1.5 border-b border-zinc-100 dark:border-zinc-800 last:border-0"><span>{p.name}</span><b className="text-red-600">{kg(p.stock)}</b></div>)}
          <h3 className="font-bold mt-5 mb-2">Recent Bills</h3>
          {recent.map((s: any) => <div key={s.id} className="flex justify-between text-sm py-1.5 border-b border-zinc-100 dark:border-zinc-800 last:border-0"><span>{s.invoice_no || 'Bill'} · {s.customer_name}</span><b>{inr(s.total)}</b></div>)}
        </div>
      </div>
    </div>
  );
}
