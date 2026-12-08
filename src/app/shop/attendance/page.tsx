'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { useShop } from '@/lib/shop-context';
import { PageHeader, Badge } from '@/components/ui';
import { inr } from '@/lib/format';

export default function AttendancePage() {
  const { shop, role, userId } = useShop();
  const [att,setAtt]=useState<any[]>([]); const [shifts,setShifts]=useState<any[]>([]); const [msg,setMsg]=useState(''); const [opening,setOpening]=useState('');
  async function load(){ if(!shop) return; const s=createClient();
    const {data}=await s.from('attendance').select('*').eq('shop_id',shop.id).order('work_date',{ascending:false}).limit(40); setAtt(data||[]);
    const {data:sh}=await s.from('shifts').select('*').eq('shop_id',shop.id).order('started_at',{ascending:false}).limit(20); setShifts(sh||[]);
  }
  useEffect(()=>{load();},[shop?.id]); // eslint-disable-line
  const today=new Date().toISOString().slice(0,10);
  const myAtt=att.find(a=>a.user_id===userId&&a.work_date===today);
  const myShift=shifts.find(s=>s.user_id===userId&&s.status==='open');
  async function checkIn(){ const s=createClient(); const {error}=await s.from('attendance').insert({shop_id:shop!.id,user_id:userId,work_date:today,check_in:new Date().toISOString(),status:'present'}); setMsg(error?error.message:'Checked in. Good morning!'); load(); }
  async function checkOut(){ const s=createClient(); const {error}=await s.from('attendance').update({check_out:new Date().toISOString()}).eq('id',myAtt.id); setMsg(error?error.message:'Checked out.'); load(); }
  async function startShift(){ const s=createClient(); const {error}=await s.from('shifts').insert({shop_id:shop!.id,user_id:userId,opening_cash:Number(opening||0)}); setMsg(error?error.message:'Shift started.'); load(); }
  async function endShift(){ const closing=prompt('Closing cash in drawer (₹):','0'); if(closing===null) return; const s=createClient(); const {error}=await s.from('shifts').update({ended_at:new Date().toISOString(),closing_cash:Number(closing),status:'closed'}).eq('id',myShift.id); setMsg(error?error.message:'Shift closed.'); load(); }
  return (<div><PageHeader title="Attendance & Shifts" desc="Daily check-in/out and cash drawer shifts."/>
    {msg&&<p className="mb-3 text-sm bg-zinc-100 dark:bg-zinc-800 rounded-xl px-3 py-2">{msg}</p>}
    <div className="grid md:grid-cols-2 gap-4 mb-4"><div className="card p-5"><h3 className="font-bold">My Attendance — Today</h3><p className="text-sm text-zinc-500 mt-1">{myAtt?`Check-in: ${myAtt.check_in?new Date(myAtt.check_in).toLocaleTimeString('en-IN'):''} ${myAtt.check_out?'· Out: '+new Date(myAtt.check_out).toLocaleTimeString('en-IN'):''}`:'Not checked in yet.'}</p><div className="flex gap-2 mt-3">{!myAtt&&<button className="btn-primary" onClick={checkIn}>Check In</button>}{myAtt&&!myAtt.check_out&&<button className="btn-secondary" onClick={checkOut}>Check Out</button>}</div></div>
    <div className="card p-5"><h3 className="font-bold">My Cash Shift</h3>{myShift?<><p className="text-sm text-zinc-500 mt-1">Open since {new Date(myShift.started_at).toLocaleTimeString('en-IN')} · Opening {inr(myShift.opening_cash)}</p><button className="btn-secondary mt-3" onClick={endShift}>Close Shift</button></>:<><div className="flex gap-2 mt-2"><input className="input" type="number" placeholder="Opening cash ₹" value={opening} onChange={e=>setOpening(e.target.value)}/><button className="btn-primary" onClick={startShift}>Start Shift</button></div></>}</div></div>
    {role==='owner'&&<><h3 className="font-bold mb-2">Recent Attendance (all staff)</h3><div className="card overflow-x-auto mb-4"><table className="w-full min-w-[560px]"><thead><tr className="border-b border-zinc-200 dark:border-zinc-800"><th className="th">Date</th><th className="th">Staff (ID)</th><th className="th">In</th><th className="th">Out</th><th className="th">Status</th></tr></thead><tbody>{att.map(a=>(<tr key={a.id} className="border-b border-zinc-100 dark:border-zinc-800"><td className="td">{a.work_date}</td><td className="td text-xs">{a.user_id.slice(0,8)}…</td><td className="td">{a.check_in?new Date(a.check_in).toLocaleTimeString('en-IN'):'—'}</td><td className="td">{a.check_out?new Date(a.check_out).toLocaleTimeString('en-IN'):'—'}</td><td className="td"><Badge tone="green">{a.status}</Badge></td></tr>))}</tbody></table></div>
    <h3 className="font-bold mb-2">Recent Shifts</h3><div className="card overflow-x-auto"><table className="w-full min-w-[560px]"><thead><tr className="border-b border-zinc-200 dark:border-zinc-800"><th className="th">Date</th><th className="th">Opening</th><th className="th">Closing</th><th className="th">Status</th></tr></thead><tbody>{shifts.map(s=>(<tr key={s.id} className="border-b border-zinc-100 dark:border-zinc-800"><td className="td">{s.shift_date}</td><td className="td">{inr(s.opening_cash)}</td><td className="td">{s.closing_cash!==null?inr(s.closing_cash):'—'}</td><td className="td"><Badge tone={s.status==='open'?'amber':'green'}>{s.status}</Badge></td></tr>))}</tbody></table></div></>}
  </div>);
}
