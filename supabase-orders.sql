-- شغّل الكود دا مرة واحدة في Supabase: SQL Editor > New query > Run
-- بيضيف جدول الطلبات (orders) وجدول المشرفين (admin_users) اللي الكود محتاجهم.
-- آمن لو اتنفّذ أكتر من مرة: كل حاجة "if not exists".

-- ============================================================
-- 1) جدول الطلبات
-- ============================================================
create table if not exists public.orders (
  id                bigint generated always as identity primary key,
  number            text not null,
  created_at        timestamptz not null default now(),
  customer_name     text not null,
  customer_phone    text not null,
  governorate       text,
  address           text,
  notes             text,
  items             jsonb not null default '[]'::jsonb,  -- [{ id, name, qty, price }]
  subtotal          numeric not null default 0,          -- إجمالي المنتجات
  shipping          numeric not null default 0,             -- 0 + shipping_pending = لسه بيتحسب بعد التأكيد
  shipping_pending  boolean not null default true,
  total             numeric not null default 0,           -- subtotal + الشحن
  payment_method    text not null default 'cod',
  status            text not null default 'new',
  whatsapp_sent_at  timestamptz                          -- اتفتحت رسالة الواتساب
);

-- لو الجدول موجود بالفعل من نسخة قديمة: نضيف أي عمود ناقص
alter table public.orders add column if not exists number           text;
alter table public.orders add column if not exists customer_name    text;
alter table public.orders add column if not exists customer_phone   text;
alter table public.orders add column if not exists governorate      text;
alter table public.orders add column if not exists address          text;
alter table public.orders add column if not exists notes            text;
alter table public.orders add column if not exists items            jsonb not null default '[]'::jsonb;
alter table public.orders add column if not exists subtotal         numeric not null default 0;
alter table public.orders add column if not exists shipping         numeric;
alter table public.orders add column if not exists shipping_pending boolean not null default true;

-- لو الجدول موجود من نسخة قديمة والعمود NOT NULL (زي ما هو عنده)، بنضمن إن له default وبيقرا صح.
-- "لسه بيتحسب" بيتحدد من shipping_pending، مش من قيمة null.
alter table public.orders alter column shipping set default 0;
update public.orders set shipping = 0 where shipping is null;
alter table public.orders add column if not exists total            numeric not null default 0;
alter table public.orders add column if not exists payment_method   text not null default 'cod';
alter table public.orders add column if not exists status           text not null default 'new';
alter table public.orders add column if not exists whatsapp_sent_at timestamptz;

-- رقم الفاتورة: ALS-20261215-0001 (تسلسل، فمستحيل يتكرر حتى لو اتنين طلبوا في نفس الثانية)
create sequence if not exists public.orders_number_seq;
alter table public.orders alter column number set default (
  'ALS-'
  || to_char((now() at time zone 'Africa/Cairo'), 'YYYYMMDD')
  || '-'
  || lpad((nextval('public.orders_number_seq'))::text, 4, '0')
);

create unique index if not exists orders_number_key on public.orders (number);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status, created_at desc);

-- قيود القيم المسموحة (لو مش موجودة)
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'orders_payment_method_check') then
    alter table public.orders add constraint orders_payment_method_check
      check (payment_method in ('cod', 'instapay', 'vodafone'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'orders_status_check') then
    alter table public.orders add constraint orders_status_check
      check (status in ('new', 'confirmed', 'shipped', 'delivered', 'cancelled'));
  end if;
end $$;

-- ============================================================
-- 2) جدول المشرفين (لوحة التحكم بتقرا منه)
-- ============================================================
create table if not exists public.admin_users (
  id            uuid primary key default gen_random_uuid(),
  identifier    text not null unique,   -- إيميل بحروف صغيرة أو رقم تليفون بصيغة 01xxxxxxxxx
  name          text not null,
  role          text not null default 'editor',
  password_hash text not null,          -- scrypt$salt$hash
  active        boolean not null default true,
  created_at    timestamptz not null default now(),
  last_login_at timestamptz
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'admin_users_role_check') then
    alter table public.admin_users add constraint admin_users_role_check
      check (role in ('owner', 'editor'));
  end if;
end $$;

-- ============================================================
-- 3) الصلاحيات: السيرفر بس (service_role). مفيش قراءة للزوار خالص.
-- ============================================================
alter table public.orders      enable row level security;
alter table public.admin_users enable row level security;

revoke all on table public.orders      from public, anon, authenticated;
revoke all on table public.admin_users from public, anon, authenticated;

grant all on table public.orders      to service_role;
grant all on table public.admin_users to service_role;

grant usage, select on sequence public.orders_number_seq to service_role;
grant all on sequence public.orders_number_seq to service_role;

-- ملاحظة: مفيش أي policy على الجدولين، يعني حتى لو حد معاه المفتاح العام (اللي في المتصفح)
-- مش هيقدر يقرا الطلبات أو المشرفين. الكتابة والقراءة من السيرفر بالمفتاح السري بس.
