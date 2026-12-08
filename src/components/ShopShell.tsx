'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LayoutDashboard, ShoppingCart, Package, Boxes, Truck, Users, ClipboardList, Wallet, BarChart3, UserCog, CalendarCheck, Settings, CreditCard, ReceiptText, LogOut, Menu, X, Sun, Moon, AlertTriangle } from 'lucide-react';
import { useShop } from '@/lib/shop-context';
import { createClient } from '@/lib/supabase-browser';
import { InstallButton } from '@/components/Pwa';

const ALL = [
  { href: '/shop', label: 'Dashboard', short: 'Home', icon: LayoutDashboard, roles: ['owner', 'manager', 'staff'] },
  { href: '/shop/pos', label: 'POS Billing', short: 'POS', icon: ShoppingCart, roles: ['owner', 'manager', 'staff'] },
  { href: '/shop/sales', label: 'Invoices', short: 'Invoices', icon: ReceiptText, roles: ['owner', 'manager', 'staff'] },
  { href: '/shop/orders', label: 'Orders', short: 'Orders', icon: ClipboardList, roles: ['owner', 'manager', 'staff'] },
  { href: '/shop/products', label: 'Products & Prices', short: 'Products', icon: Package, roles: ['owner', 'manager'] },
  { href: '/shop/inventory', label: 'Inventory', short: 'Stock', icon: Boxes, roles: ['owner', 'manager', 'staff'] },
  { href: '/shop/purchases', label: 'Purchases', short: 'Purchases', icon: Truck, roles: ['owner'] },
  { href: '/shop/suppliers', label: 'Suppliers', short: 'Suppliers', icon: Truck, roles: ['owner'] },
  { href: '/shop/customers', label: 'Customers & Udhaar', short: 'Customers', icon: Users, roles: ['owner', 'manager', 'staff'] },
  { href: '/shop/expenses', label: 'Expenses', short: 'Expenses', icon: Wallet, roles: ['owner'] },
  { href: '/shop/reports', label: 'Profit Reports', short: 'Reports', icon: BarChart3, roles: ['owner'] },
  { href: '/shop/staff', label: 'Staff', short: 'Staff', icon: UserCog, roles: ['owner'] },
  { href: '/shop/attendance', label: 'Attendance & Shifts', short: 'Attendance', icon: CalendarCheck, roles: ['owner', 'manager', 'staff'] },
  { href: '/shop/subscription', label: 'Subscription ₹199', short: 'Plan', icon: CreditCard, roles: ['owner'] },
  { href: '/shop/settings', label: 'Shop Settings', short: 'Settings', icon: Settings, roles: ['owner'] },
];

function isActive(pathname: string, href: string) {
  if (href === '/shop') return pathname === '/shop';
  return pathname === href || pathname.startsWith(href + '/');
}

