-- Foundation only. Do not use for production before security and workflow testing.
create table public.shops (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 150),
  status text not null default 'active' check (status in ('active','suspended')),
  subscription_end date,
  created_at timestamptz not null default now()
);
create table public.memberships (
  shop_id uuid not null references public.shops(id),
  user_id uuid not null references auth.users(id),
  role text not null check (role in ('owner','staff')),
  primary key (shop_id,user_id)
);
create table public.platform_admins (
  user_id uuid primary key references auth.users(id),
  created_at timestamptz not null default now()
);
create table public.products (
  id uuid primary key default gen_random_uuid(), shop_id uuid not null references public.shops(id),
  name text not null check (length(trim(name)) between 1 and 150),
  price numeric(12,2) not null check (price >= 0), cost numeric(12,2) not null default 0 check(cost >= 0),
  stock numeric(12,3) not null default 0 check(stock >= 0), active boolean not null default true,
  unique(shop_id,id)
);
create table public.customers (
  id uuid primary key default gen_random_uuid(), shop_id uuid not null references public.shops(id),
  name text not null check (length(trim(name)) between 1 and 150),
  phone text not null check(phone ~ '^[0-9]{10,15}$'), credit numeric(12,2) not null default 0 check(credit >= 0),
  created_at timestamptz not null default now(), unique(shop_id,id)
);
create table public.sales (
  id uuid primary key default gen_random_uuid(), shop_id uuid not null references public.shops(id),
  customer_id uuid, customer_name text not null default 'Walk-in Customer',
  total numeric(12,2) not null check(total >= 0), payment_method text not null check(payment_method in ('cash','upi','card')),
  created_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
  unique(shop_id,id), foreign key(shop_id,customer_id) references public.customers(shop_id,id)
);
create table public.sale_items (
  id uuid primary key default gen_random_uuid(), shop_id uuid not null, sale_id uuid not null, product_id uuid not null,
  quantity_kg numeric(12,3) not null check(quantity_kg > 0), unit_price numeric(12,2) not null check(unit_price >= 0),
  unit_cost numeric(12,2) not null check(unit_cost >= 0),
  foreign key(shop_id,sale_id) references public.sales(shop_id,id),
  foreign key(shop_id,product_id) references public.products(shop_id,id)
);
create table public.subscription_payments (
  id uuid primary key default gen_random_uuid(), shop_id uuid not null references public.shops(id),
  utr text not null check(utr ~ '^[A-Za-z0-9-]{6,50}$'), amount numeric(12,2) not null default 199 check(amount = 199),
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  created_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
  reviewed_by uuid references auth.users(id), reviewed_at timestamptz, rejection_reason text,
  unique(utr)
);
create table public.audit_log (
  id bigint generated always as identity primary key, shop_id uuid references public.shops(id),
  actor_id uuid references auth.users(id), action text not null, detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index on public.memberships(user_id,shop_id);
create index on public.sales(shop_id,created_at desc);
create index on public.products(shop_id);
create index on public.customers(shop_id);
create index on public.subscription_payments(shop_id,created_at desc);

-- Security-definer helpers query membership without recursive RLS. No caller-supplied user IDs.
create function public.is_shop_member(p_shop uuid, p_role text default null) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.memberships m where m.shop_id=p_shop and m.user_id=(select auth.uid()) and (p_role is null or m.role=p_role));
$$;
create function public.is_platform_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.platform_admins a where a.user_id=(select auth.uid()));
$$;
revoke all on function public.is_shop_member(uuid,text), public.is_platform_admin() from public, anon;
grant execute on function public.is_shop_member(uuid,text), public.is_platform_admin() to authenticated;

alter table public.shops enable row level security;
alter table public.memberships enable row level security;
alter table public.platform_admins enable row level security;
alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.subscription_payments enable row level security;
alter table public.audit_log enable row level security;

create policy shops_read on public.shops for select to authenticated using (public.is_shop_member(id) or public.is_platform_admin());
create policy memberships_read on public.memberships for select to authenticated using (user_id=(select auth.uid()) or public.is_shop_member(shop_id,'owner') or public.is_platform_admin());
create policy admins_read_self on public.platform_admins for select to authenticated using (user_id=(select auth.uid()));
create policy products_read on public.products for select to authenticated using (public.is_shop_member(shop_id));
create policy products_insert on public.products for insert to authenticated with check (public.is_shop_member(shop_id,'owner'));
create policy products_update on public.products for update to authenticated using (public.is_shop_member(shop_id,'owner')) with check (public.is_shop_member(shop_id,'owner'));
create policy customers_read on public.customers for select to authenticated using (public.is_shop_member(shop_id));
create policy customers_insert on public.customers for insert to authenticated with check (public.is_shop_member(shop_id) and credit=0);
create policy sales_read on public.sales for select to authenticated using (public.is_shop_member(shop_id));
create policy sale_items_read on public.sale_items for select to authenticated using (public.is_shop_member(shop_id));
create policy payments_read on public.subscription_payments for select to authenticated using (public.is_shop_member(shop_id,'owner') or public.is_platform_admin());
create policy audit_read on public.audit_log for select to authenticated using (public.is_shop_member(shop_id,'owner') or public.is_platform_admin());

