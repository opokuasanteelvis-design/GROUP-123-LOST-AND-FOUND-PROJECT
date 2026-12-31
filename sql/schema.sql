-- ==========================================================
-- QuadFind — Supabase (PostgreSQL) Database Schema
-- Paste this into Supabase Dashboard -> SQL Editor -> Run
-- ==========================================================

create table if not exists public.qf_users (
  email text primary key,
  name text not null,
  phone text default '',
  pw text not null,
  avatar text,
  verified boolean not null default true,
  student_verified boolean not null default false,
  student_id text default '',
  student_id_card text,
  department text default '',
  hall text default '',
  sms_alerts boolean not null default true,
  created_at bigint not null
);

create table if not exists public.qf_items (
  id text primary key,
  title text not null,
  status text not null check (status in ('Lost', 'Found', 'Returned')),
  category text not null,
  building text not null,
  location text not null,
  created_at bigint not null,
  question text default '',
  details text default '',
  photo text,
  reporter text not null,
  reporter_name text default '',
  date_seen text default '',
  time_of_day text default ''
);

create table if not exists public.qf_claims (
  id text primary key,
  item_id text not null references public.qf_items(id) on delete cascade,
  email text not null,
  claimant_name text default '',
  type text not null check (type in ('claim', 'lead')),
  answer text not null,
  status text not null default 'Pending' check (status in ('Pending', 'Approved')),
  created_at bigint not null
);

-- Enable Row Level Security with open anon policies for the student web prototype
alter table public.qf_users enable row level security;
alter table public.qf_items enable row level security;
alter table public.qf_claims enable row level security;

create policy "Allow anon read/write qf_users" on public.qf_users
  for all using (true) with check (true);

create policy "Allow anon read/write qf_items" on public.qf_items
  for all using (true) with check (true);

create policy "Allow anon read/write qf_claims" on public.qf_claims
  for all using (true) with check (true);
