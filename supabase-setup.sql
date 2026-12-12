-- شغّل الكود دا مرة واحدة في Supabase: SQL Editor > New query > Run

create table if not exists products (
  id          bigint generated always as identity primary key,
  category    text not null,
  description text not null,
  price       numeric not null,
  images      text[] not null default '{}',
  created_at  timestamptz default now()   -- المنتجات القديمة بتتنقل بـ null (مفيش تاريخ حقيقي ليها)
);

alter table products enable row level security;
create policy "public read products" on products for select using (true);
-- الكتابة بتتم من السيرفر بالمفتاح السري بس، فمفيش policy للكتابة

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- صفحة العروض (للأدمن بس): منتجات مختارة مع الكمية
create table if not exists offers (
  product_id bigint primary key references products(id) on delete cascade,
  quantity   int not null default 1 check (quantity >= 1),
  created_at timestamptz default now()
);
alter table offers enable row level security;
grant all on table offers to service_role;
