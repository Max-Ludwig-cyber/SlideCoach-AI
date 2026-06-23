create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  file_name text not null,
  file_path text,
  created_at timestamptz not null default now()
);

create table if not exists public.analyses (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  result jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.projects enable row level security;
alter table public.analyses enable row level security;

create policy "Users can read their own projects"
  on public.projects for select
  using (auth.uid() = user_id);

create policy "Users can read their own analyses"
  on public.analyses for select
  using (auth.uid() = user_id);

create policy "Users can insert their own projects"
  on public.projects for insert
  with check (auth.uid() = user_id);

create policy "Users can insert their own analyses"
  on public.analyses for insert
  with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public)
values ('presentations', 'presentations', false)
on conflict (id) do nothing;

create policy "Users can upload their own presentations"
  on storage.objects for insert
  with check (
    bucket_id = 'presentations'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can read their own presentations"
  on storage.objects for select
  using (
    bucket_id = 'presentations'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
