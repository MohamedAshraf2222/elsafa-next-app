-- شغّل الكود دا مرة واحدة في Supabase: SQL Editor > New query > Run
-- بيضيف: السعر قبل التخفيض + أقسام الرئيسية + جدول عرض العروسة، ويحدّث دالة تعديل الأسعار

-- 1) المنتجات: السعر قبل التخفيض + الأقسام
alter table products add column if not exists old_price numeric;
alter table products add column if not exists tags text[] not null default '{}';

-- 2) عرض العروسة
create table if not exists bundles (
  id          bigint generated always as identity primary key,
  title       text not null,
  description text not null default '',
  price       numeric not null,
  old_price   numeric,
  images      text[] not null default '{}',
  items       text[] not null default '{}',
  active      boolean not null default true,
  created_at  timestamptz default now()
);
alter table bundles enable row level security;
drop policy if exists "public read active bundles" on bundles;
create policy "public read active bundles" on bundles for select using (active);
grant all on table bundles to service_role;

-- 3) تعديل الأسعار بقى بيعدّل "السعر قبل التخفيض" بنفس النسبة (عشان نسبة التخفيض تفضل ثابتة)
alter table price_backup add column if not exists old_old_price numeric;

create or replace function adjust_prices(pct numeric, round_to numeric default 1)
returns int language plpgsql as $$
declare b uuid := gen_random_uuid(); n int;
begin
  if pct <= -90 or pct > 500 then raise exception 'نسبة غير منطقية'; end if;
  if round_to is null or round_to <= 0 then round_to := 1; end if;
  insert into price_backup (batch_id, product_id, old_price, old_old_price)
    select b, id, price, old_price from products where price > 0;
  update products set
    price = round(price * (1 + pct / 100) / round_to) * round_to,
    old_price = case when old_price > 0 then round(old_price * (1 + pct / 100) / round_to) * round_to else old_price end
  where price > 0;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function undo_last_price_change()
returns int language plpgsql as $$
declare b uuid; n int;
begin
  select batch_id into b from price_backup order by created_at desc limit 1;
  if b is null then return 0; end if;
  update products p set price = pb.old_price, old_price = pb.old_old_price
    from price_backup pb where pb.batch_id = b and pb.product_id = p.id;
  get diagnostics n = row_count;
  delete from price_backup where batch_id = b;
  return n;
end $$;

revoke all on function adjust_prices(numeric, numeric) from public, anon, authenticated;
revoke all on function undo_last_price_change() from public, anon, authenticated;
grant execute on function adjust_prices(numeric, numeric) to service_role;
grant execute on function undo_last_price_change() to service_role;

-- 4) عروض العروسة بقت بتتكوّن من منتجاتك (id + الكمية)
alter table bundles add column if not exists product_items jsonb not null default '[]'::jsonb;

-- 5) صلاحيات القراءة للموقع (سبب شائع لإن العرض مايظهرش في الرئيسية)
grant select on table bundles to anon, authenticated;
grant select on table products to anon, authenticated;
grant all on all tables in schema public to service_role;
