-- Photo Diary schema (spec §7). Every table has RLS: owners get full access to their own rows, nobody else gets any.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table public.diaries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  subtitle text not null default '',
  theme jsonb not null,
  page_size text not null check (page_size in ('a5', 'square', 'landscape', 'pocket')),
  cover jsonb not null,
  sort_order int not null default 0,
  share_token text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index diaries_owner_idx on public.diaries (owner_id, sort_order);

create table public.pages (
  id uuid primary key default gen_random_uuid(),
  diary_id uuid not null references public.diaries on delete cascade,
  position int not null,
  background jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index pages_diary_idx on public.pages (diary_id, position);

-- double precision (not real) so fractions round-trip exactly.
create table public.page_items (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages on delete cascade,
  type text not null check (type in ('photo', 'label', 'sticker', 'tape', 'slot')),
  x double precision not null,
  y double precision not null,
  w double precision not null,
  h double precision not null,
  rotation double precision not null default 0,
  z int not null default 0,
  props jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index page_items_page_idx on public.page_items (page_id, z);

create table public.images (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  display_path text not null,
  thumb_path text not null,
  width int not null,
  height int not null,
  created_at timestamptz not null default now()
);

-- A profile row for every new user.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.diaries enable row level security;
alter table public.pages enable row level security;
alter table public.page_items enable row level security;
alter table public.images enable row level security;

create policy "own profile" on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "own diaries" on public.diaries for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy "own pages" on public.pages for all to authenticated
  using (exists (select 1 from public.diaries d where d.id = diary_id and d.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.diaries d where d.id = diary_id and d.owner_id = (select auth.uid())));

create policy "own items" on public.page_items for all to authenticated
  using (exists (
    select 1 from public.pages p join public.diaries d on d.id = p.diary_id
    where p.id = page_id and d.owner_id = (select auth.uid())))
  with check (exists (
    select 1 from public.pages p join public.diaries d on d.id = p.diary_id
    where p.id = page_id and d.owner_id = (select auth.uid())));

create policy "own images" on public.images for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

grant select, insert, update, delete on
  public.profiles, public.diaries, public.pages, public.page_items, public.images
  to authenticated;

-- Private photo bucket: owner_id/image_id/{display|thumb}.jpg
insert into storage.buckets (id, name, public) values ('photos', 'photos', false)
  on conflict (id) do nothing;

create policy "own photos" on storage.objects for all to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
