'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { createClient } from '@/lib/supabase-browser';
import { PageHeader } from '@/components/ui';

export default function AdminSettings() {
  const [billing,setBilling]=useState<any>({upi_id:'',upi_name:'ChickenOS',qr_image_url:'',subscription_price:199,subscription_days:30,trial_days:7});
  const [platform,setPlatform]=useState<any>({platform_name:'ChickenOS',support_email:'',support_phone:''});
  const [qr,setQr]=useState(''); const [msg,setMsg]=useState('');
  useEffect(()=>{ (async()=>{ const s=createClient(); const {data}=await s.from('platform_settings').select('*'); (data||[]).forEach((r:any)=>{ if(r.key==='billing') setBilling(r.value); if(r.key==='platform') setPlatform(r.value); }); })(); },[]);
  useEffect(()=>{ if(billing.upi_id){ QRCode.toDataURL(`upi://pay?pa=${encodeURIComponent(billing.upi_id)}&pn=${encodeURIComponent(billing.upi_name||'ChickenOS')}&am=${billing.subscription_price||199}&cu=INR`,{width:200}).then(setQr).catch(()=>setQr('')); } },[billing.upi_id,billing.upi_name,billing.subscription_price]);
  async function save(){ const s=createClient(); const {data:{user}}=await s.auth.getUser();
    await s.from('platform_settings').update({value:billing,updated_by:user?.id,updated_at:new Date().toISOString()}).eq('key','billing');
    await s.from('platform_settings').update({value:platform,updated_by:user?.id,updated_at:new Date().toISOString()}).eq('key','platform');
    setMsg('Settings saved. Shops see the new UPI/QR instantly on their Subscription page.'); }
  return (<div><PageHeader title="Platform Settings" desc="Your UPI, pricing and trial rules. Changes apply to all shops immediately."/>
    {msg&&<p className="mb-3 text-sm bg-zinc-100 dark:bg-zinc-800 rounded-xl px-3 py-2">{msg}</p>}
    <div className="grid lg:grid-cols-2 gap-4"><div className="card p-5 space-y-3"><h3 className="font-bold">UPI Collection (Your Account)</h3>
      <div><label className="label">Your UPI ID *</label><input className="input" value={billing.upi_id||''} onChange={e=>setBilling({...billing,upi_id:e.target.value})} placeholder="e.g. noamaan@okaxis"/></div>
      <div><label className="label">UPI Display Name</label><input className="input" value={billing.upi_name||''} onChange={e=>setBilling({...billing,upi_name:e.target.value})}/></div>
      <div><label className="label">QR Image URL (optional — overrides auto QR)</label><input className="input" value={billing.qr_image_url||''} onChange={e=>setBilling({...billing,qr_image_url:e.target.value})} placeholder="https://…"/></div>
      {qr&&<div><p className="label">Auto-generated QR Preview</p><img src={qr} alt="UPI QR" className="w-44 h-44 rounded-xl border"/></div>}
    </div>
    <div className="space-y-4"><div className="card p-5 space-y-3"><h3 className="font-bold">Subscription Pricing</h3>
      <div><label className="label">Price ₹/month per shop</label><input className="input" type="number" value={billing.subscription_price} onChange={e=>setBilling({...billing,subscription_price:Number(e.target.value)})}/></div>
      <div><label className="label">Free Trial Days (new shops)</label><input className="input" type="number" value={billing.trial_days} onChange={e=>setBilling({...billing,trial_days:Number(e.target.value)})}/></div></div>
    <div className="card p-5 space-y-3"><h3 className="font-bold">Support</h3>
      <div><label className="label">Support Email</label><input className="input" value={platform.support_email||''} onChange={e=>setPlatform({...platform,support_email:e.target.value})}/></div>
      <div><label className="label">Support Phone / WhatsApp</label><input className="input" value={platform.support_phone||''} onChange={e=>setPlatform({...platform,support_phone:e.target.value})}/></div></div>
    <button className="btn-primary w-full" onClick={save}>Save Platform Settings</button></div></div>
    <div className="card p-5 mt-4"><h3 className="font-bold">Backups & Recovery</h3><p className="text-sm text-zinc-500 mt-1">Database is hosted on Supabase (ap-south-1) with daily automated backups on paid plans; enable Point-in-Time Recovery in Supabase Dashboard → Database → Backups for production. Owners can export reports as CSV from Shop → Reports. Never delete expired shops — their historical data is retained by design.</p></div>
  </div>);
}
