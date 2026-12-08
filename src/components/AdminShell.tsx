'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Store, CreditCard, Settings, ScrollText, Plug, LogOut } from 'lucide-react';
import { createClient } from '@/lib/supabase-browser';

const NAV = [
  { href: '/admin', label: 'Platform Dashboard', icon: LayoutDashboard },
  { href: '/admin/shops', label: 'Shops & Tenants', icon: Store },
  { href: '/admin/payments', label: 'Payment Approvals', icon: CreditCard },
  { href: '/admin/integrations', label: 'Integrations', icon: Plug },
  { href: '/admin/audit', label: 'Audit & Activity', icon: ScrollText },
  { href: '/admin/settings', label: 'Platform Settings', icon: Settings },
];
export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname(); const router = useRouter();
  async function logout() { await createClient().auth.signOut(); router.push('/admin/login'); router.refresh(); }
  return (
    <div className="min-h-screen lg:flex">
      <aside className="lg:w-64 lg:shrink-0 bg-zinc-950 text-white lg:min-h-screen">
        <div className="p-5"><div className="font-extrabold text-lg">🍗 ChickenOS <span className="text-orange-500">Admin</span></div><p className="text-xs text-zinc-400">Super Admin · Noamaan Shaikh</p></div>
        <nav className="px-3 pb-4 space-y-1">
          {NAV.map(item => <Link key={item.href} href={item.href} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${pathname === item.href ? 'bg-orange-600 text-white' : 'text-zinc-300 hover:bg-zinc-800'}`}><item.icon size={18} />{item.label}</Link>)}
          <button onClick={logout} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-400 hover:bg-zinc-800"><LogOut size={18} /> Logout</button>
        </nav>
      </aside>
      <main className="flex-1 min-w-0 p-4 md:p-6 max-w-[1400px] mx-auto w-full">{children}</main>
    </div>
  );
}
