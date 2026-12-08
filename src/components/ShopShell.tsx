'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LayoutDashboard, ShoppingCart, Package, Boxes, Truck, Users, ClipboardList, Wallet, BarChart3, UserCog, CalendarCheck, Settings, CreditCard, ReceiptText, LogOut, Menu, X, Sun, Moon, AlertTriangle } from 'lucide-react';
import { useShop } from '@/lib/shop-context';
import { createClient } from '@/lib/supabase-browser';
import { InstallButton } from '@/components/Pwa';

const ALL = [
  { href: '/shop', label: 'Dashboard', icon: LayoutDashboard, roles: ['owner', 'manager', 'staff'] },
  { href: '/shop/pos', label: 'POS Billing', icon: ShoppingCart, roles: ['owner', 'manager', 'staff'] },
  { href: '/shop/sales', label: 'Invoices', icon: ReceiptText, roles: ['owner', 'manager', 'staff'] },
  { href: '/shop/orders', label: 'Orders', icon: ClipboardList, roles: ['owner', 'manager', 'staff'] },
  { href: '/shop/products', label: 'Products & Prices', icon: Package, roles: ['owner', 'manager'] },
  { href: '/shop/inventory', label: 'Inventory', icon: Boxes, roles: ['owner', 'manager', 'staff'] },
  { href: '/shop/purchases', label: 'Purchases', icon: Truck, roles: ['owner'] },
  { href: '/shop/suppliers', label: 'Suppliers', icon: Truck, roles: ['owner'] },
  { href: '/shop/customers', label: 'Customers & Udhaar', icon: Users, roles: ['owner', 'manager', 'staff'] },
  { href: '/shop/expenses', label: 'Expenses', icon: Wallet, roles: ['owner'] },
  { href: '/shop/reports', label: 'Profit Reports', icon: BarChart3, roles: ['owner'] },
  { href: '/shop/staff', label: 'Staff', icon: UserCog, roles: ['owner'] },
  { href: '/shop/attendance', label: 'Attendance & Shifts', icon: CalendarCheck, roles: ['owner', 'manager', 'staff'] },
  { href: '/shop/subscription', label: 'Subscription ₹199', icon: CreditCard, roles: ['owner'] },
  { href: '/shop/settings', label: 'Shop Settings', icon: Settings, roles: ['owner'] },
];

export default function ShopShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname(); const router = useRouter();
  const { shop, role, email, subValid, daysRemaining } = useShop();
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);
  useEffect(() => { const d = localStorage.getItem('chickenos_theme') === 'dark'; setDark(d); document.documentElement.classList.toggle('dark', d); }, []);
  useEffect(() => { setOpen(false); }, [pathname]);
  function toggleTheme() { const next = !dark; setDark(next); document.documentElement.classList.toggle('dark', next); localStorage.setItem('chickenos_theme', next ? 'dark' : 'light'); }
  async function logout() { await createClient().auth.signOut(); router.push('/login'); router.refresh(); }
  const nav = ALL.filter(i => !role || i.roles.includes(role));
  const expired = shop && !subValid;
  const bottomNav = ['/shop', '/shop/pos', '/shop/orders', '/shop/customers'].map(h => nav.find(i => i.href === h)).filter(Boolean) as typeof ALL;

  return (
    <div className="min-h-screen lg:flex">
      {/* Mobile topbar */}
      <div className="lg:hidden sticky top-0 z-30 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-4 h-14 flex items-center justify-between">
        <button onClick={() => setOpen(!open)} className="p-2" aria-label="Toggle menu">{open ? <X /> : <Menu />}</button>
        <span className="font-bold">🍗 {shop?.name || 'ChickenOS'}</span>
        <button onClick={toggleTheme} className="p-2" aria-label="Toggle dark mode">{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
      </div>
      <aside className={`${open ? 'block' : 'hidden'} lg:block lg:w-64 lg:shrink-0 bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 lg:min-h-screen lg:sticky lg:top-0`}>
        <div className="p-5 hidden lg:block"><div className="font-extrabold text-lg">🍗 ChickenOS</div><p className="text-xs text-zinc-500 truncate">{shop?.name} · {role}</p></div>
        <nav className="px-3 pb-4 space-y-1">
          {nav.map(item => {
            const active = pathname === item.href;
            const blocked = expired && !['/shop/subscription', '/shop'].includes(item.href);
            return <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${active ? 'bg-orange-600 text-white' : 'hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300'} ${blocked ? 'opacity-50' : ''}`}><item.icon size={18} />{item.label}</Link>;
          })}
          <div className="pt-1"><InstallButton className="btn-secondary w-full" /></div>
          <button onClick={logout} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"><LogOut size={18} /> Logout{email ? <span className="truncate text-xs text-zinc-400">({email})</span> : null}</button>
          <button onClick={toggleTheme} className="hidden lg:flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">{dark ? <Sun size={18} /> : <Moon size={18} />} {dark ? 'Light mode' : 'Dark mode'}</button>
        </nav>
      </aside>
      <main className="flex-1 min-w-0 p-4 pb-24 md:p-6 lg:pb-6 max-w-[1400px] mx-auto w-full">
        {shop && daysRemaining !== null && daysRemaining <= 5 && daysRemaining >= 0 && (
          <div className="mb-4 flex items-center gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 px-4 py-3 text-sm"><AlertTriangle size={18} /> Your {shop.subscription_status === 'trial' ? 'free trial' : 'subscription'} expires in <b>{daysRemaining} day(s)</b>. <Link href="/shop/subscription" className="font-bold underline">Renew now (₹199)</Link></div>
        )}
        {expired && (
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 px-4 py-3 text-sm"><AlertTriangle size={18} /> <span><b>Subscription expired.</b> Billing &amp; new orders are paused. Your data is safe — renew to continue.</span> <Link href="/shop/subscription" className="btn-primary !py-1.5">Renew ₹199/month</Link></div>
        )}
        {children}
      </main>
      {/* Mobile bottom navigation (thumb-friendly, app-style) */}
      <nav aria-label="Primary" className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-zinc-900/95 backdrop-blur border-t border-zinc-200 dark:border-zinc-800 pb-safe">
        <div className="grid grid-cols-5">
          {bottomNav.map(item => {
            const active = pathname === item.href;
            return <Link key={item.href} href={item.href} className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold ${active ? 'text-orange-600' : 'text-zinc-500'}`}><item.icon size={20} />{item.label.split(' ')[0]}</Link>;
          })}
          <button onClick={() => setOpen(!open)} aria-label="Open full menu" className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold ${open ? 'text-orange-600' : 'text-zinc-500'}`}><Menu size={20} />More</button>
        </div>
      </nav>
    </div>
  );
}
