-- Owner-only purchasing and expenses. Amounts and stock changes are transactional.
create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id),
  name text not null check(length(trim(name)) between 1 and 150),
  phone text check(phone is null or phone ~ '^[0-9]{10,15}$'),
  created_at timestamptz not null default now(), unique(shop_id,id)
);
create table public.purchases (
  id uuid primary key default gen_random_uuid(), shop_id uuid not null references public.shops(id),
  supplier_id uuid not null, product_id uuid not null,
  quantity_kg numeric(12,3) not null check(quantity_kg > 0 and quantity_kg <> 'NaN'::numeric),
  unit_cost numeric(12,2) not null check(unit_cost >= 0 and unit_cost <> 'NaN'::numeric),
  total numeric(12,2) not null check(total >= 0 and total <> 'NaN'::numeric),
  created_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
  foreign key(shop_id,supplier_id) references public.suppliers(shop_id,id),
  foreign key(shop_id,product_id) references public.products(shop_id,id)
);
create table public.expenses (
  id uuid primary key default gen_random_uuid(), shop_id uuid not null references public.shops(id),
  description text not null check(length(trim(description)) between 1 and 200),
  amount numeric(12,2) not null check(amount > 0 and amount <> 'NaN'::numeric),
  created_by uuid not null references auth.users(id), created_at timestamptz not null default now()
);
create index on public.suppliers(shop_id);
create index on public.purchases(shop_id,created_at desc);
create index on public.expenses(shop_id,created_at desc);
alter table public.suppliers enable row level security;
alter table public.purchases enable row level security;
alter table public.expenses enable row level security;
create policy suppliers_read on public.suppliers for select to authenticated using(public.is_shop_member(shop_id,'owner'));
create policy suppliers_insert on public.suppliers for insert to authenticated with check(public.is_shop_member(shop_id,'owner'));
create policy purchases_read on public.purchases for select to authenticated using(public.is_shop_member(shop_id,'owner'));
create policy expenses_read on public.expenses for select to authenticated using(public.is_shop_member(shop_id,'owner'));

create function public.record_purchase(p_shop uuid,p_supplier uuid,p_product uuid,p_quantity numeric,p_unit_cost numeric) returns uuid
language plpgsql security definer set search_path='' as $$
declare result_id uuid;
begin
  if not public.is_shop_member(p_shop,'owner') then raise exception 'Forbidden' using errcode='42501'; end if;
  if p_quantity is null or p_quantity <= 0 or p_quantity = 'NaN'::numeric or p_quantity <> round(p_quantity,3)
     or p_unit_cost is null or p_unit_cost < 0 or p_unit_cost = 'NaN'::numeric or p_unit_cost <> round(p_unit_cost,2) then
    raise exception 'Invalid purchase';
  end if;
  if not exists(select 1 from public.suppliers where id=p_supplier and shop_id=p_shop) then raise exception 'Supplier not found'; end if;
  update public.products set stock=stock+p_quantity,cost=p_unit_cost where id=p_product and shop_id=p_shop and active;
  if not found then raise exception 'Product not found'; end if;
  insert into public.purchases(shop_id,supplier_id,product_id,quantity_kg,unit_cost,total,created_by)
    values(p_shop,p_supplier,p_product,p_quantity,p_unit_cost,round(p_quantity*p_unit_cost,2),auth.uid()) returning id into result_id;
  insert into public.audit_log(shop_id,actor_id,action,detail) values(p_shop,auth.uid(),'purchase.recorded',jsonb_build_object('purchase_id',result_id));
  return result_id;
end $$;
create function public.record_expense(p_shop uuid,p_description text,p_amount numeric) returns uuid
language plpgsql security definer set search_path='' as $$
declare result_id uuid;
begin
  if not public.is_shop_member(p_shop,'owner') then raise exception 'Forbidden' using errcode='42501'; end if;
  if p_amount is null or p_amount <= 0 or p_amount = 'NaN'::numeric or p_amount <> round(p_amount,2) then raise exception 'Invalid amount'; end if;
  insert into public.expenses(shop_id,description,amount,created_by) values(p_shop,trim(p_description),p_amount,auth.uid()) returning id into result_id;
  insert into public.audit_log(shop_id,actor_id,action,detail) values(p_shop,auth.uid(),'expense.recorded',jsonb_build_object('expense_id',result_id));
  return result_id;
end $$;
revoke all on function public.record_purchase(uuid,uuid,uuid,numeric,numeric),public.record_expense(uuid,text,numeric) from public,anon;
grant execute on function public.record_purchase(uuid,uuid,uuid,numeric,numeric),public.record_expense(uuid,text,numeric) to authenticated;
