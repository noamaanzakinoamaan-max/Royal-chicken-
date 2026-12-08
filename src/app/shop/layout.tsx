import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase-server';
import { ShopProvider } from '@/lib/shop-context';
import ShopShell from '@/components/ShopShell';

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: mem } = await supabase.from('memberships').select('shop_id').eq('user_id', user.id).limit(1);
  if (!mem || mem.length === 0) {
    const { data: admin } = await supabase.from('platform_admins').select('user_id').eq('user_id', user.id).maybeSingle();
    if (admin) redirect('/admin');
    redirect('/login?reason=no-shop');
  }
  return <ShopProvider><ShopShell>{children}</ShopShell></ShopProvider>;
}
