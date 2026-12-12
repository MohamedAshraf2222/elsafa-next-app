-- شغّل الكود دا مرة واحدة في Supabase: SQL Editor > New query > Run
-- (لو شغّلت supabase-setup.sql بعد التحديث الأخير فهو موجود فيه بالفعل)

create table if not exists offers (
  product_id bigint primary key references products(id) on delete cascade,
  quantity   int not null default 1 check (quantity >= 1),
  created_at timestamptz default now()
);

alter table offers enable row level security;
grant all on table offers to service_role; -- السيرفر لازم يكون له صلاحية على الجدول
-- مفيش policy للقراءة العامة: العروض بيقراها السيرفر بالمفتاح السري للأدمن بس
