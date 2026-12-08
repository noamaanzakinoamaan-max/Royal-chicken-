'use client';
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { createClient } from './supabase-browser';
import type { Shop, Role } from './types';

interface ShopCtx {
  shop: Shop | null; role: Role | null; userId: string | null; email: string | null;
  loading: boolean; subValid: boolean; daysRemaining: number | null; refresh: () => void;
}
const Ctx = createContext<ShopCtx>({ shop: null, role: null, userId: null, email: null, loading: true, subValid: false, daysRemaining: null, refresh: () => {} });
export const useShop = () => useContext(Ctx);

function computeValid(shop: Shop | null) {
  if (!shop) return { valid: false, days: null as number | null };
  if (shop.status !== 'active' || shop.subscription_status === 'suspended') return { valid: false, days: null };
  const end = shop.subscription_end || shop.trial_ends_at;
  if (!end) return { valid: false, days: null };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = Math.round((new Date(end + 'T00:00:00').getTime() - today.getTime()) / 86400000);
  return { valid: days >= 0, days };
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const [shop, setShop] = useState<Shop | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      setUserId(user.id); setEmail(user.email ?? null);
      // Prefer shop stored in localStorage (multi-shop owners), else first membership
      const stored = typeof window !== 'undefined' ? localStorage.getItem('chickenos_shop') : null;
      const { data: mems } = await supabase.from('memberships').select('shop_id, role').eq('user_id', user.id);
      if (!mems || mems.length === 0) { setLoading(false); return; }
      const mem = mems.find(m => m.shop_id === stored) || mems[0];
      setRole(mem.role as Role);
      const { data } = await supabase.from('shops').select('*').eq('id', mem.shop_id).single();
      if (data) setShop(data as Shop);
      setLoading(false);
    })();
  }, [tick]);

  const { valid, days } = computeValid(shop);
  return <Ctx.Provider value={{ shop, role, userId, email, loading, subValid: valid, daysRemaining: days, refresh: () => setTick(t => t + 1) }}>{children}</Ctx.Provider>;
}
