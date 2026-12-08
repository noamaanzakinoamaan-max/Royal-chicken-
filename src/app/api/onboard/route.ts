import { NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase-server';

// Self-service trial onboarding: authenticated user creates their own shop (7-day trial by default).
// Shop + membership created with service role AFTER verifying the caller's session — tenant id never trusted from client beyond the new shop row.
export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const body = await req.json();
    const shopName = String(body.shop_name || '').trim();
    if (shopName.length < 2) return NextResponse.json({ error: 'Shop name required' }, { status: 400 });
    const admin = createServiceClient();
    const { data: existing } = await admin.from('memberships').select('shop_id').eq('user_id', user.id).limit(1);
    if (existing && existing.length > 0) return NextResponse.json({ error: 'This account already has a shop.' }, { status: 409 });
    const { data: settings } = await admin.from('platform_settings').select('value').eq('key', 'billing').single();
    const trialDays = Number((settings?.value as any)?.trial_days ?? 7);
    const price = Number((settings?.value as any)?.subscription_price ?? 199);
    const trialEnd = new Date(Date.now() + trialDays * 86400000).toISOString().slice(0, 10);
    const { data: shop, error: shopErr } = await admin.from('shops').insert({
      name: shopName, owner_name: body.owner_name || null, owner_phone: body.phone || null, owner_email: user.email,
      phone: body.phone || null, address: body.address || null, city: body.city || null,
      status: 'active', subscription_status: 'trial', trial_ends_at: trialEnd, monthly_price: price,
    }).select().single();
    if (shopErr) return NextResponse.json({ error: shopErr.message }, { status: 400 });
    const { error: memErr } = await admin.from('memberships').insert({ shop_id: shop.id, user_id: user.id, role: 'owner' });
    if (memErr) return NextResponse.json({ error: memErr.message }, { status: 400 });
    await admin.from('profiles').upsert({ id: user.id, full_name: body.owner_name || null, phone: body.phone || null });
    // default products for a chicken shop
    await admin.from('products').insert([
      { shop_id: shop.id, name: 'Whole Chicken', category: 'Whole Chicken', price: 220, cost: 180, stock: 0 },
      { shop_id: shop.id, name: 'Boneless', category: 'Boneless', price: 420, cost: 340, stock: 0 },
      { shop_id: shop.id, name: 'Chicken Wings', category: 'Wings', price: 260, cost: 200, stock: 0 },
      { shop_id: shop.id, name: 'Chicken Legs', category: 'Legs', price: 280, cost: 220, stock: 0 },
      { shop_id: shop.id, name: 'Chicken Liver (Kaleji)', category: 'Liver', price: 180, cost: 130, stock: 0 },
    ]);
    await admin.from('audit_log').insert({ shop_id: shop.id, actor_id: user.id, action: 'shop.created_trial', detail: { trial_ends_at: trialEnd } });
    return NextResponse.json({ shop_id: shop.id, trial_ends_at: trialEnd });
  } catch (e: any) { return NextResponse.json({ error: e.message || 'Onboarding failed' }, { status: 500 }); }
}
