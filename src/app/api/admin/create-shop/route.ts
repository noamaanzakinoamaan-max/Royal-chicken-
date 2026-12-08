import { NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase-server';

// Super-Admin only: create shop + owner login. Service role used ONLY after verifying platform_admin.
export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const { data: adminRow } = await supabase.from('platform_admins').select('user_id').eq('user_id', user.id).maybeSingle();
    if (!adminRow) return NextResponse.json({ error: 'Super Admin only' }, { status: 403 });
    const b = await req.json();
    const email = String(b.owner_email || '').trim().toLowerCase();
    const password = String(b.password || '');
    if (!b.shop_name || !email || password.length < 6) return NextResponse.json({ error: 'Shop name, owner email and password (min 6) required' }, { status: 400 });
    const admin = createServiceClient();
    // find or create owner auth user
    let ownerId: string | null = null;
    const { data: created, error: cErr } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: b.owner_name || '' } });
    if (cErr) {
      const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
      const found = list?.users.find(u => u.email?.toLowerCase() === email);
      if (!found) return NextResponse.json({ error: cErr.message }, { status: 400 });
      ownerId = found.id;
    } else ownerId = created.user.id;
    const { data: settings } = await admin.from('platform_settings').select('value').eq('key', 'billing').single();
    const trialDays = Number(b.trial_days ?? (settings?.value as any)?.trial_days ?? 7);
    const price = Number((settings?.value as any)?.subscription_price ?? 199);
    const trialEnd = new Date(Date.now() + trialDays * 86400000).toISOString().slice(0, 10);
    const { data: shop, error: sErr } = await admin.from('shops').insert({
      name: b.shop_name, owner_name: b.owner_name || null, owner_phone: b.phone || null, owner_email: email,
      phone: b.phone || null, address: b.address || null, city: b.city || null,
      status: 'active', subscription_status: trialDays > 0 ? 'trial' : 'pending', trial_ends_at: trialEnd, monthly_price: price,
    }).select().single();
    if (sErr) return NextResponse.json({ error: sErr.message }, { status: 400 });
    await admin.from('memberships').upsert({ shop_id: shop.id, user_id: ownerId, role: 'owner' });
    await admin.from('profiles').upsert({ id: ownerId, full_name: b.owner_name || null, phone: b.phone || null });
    await admin.from('products').insert([
      { shop_id: shop.id, name: 'Whole Chicken', category: 'Whole Chicken', price: 220, cost: 180, stock: 0 },
      { shop_id: shop.id, name: 'Boneless', category: 'Boneless', price: 420, cost: 340, stock: 0 },
      { shop_id: shop.id, name: 'Chicken Wings', category: 'Wings', price: 260, cost: 200, stock: 0 },
      { shop_id: shop.id, name: 'Chicken Legs', category: 'Legs', price: 280, cost: 220, stock: 0 },
      { shop_id: shop.id, name: 'Chicken Liver (Kaleji)', category: 'Liver', price: 180, cost: 130, stock: 0 },
    ]);
    await admin.from('audit_log').insert({ shop_id: shop.id, actor_id: user.id, action: 'shop.created_by_admin', detail: { owner_email: email } });
    return NextResponse.json({ shop_id: shop.id, owner_email: email });
  } catch (e: any) { return NextResponse.json({ error: e.message || 'Failed' }, { status: 500 }); }
}
