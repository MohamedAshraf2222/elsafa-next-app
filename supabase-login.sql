-- شغّله مرة واحدة في Supabase > SQL Editor
create table if not exists public.admin_login_attempts (
  id bigint generated always as identity primary key,
  ip text not null,
  at timestamptz not null default now()
);
create index if not exists admin_login_attempts_ip_at on public.admin_login_attempts (ip, at);
-- RLS من غير أي policy = مفيش حد يقدر يقرا أو يكتب غير السيرفر (service role)
alter table public.admin_login_attempts enable row level security;
