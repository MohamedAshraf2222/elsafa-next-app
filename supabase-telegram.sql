-- شغّل الكود دا مرة واحدة في Supabase: SQL Editor > New query > Run
-- منشورات قنوات تليجرام اللي مستنية موافقتك قبل ما تنزل على الموقع
create table if not exists tg_posts (
  id             bigint generated always as identity primary key,
  chat_id        bigint not null,              -- رقم القناة
  message_id     bigint not null,              -- رقم الرسالة في القناة
  media_group_id text,                         -- لو البوست ألبوم صور: كل الصور ليها نفس الرقم
  file_id        text not null,                -- معرّف الصورة عند تليجرام
  caption        text,                         -- النص اللي تحت الصورة (الاسم والسعر)
  channel_title  text,
  status         text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  product_id     bigint,                       -- المنتج اللي اتعمل بعد الموافقة
  posted_at      timestamptz default now(),
  unique (chat_id, message_id)                 -- يمنع تكرار نفس البوست
);

create index if not exists tg_posts_status_idx on tg_posts (status, posted_at desc);

alter table tg_posts enable row level security;
grant all on table tg_posts to service_role;
-- مفيش policy عامة: السيرفر بس هو اللي بيقرا ويكتب
