import { NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase-server';

// Shop OWNER only: create staff/manager login for THEIR shop. Shop derived from caller's membership — never from request body.
export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    const { data: mem } = await supabase.from('memberships').select('shop_id, role').eq('user_id', user.id).eq('role', 'owner').limit(1);
    if (!mem || mem.length === 0) return NextResponse.json({ error: 'Only shop owners can add staff' }, { status: 403 });
    const shopId = mem[0].shop_id;
    const b = await req.json();
    const email = String(b.email || '').trim().toLowerCase();
    const password = String(b.password || '');
    const role = b.role === 'manager' ? 'manager' : 'staff';
    if (!email || password.length < 6) return NextResponse.json({ error: 'Email and password (min 6) required' }, { status: 400 });
    const admin = createServiceClient();
    let staffId: string | null = null;
    const { data: created, error: cErr } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: b.full_name || '' } });
    if (cErr) {
      const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
      const found = list?.users.find(u => u.email?.toLowerCase() === email);
      if (!found) return NextResponse.json({ error: cErr.message }, { status: 400 });
      staffId = found.id;
    } else staffId = created.user.id;
    const { error: mErr } = await admin.from('memberships').upsert({ shop_id: shopId, user_id: staffId, role });
    if (mErr) return NextResponse.json({ error: mErr.message }, { status: 400 });
    await admin.from('profiles').upsert({ id: staffId, full_name: b.full_name || null, phone: b.phone || null });
    return NextResponse.json({ ok: true, email, role });
  } catch (e: any) { return NextResponse.json({ error: e.message || 'Failed' }, { status: 500 }); }
}
