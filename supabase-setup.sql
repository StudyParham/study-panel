-- این فایل را یک بار در Supabase اجرا کن:
-- داشبورد Supabase > SQL Editor > New query > متن زیر را بچسبان > Run

create table if not exists public.panel_data (
  id integer primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.panel_data enable row level security;

-- دسترسی خواندن و نوشتن برای کلید anon (همان کلیدی که در config.js می‌گذاری)
-- توجه: هر کسی لینک سایت و این کلید را داشته باشد می‌تواند داده را ببیند و تغییر دهد.
drop policy if exists "panel anon read"   on public.panel_data;
drop policy if exists "panel anon insert" on public.panel_data;
drop policy if exists "panel anon update" on public.panel_data;

create policy "panel anon read"
  on public.panel_data for select
  to anon using (true);

create policy "panel anon insert"
  on public.panel_data for insert
  to anon with check (id = 1);

create policy "panel anon update"
  on public.panel_data for update
  to anon using (id = 1) with check (id = 1);

insert into public.panel_data (id, data)
values (1, '{}'::jsonb)
on conflict (id) do nothing;
