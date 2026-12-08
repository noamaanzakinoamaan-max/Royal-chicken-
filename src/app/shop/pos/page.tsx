'use client';
import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { useShop } from '@/lib/shop-context';
import { PageHeader, Spinner } from '@/components/ui';
import { inr, kg } from '@/lib/format';
import { Search, Trash2, Printer, Plus } from 'lucide-react';
import type { Product, Customer } from '@/lib/types';

interface CartItem { product: Product; qty: number }

export default function POSPage() {
  const { shop, subValid, loading } = useShop();
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState('');
  const [custSearch, setCustSearch] = useState('');
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [payment, setPayment] = useState('cash');
  const [discount, setDiscount] = useState(0);
  const [amountPaid, setAmountPaid] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [receipt, setReceipt] = useState<any>(null);
  const [quickQty, setQuickQty] = useState<Record<string, string>>({});

  async function load() {
    if (!shop) return;
    const supabase = createClient();
    const { data } = await supabase.from('products').select('*').eq('shop_id', shop.id).eq('active', true).order('name');
    setProducts((data || []) as Product[]);
    const { data: c } = await supabase.from('customers').select('*').eq('shop_id', shop.id).order('name').limit(200);
    setCustomers((c || []) as Customer[]);
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [shop?.id]);

  const subtotal = useMemo(() => cart.reduce((a, i) => a + i.qty * Number(i.product.price), 0), [cart]);
  const total = Math.max(subtotal - discount, 0);
  const paid = amountPaid === '' ? total : Number(amountPaid);
  const creditAmt = Math.max(total - paid, 0);

  function add(product: Product, qty: number) {
    if (qty <= 0) { setMsg(`Enter quantity for ${product.name}`); return; }
    if (qty > Number(product.stock)) { setMsg(`Only ${kg(product.stock)} available for ${product.name}`); return; }
    setMsg('');
    setCart(prev => { const ex = prev.find(i => i.product.id === product.id); if (ex) return prev.map(i => i.product.id === product.id ? { ...i, qty: qty } : i); return [...prev, { product, qty }]; });
  }

  async function checkout() {
    if (!shop || cart.length === 0) return;
    if (creditAmt > 0 && !customer) { setMsg('Select a customer for udhaar (partial payment) bills.'); return; }
    setBusy(true); setMsg('');
    const supabase = createClient();
    const { data, error } = await supabase.rpc('create_sale_multi', {
      p_shop: shop.id,
      p_items: cart.map(i => ({ product_id: i.product.id, quantity_kg: i.qty })),
      p_payment: creditAmt > 0 && paid > 0 ? 'mixed' : creditAmt > 0 ? 'credit' : payment,
      p_customer_id: customer?.id || null,
      p_customer_name: customer?.name || 'Walk-in Customer',
      p_discount: discount,
      p_amount_paid: paid,
    });
    if (error) { setMsg(error.message); setBusy(false); return; }
    const { data: sale } = await supabase.from('sales').select('*, sale_items(*, products(name))').eq('id', data).single();
    setReceipt({ sale, items: cart, total, subtotal });
    setCart([]); setDiscount(0); setAmountPaid(''); setCustomer(null); setCustSearch('');
    await load(); setBusy(false);
  }

  async function quickAddCustomer() {
    if (!shop || !custSearch.trim()) return;
    const supabase = createClient();
    const isPhone = /^\d{10}$/.test(custSearch.trim());
    const { data, error } = await supabase.from('customers').insert({ shop_id: shop.id, name: isPhone ? 'Customer ' + custSearch.trim() : custSearch.trim(), phone: isPhone ? custSearch.trim() : '0000000000' }).select().single();
    if (error) { setMsg(error.message); return; }
    setCustomer(data as Customer); setCustomers(p => [data as Customer, ...p]);
  }

  if (loading) return <Spinner />;
  if (!subValid) return <div className="card p-8 text-center"><h2 className="font-bold text-lg">Billing paused — subscription expired</h2><p className="text-sm text-zinc-500 mt-1">Renew your ₹199/month plan to create new bills. Your data is completely safe.</p><a href="/shop/subscription" className="btn-primary mt-4">Renew Subscription</a></div>;

  const filtered = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || (p.barcode || '').includes(search));
  const custResults = custSearch ? customers.filter(c => c.name.toLowerCase().includes(custSearch.toLowerCase()) || c.phone.includes(custSearch)).slice(0, 6) : [];

  return (
    <div>
      <PageHeader title="POS Billing" desc="Tap product, enter KG/grams, collect payment. Stock deducts automatically." />
      {msg && <p className="mb-4 text-sm bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 rounded-xl px-3 py-2">{msg}</p>}
      <div className="grid lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3">
          <div className="relative mb-3"><Search className="absolute left-3 top-3 text-zinc-400" size={18} /><input className="input !pl-10" placeholder="Search product or scan barcode…" value={search} onChange={e => setSearch(e.target.value)} autoFocus /></div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {filtered.map(p => (
              <div key={p.id} className="card p-3">
                <div className="flex justify-between items-start"><b className="text-sm">{p.name}</b><span className={`badge ${Number(p.stock) <= Number(p.low_stock_kg) ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{kg(p.stock)}</span></div>
                <p className="text-orange-600 font-bold mt-1">{inr(p.price)}<span className="text-xs text-zinc-400 font-normal"> /kg</span></p>
                <div className="flex gap-1.5 mt-2">
                  {[0.25, 0.5, 1].map(q => <button key={q} onClick={() => add(p, q)} className="btn-secondary !px-2 !py-1.5 !text-xs flex-1">{q === 1 ? '1kg' : `${q * 1000}g`}</button>)}
                </div>
                <div className="flex gap-1.5 mt-1.5">
                  <input className="input !py-1.5 !px-2 !text-xs" type="number" step="0.001" min="0" placeholder="KG e.g 1.250" value={quickQty[p.id] || ''} onChange={e => setQuickQty({ ...quickQty, [p.id]: e.target.value })} />
                  <button className="btn-primary !px-3 !py-1.5 !text-xs" onClick={() => add(p, Number(quickQty[p.id] || 0))}><Plus size={14} /></button>
                </div>
              </div>
            ))}
          </div>
          {filtered.length === 0 && <p className="text-sm text-zinc-500 card p-6 text-center">No products found. Add products from Products page or adjust stock.</p>}
        </div>
        <div className="lg:col-span-2">
          <div className="card p-4 sticky top-4">
            <h3 className="font-bold">Current Bill</h3>
            <div className="mt-3">
              <label className="label">Customer (for udhaar / history)</label>
              <input className="input" placeholder="Search name or phone, or type new…" value={customer ? `${customer.name} (${customer.phone})` : custSearch} onChange={e => { setCustomer(null); setCustSearch(e.target.value); }} />
              {custResults.length > 0 && !customer && <div className="border border-zinc-200 dark:border-zinc-700 rounded-xl mt-1 overflow-hidden">{custResults.map(c => <button key={c.id} onClick={() => setCustomer(c)} className="w-full text-left px-3 py-2 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800 flex justify-between"><span>{c.name} · {c.phone}</span>{Number(c.credit) > 0 && <span className="text-red-600 font-semibold">Udhaar {inr(c.credit)}</span>}</button>)}</div>}
              {custSearch && !customer && custResults.length === 0 && <button onClick={quickAddCustomer} className="text-xs text-orange-600 font-semibold mt-1">+ Add &quot;{custSearch}&quot; as new customer</button>}
              {customer && <button onClick={() => { setCustomer(null); setCustSearch(''); }} className="text-xs text-zinc-500 underline mt-1">Clear customer (walk-in)</button>}
            </div>
            <div className="mt-3 space-y-2 max-h-56 overflow-auto">
              {cart.length === 0 && <p className="text-sm text-zinc-400 py-4 text-center">Cart is empty — tap a product to add.</p>}
              {cart.map(i => (
                <div key={i.product.id} className="flex items-center justify-between gap-2 text-sm border-b border-zinc-100 dark:border-zinc-800 pb-2">
                  <div className="min-w-0"><b className="block truncate">{i.product.name}</b><span className="text-zinc-500 text-xs">{kg(i.qty)} × {inr(i.product.price)}/kg</span></div>
                  <b>{inr(i.qty * Number(i.product.price))}</b>
                  <button onClick={() => setCart(cart.filter(x => x.product.id !== i.product.id))} className="text-red-500 p-1"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-zinc-500">Subtotal</span><b>{inr(subtotal)}</b></div>
              <div className="flex justify-between items-center"><span className="text-zinc-500">Discount (₹)</span><input className="input !w-28 !py-1.5 text-right" type="number" min="0" value={discount || ''} onChange={e => setDiscount(Number(e.target.value))} placeholder="0" /></div>
              <div className="flex justify-between text-base border-t border-zinc-200 dark:border-zinc-700 pt-2"><span className="font-bold">Total</span><b className="text-orange-600">{inr(total)}</b></div>
            </div>
            <label className="label mt-3">Payment Method</label>
            <div className="grid grid-cols-4 gap-1.5">{['cash', 'upi', 'card', 'credit'].map(m => <button key={m} onClick={() => setPayment(m)} className={`rounded-xl border px-2 py-2 text-xs font-bold uppercase ${payment === m ? 'bg-orange-600 text-white border-orange-600' : 'border-zinc-300 dark:border-zinc-700'}`}>{m}</button>)}</div>
            <label className="label mt-3">Amount Paid (₹) — leave blank if full paid</label>
            <input className="input" type="number" min="0" placeholder={String(total)} value={amountPaid} onChange={e => setAmountPaid(e.target.value)} />
            {creditAmt > 0 && <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 rounded-lg px-2 py-1.5 mt-2">₹{creditAmt.toFixed(2)} will be added as udhaar{customer ? ` for ${customer.name}` : ' — select a customer!'}.</p>}
            <button className="btn-primary w-full mt-4 !py-3 !text-base" disabled={busy || cart.length === 0} onClick={checkout}>{busy ? 'Saving bill…' : `Complete Bill · ${inr(total)}`}</button>
          </div>
        </div>
      </div>
      {receipt && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 no-print-bg">
          <div className="bg-white text-black rounded-2xl max-w-sm w-full p-4">
            <div id="receipt" className="p-2 font-mono text-xs">
              <h3 className="text-center font-bold text-base">{shop?.name}</h3>
              <p className="text-center">{shop?.address || ''} {shop?.city || ''}<br />{shop?.phone || ''}</p>
              <hr className="my-2 border-dashed" />
              <p>Bill: {receipt.sale?.invoice_no} · {new Date(receipt.sale?.created_at).toLocaleString('en-IN')}</p>
              <p>Customer: {receipt.sale?.customer_name}</p>
              <hr className="my-2 border-dashed" />
              {receipt.items.map((i: CartItem) => <p key={i.product.id} className="flex justify-between"><span>{i.product.name} {i.qty}kg</span><span>{inr(i.qty * Number(i.product.price))}</span></p>)}
              <hr className="my-2 border-dashed" />
              <p className="flex justify-between"><span>Subtotal</span><span>{inr(receipt.subtotal)}</span></p>
              <p className="flex justify-between font-bold text-sm"><span>TOTAL</span><span>{inr(receipt.total)}</span></p>
              <p className="text-center mt-3">Thank you! Visit again 🙏<br />Powered by ChickenOS</p>
            </div>
            <div className="flex gap-2 mt-3 no-print">
              <button className="btn-primary flex-1" onClick={() => window.print()}><Printer size={16} /> Print Receipt</button>
              <button className="btn-secondary flex-1" onClick={() => setReceipt(null)}>New Bill</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
