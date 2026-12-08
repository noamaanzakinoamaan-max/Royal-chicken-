'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LayoutDashboard, Store, CreditCard, Settings, ScrollText, Plug, LogOut, Menu, X } from 'lucide-react';
import { createClient } from '@/lib/supabase-browser';

const NAV = [
  { href: '/admin', label: 'Platform Dashboard', icon: LayoutDashboard },
  { href: '/admin/shops', label: 'Shops & Tenants', icon: Store },
  { href: '/admin/payments', label: 'Payment Approvals', icon: CreditCard },
  { href: '/admin/integrations', label: 'Integrations', icon: Plug },
  { href: '/admin/audit', label: 'Audit & Activity', icon: ScrollText },
  { href: '/admin/settings', label: 'Platform Settings', icon: Settings },
];

function isActive(pathname: string, href: string) {
  if (href === '/admin') return pathname === '/admin';
  return pathname === href || pathname.startsWith(href + '/');
}

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname(); const router = useRouter();
  const [open, setOpen] = useState(false);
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
  }, [open]);
  async function logout() { await createClient().auth.signOut(); router.push('/admin/login'); router.refresh(); }

  const sidebarInner = (onNavigate?: () => void, showClose = false) => (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between p-5 pb-3">
        <div className="min-w-0">
          <div className="text-lg font-extrabold">🍗 ChickenOS <span className="text-orange-500">Admin</span></div>
          <p className="truncate text-xs text-zinc-400">Super Admin · Noamaan Shaikh</p>
        </div>
        {showClose && (
          <button onClick={() => setOpen(false)} aria-label="Close menu" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-zinc-800">
            <X size={20} />
          </button>
        )}
      </div>
      <nav aria-label="Admin menu" className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {NAV.map(item => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${active ? 'bg-orange-600 text-white shadow-sm' : 'text-zinc-300 hover:bg-zinc-800'}`}
            >
              <item.icon size={18} className="shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
        <button onClick={logout} className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-400 transition-colors hover:bg-zinc-800">
          <LogOut size={18} className="shrink-0" /> Logout
        </button>
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen lg:flex">
      {/* Mobile / tablet topbar */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 bg-zinc-950 px-2 text-white lg:hidden">
        <button
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="admin-mobile-drawer"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-zinc-800 active:bg-zinc-700"
        >
          <Menu size={22} />
        </button>
        <span className="min-w-0 flex-1 truncate text-center font-bold">🍗 ChickenOS <span className="text-orange-500">Admin</span></span>
        <span className="h-11 w-11 shrink-0" aria-hidden="true" />
      </div>

      {/* Mobile / tablet slide-in drawer + backdrop */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] transition-opacity lg:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      />
      <aside
        id="admin-mobile-drawer"
        aria-label="Admin navigation drawer"
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-zinc-950 text-white shadow-2xl transition-transform duration-300 ease-out lg:hidden ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {sidebarInner(() => setOpen(false), true)}
      </aside>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 bg-zinc-950 text-white lg:block">
        {sidebarInner()}
      </aside>

      <main className="mx-auto w-full max-w-[1400px] min-w-0 flex-1 p-4 md:p-6">{children}</main>
    </div>
  );
}
