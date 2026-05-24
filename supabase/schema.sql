create extension if not exists pgcrypto;

create table if not exists public.analyses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid references auth.users(id) on delete set null,
  input_text text not null,
  source_label text,
  result jsonb not null
);

alter table public.analyses
add column if not exists user_id uuid references auth.users(id) on delete set null;

alter table public.analyses enable row level security;

drop policy if exists "server can insert analyses" on public.analyses;
create policy "server can insert analyses"
on public.analyses
for insert
to service_role
with check (true);

drop policy if exists "server can read analyses" on public.analyses;
create policy "server can read analyses"
on public.analyses
for select
to service_role
using (true);

drop policy if exists "users can read their own analyses" on public.analyses;
create policy "users can read their own analyses"
on public.analyses
for select
to authenticated
using (auth.uid() = user_id);

create index if not exists analyses_created_at_idx
on public.analyses (created_at desc);

create index if not exists analyses_user_id_created_at_idx
on public.analyses (user_id, created_at desc);
