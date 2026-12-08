import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase-server';
import AdminShell from '@/components/AdminShell';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/admin/login');
  const { data: admin } = await supabase.from('platform_admins').select('user_id').eq('user_id', user.id).maybeSingle();
  if (!admin) redirect('/login');
  return <AdminShell>{children}</AdminShell>;
}
