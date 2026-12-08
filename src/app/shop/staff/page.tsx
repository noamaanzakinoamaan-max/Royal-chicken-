'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { useShop } from '@/lib/shop-context';
import { PageHeader, Badge } from '@/components/ui';

export default function StaffPage() {
  const { shop } = useShop();
  const [members,setMembers]=useState<any[]>([]); const [profiles,setProfiles]=useState<Record<string,any>>({});
  const [form,setForm]=useState<any>({full_name:'',email:'',password:'',phone:'',role:'staff'}); const [msg,setMsg]=useState('');
  async function load(){ if(!shop) return; const s=createClient();
    const {data}=await s.from('memberships').select('*').eq('shop_id',shop.id); setMembers(data||[]);
    const ids=(data||[]).map((m:any)=>m.user_id); if(ids.length){ const {data:p}=await s.from('profiles').select('*').in('id',ids); const map:Record<string,any>={}; (p||[]).forEach((x:any)=>map[x.id]=x); setProfiles(map); }
  }
  useEffect(()=>{load();},[shop?.id]); // eslint-disable-line
  async function create(e:React.FormEvent){ e.preventDefault();
    const res=await fetch('/api/shop/create-staff',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(form)});
    const j=await res.json(); setMsg(res.ok?`Staff login created for ${j.email} (${j.role}). Share the password securely.`:(j.error||'Failed')); if(res.ok){ setForm({full_name:'',email:'',password:'',phone:'',role:'staff'}); load(); } }
  return (<div><PageHeader title="Staff Management" desc="Staff logins are restricted: POS, customers & orders only. They cannot see profit, purchases or other shops."/>
    {msg&&<p className="mb-3 text-sm bg-zinc-100 dark:bg-zinc-800 rounded-xl px-3 py-2">{msg}</p>}
    <form onSubmit={create} className="card p-4 grid md:grid-cols-5 gap-3 mb-4">
      <div><label className="label">Full Name</label><input className="input" value={form.full_name} onChange={e=>setForm({...form,full_name:e.target.value})} placeholder="Staff name"/></div>
      <div><label className="label">Login Email</label><input className="input" type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></div>
      <div><label className="label">Password</label><input className="input" type="text" required minLength={6} value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="Min 6 chars"/></div>
      <div><label className="label">Role</label><select className="input" value={form.role} onChange={e=>setForm({...form,role:e.target.value})}><option value="staff">Staff (billing only)</option><option value="manager">Manager</option></select></div>
      <div className="flex items-end"><button className="btn-primary w-full">Create Login</button></div>
    </form>
    <div className="card overflow-x-auto"><table className="w-full min-w-[560px]"><thead><tr className="border-b border-zinc-200 dark:border-zinc-800"><th className="th">Member</th><th className="th">Phone</th><th className="th">Role</th></tr></thead>
    <tbody>{members.map(m=>(<tr key={m.user_id} className="border-b border-zinc-100 dark:border-zinc-800"><td className="td"><b>{profiles[m.user_id]?.full_name||'Shop member'}</b><span className="block text-xs text-zinc-500">{m.user_id.slice(0,8)}…</span></td><td className="td">{profiles[m.user_id]?.phone||'—'}</td><td className="td"><Badge tone={m.role==='owner'?'green':m.role==='manager'?'blue':'zinc'}>{m.role}</Badge></td></tr>))}</tbody></table></div>
    <p className="text-xs text-zinc-500 mt-3">Staff login page: same Shop Login with their email/password. Permissions are enforced on the server (database security), not just hidden buttons.</p>
  </div>);
}