-- All writes to sales and payments go through these transactional, authorization-checked functions.
create function public.create_sale(p_shop uuid, p_product uuid, p_quantity numeric, p_payment text, p_customer_name text default 'Walk-in Customer') returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_product public.products%rowtype; v_sale uuid; v_shop public.shops%rowtype;
begin
  if not public.is_shop_member(p_shop) then raise exception 'Forbidden' using errcode='42501'; end if;
  select * into v_shop from public.shops where id=p_shop for share;
  if v_shop.status <> 'active' or v_shop.subscription_end is null or v_shop.subscription_end < (now() at time zone 'Asia/Kolkata')::date then raise exception 'Subscription inactive'; end if;
  if p_quantity is null or p_quantity <= 0 or p_quantity <> round(p_quantity,3) or p_payment is null or p_payment not in ('cash','upi','card') then raise exception 'Invalid sale'; end if;
  select * into v_product from public.products where id=p_product and shop_id=p_shop and active for update;
  if not found or v_product.stock < p_quantity then raise exception 'Product unavailable or insufficient stock'; end if;
  insert into public.sales(shop_id,customer_name,total,payment_method,created_by) values (p_shop,left(coalesce(nullif(trim(p_customer_name),''),'Walk-in Customer'),150),round(v_product.price*p_quantity,2),p_payment,auth.uid()) returning id into v_sale;
  insert into public.sale_items(shop_id,sale_id,product_id,quantity_kg,unit_price,unit_cost) values(p_shop,v_sale,p_product,p_quantity,v_product.price,v_product.cost);
  update public.products set stock=stock-p_quantity where id=p_product and shop_id=p_shop;
  insert into public.audit_log(shop_id,actor_id,action,detail) values(p_shop,auth.uid(),'sale.created',jsonb_build_object('sale_id',v_sale));
  return v_sale;
end $$;
create function public.submit_payment(p_shop uuid, p_utr text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.is_shop_member(p_shop,'owner') then raise exception 'Forbidden' using errcode='42501'; end if;
  insert into public.subscription_payments(shop_id,utr,created_by) values(p_shop,upper(trim(p_utr)),auth.uid()) returning id into v_id;
  insert into public.audit_log(shop_id,actor_id,action,detail) values(p_shop,auth.uid(),'payment.submitted',jsonb_build_object('payment_id',v_id));
  return v_id;
end $$;
create function public.review_payment(p_payment uuid, p_approve boolean, p_reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_payment public.subscription_payments%rowtype;
begin
  if not public.is_platform_admin() then raise exception 'Forbidden' using errcode='42501'; end if;
  if p_approve is null or (not p_approve and length(trim(coalesce(p_reason,'')))=0) then raise exception 'Decision and rejection reason required'; end if;
  select * into v_payment from public.subscription_payments where id=p_payment for update;
  if not found or v_payment.status <> 'pending' then raise exception 'Payment is not pending'; end if;
  update public.subscription_payments set status=case when p_approve then 'approved' else 'rejected' end, reviewed_by=auth.uid(), reviewed_at=now(), rejection_reason=case when p_approve then null else left(trim(p_reason),500) end where id=p_payment;
  if p_approve then
    update public.shops set subscription_end=(greatest(coalesce(subscription_end,(now() at time zone 'Asia/Kolkata')::date),(now() at time zone 'Asia/Kolkata')::date) + interval '1 month')::date where id=v_payment.shop_id;
  end if;
  insert into public.audit_log(shop_id,actor_id,action,detail) values(v_payment.shop_id,auth.uid(),'payment.reviewed',jsonb_build_object('payment_id',p_payment,'approved',p_approve));
end $$;
revoke all on function public.create_sale(uuid,uuid,numeric,text,text), public.submit_payment(uuid,text), public.review_payment(uuid,boolean,text) from public, anon;
grant execute on function public.create_sale(uuid,uuid,numeric,text,text), public.submit_payment(uuid,text), public.review_payment(uuid,boolean,text) to authenticated;