export default function ShopShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname(); const router = useRouter();
  const { shop, role, email, subValid, daysRemaining } = useShop();
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);
  useEffect(() => { const d = localStorage.getItem('chickenos_theme') === 'dark'; setDark(d); document.documentElement.classList.toggle('dark', d); }, []);
  // Close drawer on route change
  useEffect(() => { setOpen(false); }, [pathname]);
  // Lock body scroll + Esc to close while the drawer is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open ]);
  function toggleTheme() { const next = !dark; setDark(next); document.documentElement.classList.toggle('dark', next); localStorage.setItem('chickenos_theme', next ? 'dark' : 'light'); }
  async function logout() { await createClient().auth.signOut(); router.push('/login'); router.refresh(); }
  const nav = ALL.filter(i => !role || i.roles.includes(role));
  const expired = shop && !subValid;
  const bottomNav = ['/shop', '/shop/pos', '/shop/orders', '/shop/customers'].map(h => nav.find(i => i.href === h)).filter(Boolean) as typeof ALL;

  const renderNav = (onNavigate?: () => void) => (
    <>
      {nav.map(item => {
        const active = isActive(pathname, item.href);
        const blocked = expired && !['/shop/subscription', '/shop'].includes(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${active ? 'bg-orange-600 text-white shadow-sm' : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'} ${blocked ? 'opacity-50' : ''}`}
          >
            <item.icon size={18} className="shrink-0" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
      <div className="pt-1"><InstallButton className="btn-secondary w-full" /></div>
      <button onClick={logout} className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50 dark:hover:bg-red-950/30">
        <LogOut size={18} className="shrink-0" /> <span className="truncate">Logout{email ? <span className="text-xs font-normal text-zinc-400"> ({email})</span> : null}</span>
      </button>
      <button onClick={toggleTheme} className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800">
        {dark ? <Sun size={18} className="shrink-0" /> : <Moon size={18} className="shrink-0" />} {dark ? 'Light mode' : 'Dark mode'}
      </button>
    </>
  );

  const sidebarInner = (onNavigate?: () => void, showClose = false) => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between p-5 pb-3">
        <div className="min-w-0">
          <div className="text-lg font-extrabold">🍗 ChickenOS</div>
          <p className="truncate text-xs text-zinc-500">{shop?.name} · {role}</p>
        </div>
        {showClose && (
          <button onClick={() => setOpen(false)} aria-label="Close menu" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800">
            <X size={20} />
          </button>
        )}
      </div>
      <nav aria-label="Shop menu" className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {renderNav(onNavigate)}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen lg:flex">
      {/* Mobile / tablet topbar */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-zinc-200 bg-white px-2 dark:border-zinc-800 dark:bg-zinc-900 lg:hidden">
        <button
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="shop-mobile-drawer"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-zinc-100 active:bg-zinc-200 dark:hover:bg-zinc-800"
        >
          <Menu size={22} />
        </button>
        <span className="min-w-0 flex-1 truncate text-center font-bold">🍗 {shop?.name || 'ChickenOS'}</span>
        <button onClick={toggleTheme} aria-label="Toggle dark mode" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-zinc-100 active:bg-zinc-200 dark:hover:bg-zinc-800">
          {dark ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </div>

      {/* Mobile / tablet slide-in drawer + backdrop */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] transition-opacity lg:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      />
      <aside
        id="shop-mobile-drawer"
        aria-label="Shop navigation drawer"
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-zinc-200 bg-white shadow-2xl transition-transform duration-300 ease-out dark:border-zinc-800 dark:bg-zinc-900 lg:hidden ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {sidebarInner(() => setOpen(false), true)}
      </aside>

      {/* Desktop sidebar (laptops / large tablets landscape) */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 lg:block">
        {sidebarInner()}
      </aside>

      <main className="mx-auto w-full max-w-[1400px] min-w-0 flex-1 p-4 pb-28 md:p-6 lg:pb-6">
        {shop && daysRemaining !== null && daysRemaining <= 5 && daysRemaining >= 0 && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"><AlertTriangle size={18} className="shrink-0" /> <span>Your {shop.subscription_status === 'trial' ? 'free trial' : 'subscription'} expires in <b>{daysRemaining} day(s)</b>. <Link href="/shop/subscription" className="font-bold underline">Renew now (₹199)</Link></span></div>
        )}
        {expired && (
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"><AlertTriangle size={18} className="shrink-0" /> <span><b>Subscription expired.</b> Billing &amp; new orders are paused. Your data is safe — renew to continue.</span> <Link href="/shop/subscription" className="btn-primary !py-1.5">Renew ₹199/month</Link></div>
        )}
        {children}
      </main>

      {/* Mobile bottom navigation (thumb-friendly, app-style) */}
      <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white/95 pb-safe backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95 lg:hidden">
        <div className="grid grid-cols-5">
          {bottomNav.map(item => {
            const active = isActive(pathname, item.href);
            const blocked = expired && !['/shop/subscription', '/shop'].includes(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10px] font-semibold leading-none ${active ? 'text-orange-600' : 'text-zinc-500 dark:text-zinc-400'} ${blocked ? 'opacity-50' : ''}`}
              >
                <span className={`flex h-7 w-12 max-w-full items-center justify-center rounded-full transition-colors ${active ? 'bg-orange-100 dark:bg-orange-950/60' : ''}`}>
                  <item.icon size={20} />
                </span>
                <span className="max-w-full truncate whitespace-nowrap">{item.short}</span>
              </Link>
            );
          })}
          <button
            onClick={() => setOpen(true)}
            aria-label="Open full menu"
            aria-expanded={open}
            aria-controls="shop-mobile-drawer"
            className={`flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10px] font-semibold leading-none ${open ? 'text-orange-600' : 'text-zinc-500 dark:text-zinc-400'}`}
          >
            <span className={`flex h-7 w-12 max-w-full items-center justify-center rounded-full transition-colors ${open ? 'bg-orange-100 dark:bg-orange-950/60' : ''}`}>
              <Menu size={20} />
            </span>
            <span className="max-w-full truncate whitespace-nowrap">More</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
