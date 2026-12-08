'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase-browser';

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ shop_name: '', owner_name: '', phone: '', city: '', email: '', password: '' });
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState('');
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({ email: form.email.trim(), password: form.password });
    if (error) { setError(error.message); setBusy(false); return; }
    if (!data.session) { setDone('Account created. Please check your email to confirm, then login and your shop setup will complete.'); setBusy(false); return; }
    const res = await fetch('/api/onboard', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    const json = await res.json();
    if (!res.ok) { setError(json.error || 'Shop setup failed. You can login and retry.'); setBusy(false); return; }
    router.push('/shop'); router.refresh();
  }
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-gradient-to-b from-orange-50 to-white dark:from-zinc-950">
      <div className="w-full max-w-lg">
        <div className="text-center mb-6"><div className="text-3xl font-extrabold">🍗 ChickenOS</div><p className="text-sm text-zinc-500 mt-1">Start your 7-day free trial — then ₹199/month. No card needed.</p></div>
        <form onSubmit={submit} className="card p-6 space-y-4">
          <div><label className="label">Shop Name *</label><input className="input" required value={form.shop_name} onChange={set('shop_name')} placeholder="e.g. Royal Chicken Center" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Your Name</label><input className="input" value={form.owner_name} onChange={set('owner_name')} placeholder="Owner name" /></div>
            <div><label className="label">Mobile</label><input className="input" value={form.phone} onChange={set('phone')} placeholder="98XXXXXXXX" /></div>
          </div>
          <div><label className="label">City</label><input className="input" value={form.city} onChange={set('city')} placeholder="City" /></div>
          <div><label className="label">Email (login) *</label><input className="input" type="email" required value={form.email} onChange={set('email')} placeholder="you@shop.com" /></div>
          <div><label className="label">Password *</label><input className="input" type="password" required minLength={6} value={form.password} onChange={set('password')} placeholder="Min 6 characters" /></div>
          {error && <p className="text-sm bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 rounded-xl px-3 py-2">{error}</p>}
          {done && <p className="text-sm bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-300 rounded-xl px-3 py-2">{done} <Link className="font-bold underline" href="/login">Go to login</Link></p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating your shop…' : 'Create Shop & Start Trial'}</button>
          <p className="text-xs text-center text-zinc-500">Already have an account? <Link className="text-orange-600 font-semibold" href="/login">Login</Link></p>
        </form>
      </div>
    </div>
  );
}
