-- شغّل الكود دا مرة واحدة في Supabase: SQL Editor > New query > Run
-- بيضيف دالتين: تعديل كل الأسعار بنسبة، والتراجع عن آخر تعديل (بيتعملوا من لوحة الأدمن)

create table if not exists price_backup (
  batch_id   uuid not null,
  product_id bigint not null references products(id) on delete cascade,
  old_price  numeric not null,
  created_at timestamptz default now()
);
alter table price_backup enable row level security;
grant all on table price_backup to service_role; -- السيرفر لازم يكون له صلاحية على الجدول

create or replace function adjust_prices(pct numeric, round_to numeric default 1)
returns int language plpgsql as $$
declare b uuid := gen_random_uuid(); n int;
begin
  if pct <= -90 or pct > 500 then raise exception 'نسبة غير منطقية'; end if;
  if round_to is null or round_to <= 0 then round_to := 1; end if;
  -- نحفظ الأسعار القديمة الأول عشان نقدر نرجع لها
  insert into price_backup (batch_id, product_id, old_price)
    select b, id, price from products where price > 0;
  update products
    set price = round(price * (1 + pct / 100) / round_to) * round_to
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
  update products p set price = pb.old_price
    from price_backup pb where pb.batch_id = b and pb.product_id = p.id;
  get diagnostics n = row_count;
  delete from price_backup where batch_id = b;
  return n;
end $$;

-- الدالتين للسيرفر بس (المفتاح السري)، مش متاحين للزوار
revoke all on function adjust_prices(numeric, numeric) from public, anon, authenticated;
revoke all on function undo_last_price_change() from public, anon, authenticated;
grant execute on function adjust_prices(numeric, numeric) to service_role;
grant execute on function undo_last_price_change() to service_role;

-- (اختياري، مرة واحدة) تنضيف النص القديم "| السعر 1100" من أوصاف المنتجات
-- عشان السعر القديم ميفضلش ظاهر في البحث. آمن لو اتشغّل أكتر من مرة.
update products
set description = trim(both ' |' from regexp_replace(description, '\s*السعر\s*:?\s*[0-9٠-٩.,]*', '', 'g'))
where description ~ 'السعر';
