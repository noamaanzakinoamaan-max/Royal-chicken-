import Link from 'next/link';
import { Store, ShoppingCart, Package, Users, IndianRupee, ShieldCheck, Smartphone, BarChart3 } from 'lucide-react';
import { InstallButton } from '@/components/Pwa';

const features = [
  { icon: ShoppingCart, title: 'Fast KG-based POS', desc: 'Whole chicken, boneless, wings, legs, liver — weight-based billing with instant stock deduction and thermal receipts.' },
  { icon: Package, title: 'Live Inventory', desc: 'Raw & processed stock in KG, purchase costs, wastage tracking, expiry alerts and daily opening/closing stock.' },
  { icon: Users, title: 'CRM & Udhaar', desc: 'Customer profiles, khata balances, payment collection, loyalty points and repeat-buyer analytics.' },
  { icon: BarChart3, title: 'Real Profit Reports', desc: 'Profit calculated from actual purchase cost and wastage — not guesswork. Daily, weekly and monthly P&L.' },
  { icon: Smartphone, title: 'Orders & WhatsApp', desc: 'Phone / WhatsApp order management, delivery tracking and customer notifications.' },
  { icon: ShieldCheck, title: 'Secure Multi-Shop', desc: 'Every shop fully isolated with row-level security. Owners never see another shop\u2019s data.' },
];

export default function Home() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/80 backdrop-blur sticky top-0 z-10">
        <div className="mx-auto max-w-6xl px-3 sm:px-4 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-lg min-w-0"><span className="bg-orange-600 text-white rounded-xl p-1.5 shrink-0"><Store size={20} /></span> <span className="truncate">ChickenOS</span></div>
          <nav className="flex items-center gap-1.5 sm:gap-2 shrink-0" aria-label="Main">
            <Link href="/login" className="btn-secondary !px-3 !py-2 whitespace-nowrap">Shop Login</Link>
            <Link href="/admin/login" className="btn-secondary !px-3 !py-2 whitespace-nowrap hidden sm:inline-flex">Admin</Link>
            <Link href="/register" className="btn-primary !px-3 !py-2 whitespace-nowrap">Start Free Trial</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4">
        <section className="py-16 text-center">
          <p className="text-orange-600 font-semibold text-sm uppercase tracking-widest">Built for India&apos;s chicken shops</p>
          <h1 className="mt-3 text-4xl md:text-6xl font-extrabold tracking-tight">Run your chicken shop<br />like a business, not a notebook.</h1>
          <p className="mt-4 text-zinc-500 max-w-2xl mx-auto">Billing, stock, udhaar, staff and profit — one simple system for your shop. Just ₹199/month per shop. No hidden charges.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/register" className="btn-primary !px-6 !py-3 !text-base">Start 7-Day Free Trial</Link>
            <Link href="/login" className="btn-secondary !px-6 !py-3 !text-base">Open My Shop Dashboard</Link>
            <InstallButton className="btn-secondary !px-6 !py-3 !text-base" />
          </div>
          <div className="mt-8 inline-flex items-center gap-2 card px-5 py-3 text-sm"><IndianRupee className="text-orange-600" size={18} /> <b>₹199/month</b> per shop · UPI payment · Cancel anytime · Your data is never deleted</div>
        </section>
        <section className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 pb-16">
          {features.map(f => (
            <div key={f.title} className="card p-6">
              <f.icon className="text-orange-600" size={26} />
              <h3 className="font-bold mt-3">{f.title}</h3>
              <p className="text-sm text-zinc-500 mt-1">{f.desc}</p>
            </div>
          ))}
        </section>
        <section className="card p-8 mb-16 text-center">
          <h2 className="text-2xl font-bold">Shop owner? Your staff get their own restricted login.</h2>
          <p className="text-zinc-500 text-sm mt-2">Staff can bill and manage orders — they never see purchase costs, profit or other shops. Owners control everything.</p>
        </section>
      </main>
      <footer className="border-t border-zinc-200 dark:border-zinc-800 py-8 text-center text-xs text-zinc-500">
        ChickenOS · Owned &amp; developed by <b>Noamaan Shaikh</b> · ₹199/month per shop
      </footer>
    </div>
  );
}
