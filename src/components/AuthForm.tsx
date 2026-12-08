'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase-browser';
import { Eye, EyeOff } from 'lucide-react';

export default function AuthForm({ variant }: { variant: 'shop' | 'admin' | 'staff' }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const isAdmin = variant === 'admin';

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) { setError(error.message); setBusy(false); return; }
    if (isAdmin) {
      const { data: admin } = await supabase.from('platform_admins').select('user_id').eq('user_id', data.user.id).maybeSingle();
      if (!admin) { await supabase.auth.signOut(); setError('This account is not a Super Admin account.'); setBusy(false); return; }
      router.push('/admin'); router.refresh(); return;
    }
    const { data: mem } = await supabase.from('memberships').select('shop_id').eq('user_id', data.user.id).limit(1);
    if (!mem || mem.length === 0) {
      const { data: admin } = await supabase.from('platform_admins').select('user_id').eq('user_id', data.user.id).maybeSingle();
      if (admin) { router.push('/admin'); router.refresh(); return; }
      setError('No shop is linked to this account yet. If you just registered, please wait a moment and try again, or contact support.');
      setBusy(false); return;
    }
    router.push('/shop'); router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-b from-orange-50 to-white dark:from-zinc-950 dark:to-zinc-950">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="text-3xl font-extrabold">🍗 ChickenOS</div>
          <p className="text-sm text-zinc-500 mt-1">{isAdmin ? 'Super Admin / Developer Login' : variant === 'staff' ? 'Staff Login — billing & orders only' : 'Shop Owner & Staff Login'}</p>
        </div>
        <form onSubmit={submit} className="card p-6 space-y-4">
          <div><label className="label">Email</label><input className="input" type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@shop.com" autoComplete="email" /></div>
          <div><label className="label">Password</label><div className="relative"><input className="input !pr-11" type={showPw ? 'text' : 'password'} required value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" /><button type="button" aria-label={showPw ? 'Hide password' : 'Show password'} onClick={() => setShowPw(!showPw)} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-zinc-400 hover:text-zinc-600">{showPw ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></div>
          {error && <p className="text-sm bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 rounded-xl px-3 py-2">{error}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : isAdmin ? 'Login as Super Admin' : 'Login to My Shop'}</button>
          {!isAdmin && <p className="text-xs text-center text-zinc-500">New shop? <Link className="text-orange-600 font-semibold" href="/register">Start free trial</Link></p>}
          {isAdmin && <p className="text-xs text-center text-zinc-500">Only the platform owner (Noamaan Shaikh) can access this panel.</p>}
        </form>
      </div>
    </div>
  );
}
