'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { useShop } from '@/lib/shop-context';
import { PageHeader } from '@/components/ui';

export default function ShopSettingsPage() {
  const { shop, refresh } = useShop();
  const [form,setForm]=useState<any>({}); const [msg,setMsg]=useState('');
  useEffect(()=>{ if(shop) setForm({name:shop.name||'',phone:shop.phone||'',email:shop.email||'',address:shop.address||'',city:shop.city||'',state:shop.state||'',pincode:shop.pincode||'',gst_number:shop.gst_number||'',owner_name:shop.owner_name||'',owner_phone:shop.owner_phone||''}); },[shop]);
  async function save(e:React.FormEvent){ e.preventDefault(); const s=createClient(); const {error}=await s.from('shops').update(form).eq('id',shop!.id); setMsg(error?error.message:'Shop settings saved.'); if(!error) refresh(); }
  const fields:[string,string][]=[['name','Shop Name'],['phone','Shop Phone'],['email','Shop Email'],['owner_name','Owner Name'],['owner_phone','Owner Mobile'],['address','Address'],['city','City'],['state','State'],['pincode','Pincode'],['gst_number','GST Number (optional)']];
  return (<div><PageHeader title="Shop Settings" desc="These details appear on receipts and your shop profile."/>
    {msg&&<p className="mb-3 text-sm bg-zinc-100 dark:bg-zinc-800 rounded-xl px-3 py-2">{msg}</p>}
    <form onSubmit={save} className="card p-5 grid md:grid-cols-2 gap-4">{fields.map(([k,label])=>(<div key={k}><label className="label">{label}</label><input className="input" value={form[k]||''} onChange={e=>setForm({...form,[k]:e.target.value})}/></div>))}
    <div className="md:col-span-2"><button className="btn-primary">Save Settings</button></div></form>
    <div className="card p-5 mt-4"><h3 className="font-bold">Printer</h3><p className="text-sm text-zinc-500 mt-1">Thermal printing works from the POS receipt screen using your browser print (80mm supported). Connect your Bluetooth/USB thermal printer as the system printer and select it in the print dialog.</p></div>
  </div>);
}
