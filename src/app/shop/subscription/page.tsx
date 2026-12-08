'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { createClient } from '@/lib/supabase-browser';
import { useShop } from '@/lib/shop-context';
import { PageHeader, Badge } from '@/components/ui';
import { inr, fmtDate } from '@/lib/format';

export default function SubscriptionPage() {
  const { shop, daysRemaining } = useShop();
  const [billing,setBilling]=useState<any>({subscription_price:199,upi_id:'',upi_name:'ChickenOS'});
  const [payments,setPayments]=useState<any[]>([]); const [utr,setUtr]=useState(''); const [file,setFile]=useState<File|null>(null); const [msg,setMsg]=useState(''); const [busy,setBusy]=useState(false); const [qr,setQr]=useState('');
  async function load(){ const s=createClient(); const {data}=await s.from('platform_settings').select('value').eq('key','billing').single(); if(data) setBilling(data.value);
    if(shop){ const {data:p}=await s.from('subscription_payments').select('*').eq('shop_id',shop.id).order('created_at',{ascending:false}); setPayments(p||[]); } }
  useEffect(()=>{load();},[shop?.id]); // eslint-disable-line
  useEffect(()=>{ if(billing.upi_id){ const upi=`upi://pay?pa=${encodeURIComponent(billing.upi_id)}&pn=${encodeURIComponent(billing.upi_name||'ChickenOS')}&am=${billing.subscription_price||199}&cu=INR&tn=ChickenOS%20Subscription`; QRCode.toDataURL(upi,{width:220}).then(setQr).catch(()=>{}); } },[billing]);
  async function submit(e:React.FormEvent){ e.preventDefault(); if(!shop) return; setBusy(true); const s=createClient();
    let screenshotUrl:string|null=null;
    if(file){ const path=`${shop.id}/${Date.now()}-${file.name.replace(/\s/g,'_')}`; const {error:upErr}=await s.storage.from('payment-proofs').upload(path,file); if(upErr){ setMsg('Screenshot upload failed: '+upErr.message); setBusy(false); return; } screenshotUrl=path; }
    const {error}=await s.rpc('submit_payment_v2',{p_shop:shop.id,p_utr:utr.trim(),p_screenshot_url:screenshotUrl,p_months:1,p_amount:Number(billing.subscription_price||199),p_payer_name:shop.owner_name||null});
    setMsg(error?error.message:'Payment submitted! Super Admin will verify and your month will be activated after approval.');
    setBusy(false); if(!error){ setUtr(''); setFile(null); load(); } }
  const price=Number(billing.subscription_price||shop?.monthly_price||199);
  return (<div><PageHeader title="Subscription — ₹199/month" desc="Pay via UPI, submit UTR, Super Admin approves and your month activates automatically. Duplicate UTRs are auto-blocked."/>
    {msg&&<p className="mb-3 text-sm bg-zinc-100 dark:bg-zinc-800 rounded-xl px-3 py-2">{msg}</p>}
    <div className="grid lg:grid-cols-2 gap-4">
      <div className="card p-5"><h3 className="font-bold">Your Plan</h3>
        <div className="mt-3 space-y-2 text-sm"><p className="flex justify-between"><span className="text-zinc-500">Status</span><Badge tone={shop?.subscription_status==='active'?'green':shop?.subscription_status==='trial'?'blue':'red'}>{shop?.subscription_status}</Badge></p>
        <p className="flex justify-between"><span className="text-zinc-500">{shop?.subscription_end?'Paid till':'Trial ends'}</span><b>{fmtDate(shop?.subscription_end||shop?.trial_ends_at)} {daysRemaining!==null&&`(${daysRemaining} days left)`}</b></p>
        <p className="flex justify-between"><span className="text-zinc-500">Price</span><b>{inr(price)}/month</b></p></div>
        <div className="mt-5 border-t border-zinc-200 dark:border-zinc-800 pt-4"><h4 className="font-bold text-sm">Step 1 — Pay {inr(price)} on UPI</h4>
        {billing.upi_id? <><p className="text-sm mt-2">UPI ID: <b className="select-all">{billing.upi_id}</b> ({billing.upi_name})</p>{billing.qr_image_url? <img src={billing.qr_image_url} alt="UPI QR" className="w-52 h-52 object-contain mt-3 rounded-xl border"/> : qr? <img src={qr} alt="UPI QR" className="w-52 h-52 mt-3 rounded-xl border"/>:null}<p className="text-xs text-zinc-500 mt-2">Scan with GPay / PhonePe / Paytm. Pay exactly {inr(price)}.</p></>
        : <p className="text-sm bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 rounded-xl px-3 py-2 mt-2">Super Admin has not configured the UPI ID yet. Please contact platform support (Noamaan Shaikh) — you can still submit your UTR below if you paid on the shared ID.</p>}</div>
      </div>
      <div><form onSubmit={submit} className="card p-5"><h3 className="font-bold">Step 2 — Submit Payment Proof</h3>
        <label className="label mt-3">UTR / UPI Reference Number *</label><input className="input" required minLength={6} value={utr} onChange={e=>setUtr(e.target.value)} placeholder="e.g. 412345678901"/>
        <label className="label mt-3">Payment Screenshot (optional)</label><input className="input" type="file" accept="image/*" onChange={e=>setFile(e.target.files?.[0]||null)}/>
        <button className="btn-primary w-full mt-4" disabled={busy}>{busy?'Submitting…':'Submit for Approval'}</button>
        <p className="text-xs text-zinc-500 mt-2">After approval, 1 month is added automatically. If rejected, you will see the reason below and can resubmit.</p></form>
        <div className="card p-5 mt-4"><h3 className="font-bold mb-2">Payment History</h3>{payments.length===0&&<p className="text-sm text-zinc-500">No payments submitted yet.</p>}
        {payments.map(p=>(<div key={p.id} className="flex justify-between items-center text-sm py-2 border-b border-zinc-100 dark:border-zinc-800 last:border-0"><div><b>{inr(p.amount)}</b> · UTR {p.utr}<span className="block text-xs text-zinc-500">{new Date(p.created_at).toLocaleString('en-IN')}{p.rejection_reason?` · Reason: ${p.rejection_reason}`:''}</span></div><Badge tone={p.status==='approved'?'green':p.status==='rejected'?'red':'amber'}>{p.status}</Badge></div>))}</div>
      </div>
    </div>
  </div>);
}
