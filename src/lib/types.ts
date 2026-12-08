export type Role = 'owner' | 'manager' | 'staff';

export interface Shop {
  id: string; name: string; status: string; subscription_status: string;
  subscription_end: string | null; trial_ends_at: string | null; subscription_start: string | null;
  plan_name: string; monthly_price: number; phone: string | null; email: string | null;
  address: string | null; city: string | null; state: string | null; pincode: string | null;
  gst_number: string | null; owner_name: string | null; owner_phone: string | null; owner_email: string | null;
  settings: Record<string, unknown>; created_at: string;
}
export interface Product {
  id: string; shop_id: string; name: string; category: string; price: number; cost: number;
  stock: number; active: boolean; barcode: string | null; unit_type: string; low_stock_kg: number; expiry_date: string | null;
}
export interface Customer {
  id: string; shop_id: string; name: string; phone: string; credit: number;
  loyalty_points: number; total_purchases: number; visit_count: number; address: string | null;
  last_purchase_at: string | null; created_at: string;
}
export interface Membership { shop_id: string; user_id: string; role: Role }
