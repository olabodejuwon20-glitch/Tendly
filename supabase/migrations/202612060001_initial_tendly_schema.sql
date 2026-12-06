-- Tendly MVP Initial Schema & Row-Level Security
-- Tables: profiles, caregiver_members, children, products_cache, scan_logs, ai_messages

create extension if not exists "pgcrypto";

-- 1. Parent / Caregiver Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- 2. Caregiver / Co-Parent Access Table
create table if not exists public.caregiver_members (
  id uuid primary key default gen_random_uuid(),
  owner_parent_id uuid not null references public.profiles (id) on delete cascade,
  caregiver_email text not null,
  caregiver_user_id uuid references public.profiles (id) on delete set null,
  role text not null default 'caregiver' check (role in ('admin', 'caregiver')),
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now()
);

create unique index if not exists caregiver_members_owner_email_idx
  on public.caregiver_members (owner_parent_id, lower(caregiver_email));

alter table public.caregiver_members enable row level security;

-- Helper function to check family ownership or accepted caregiver access without recursive RLS
create or replace function public.can_access_family(owner_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    auth.uid() = owner_id
    or exists (
      select 1
      from public.caregiver_members cm
      where cm.owner_parent_id = owner_id
        and cm.caregiver_user_id = auth.uid()
        and cm.status = 'accepted'
    );
$$;

-- 3. Child Profiles (Tendly Grow Foundation)
create table if not exists public.children (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  birth_date date not null,
  allergies text[] not null default '{}',
  sensitivities text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists children_parent_id_idx on public.children (parent_id);

alter table public.children enable row level security;

-- 4. Product Cache (Open Food Facts / Open Beauty Facts)
create table if not exists public.products_cache (
  barcode text primary key,
  item_name text not null,
  brand text,
  category text not null check (category in ('food', 'product', 'material')),
  source text not null default 'openfoodfacts',
  raw_ingredients text[] not null default '{}',
  materials text[] not null default '{}',
  recycling_code text,
  nutrition_per_100g jsonb,
  warnings text[] not null default '{}',
  image_url text,
  raw_payload jsonb,
  fetched_at timestamptz not null default now()
);

alter table public.products_cache enable row level security;

-- 5. Scan Logs (Verification History)
create table if not exists public.scan_logs (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  parent_id uuid not null references public.profiles (id) on delete cascade,
  item_name text not null,
  brand text,
  category text not null check (category in ('food', 'product', 'material')),
  scan_method text not null check (scan_method in ('barcode', 'ocr_label', 'material_tag')),
  verdict text not null check (verdict in ('SAFE', 'CAUTION', 'AVOID')),
  triggered_flags jsonb not null default '[]'::jsonb,
  raw_ingredients text[] not null default '{}',
  materials text[] not null default '{}',
  recycling_code text,
  nutrition_per_100g jsonb,
  warnings text[] not null default '{}',
  prep_tips text[] not null default '{}',
  ai_summary text,
  barcode text,
  image_url text,
  created_at timestamptz not null default now()
);

create index if not exists scan_logs_child_created_idx on public.scan_logs (child_id, created_at desc);
create index if not exists scan_logs_parent_created_idx on public.scan_logs (parent_id, created_at desc);

alter table public.scan_logs enable row level security;

-- 6. AI Messages (Tendly AI Thread)
create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  scan_log_id uuid references public.scan_logs (id) on delete set null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists ai_messages_child_created_idx on public.ai_messages (child_id, created_at asc);

alter table public.ai_messages enable row level security;

-- ============================================================================
-- ROW-LEVEL SECURITY POLICIES
-- ============================================================================

-- profiles
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- caregiver_members
create policy "Family owners and invited caregivers can view invites"
  on public.caregiver_members for select
  using (
    auth.uid() = owner_parent_id
    or auth.uid() = caregiver_user_id
    or lower(caregiver_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

create policy "Parents can invite caregivers to their family"
  on public.caregiver_members for insert
  with check (auth.uid() = owner_parent_id);

create policy "Owners or matching invited users can update invite status"
  on public.caregiver_members for update
  using (
    auth.uid() = owner_parent_id
    or lower(caregiver_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
  with check (
    auth.uid() = owner_parent_id
    or (
      lower(caregiver_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and caregiver_user_id = auth.uid()
    )
  );

create policy "Parents can remove caregiver access"
  on public.caregiver_members for delete
  using (auth.uid() = owner_parent_id);

-- children
create policy "Family can view children"
  on public.children for select
  using (public.can_access_family(parent_id));

create policy "Parents can create children"
  on public.children for insert
  with check (auth.uid() = parent_id);

create policy "Parents can update children"
  on public.children for update
  using (public.can_access_family(parent_id))
  with check (public.can_access_family(parent_id));

create policy "Parents can delete own children"
  on public.children for delete
  using (auth.uid() = parent_id);

-- products_cache (readable by authenticated users; written via Edge Functions / service role)
create policy "Authenticated users can read cached products"
  on public.products_cache for select
  using (auth.role() = 'authenticated');

-- scan_logs
create policy "Family can view scan logs"
  on public.scan_logs for select
  using (
    exists (
      select 1 from public.children c
      where c.id = scan_logs.child_id
        and public.can_access_family(c.parent_id)
    )
  );

create policy "Family can insert scan logs"
  on public.scan_logs for insert
  with check (
    exists (
      select 1 from public.children c
      where c.id = scan_logs.child_id
        and public.can_access_family(c.parent_id)
    )
  );

create policy "Family can delete scan logs"
  on public.scan_logs for delete
  using (
    exists (
      select 1 from public.children c
      where c.id = scan_logs.child_id
        and public.can_access_family(c.parent_id)
    )
  );

-- ai_messages
create policy "Family can view AI messages"
  on public.ai_messages for select
  using (
    exists (
      select 1 from public.children c
      where c.id = ai_messages.child_id
        and public.can_access_family(c.parent_id)
    )
  );

create policy "Family can insert AI messages"
  on public.ai_messages for insert
  with check (
    exists (
      select 1 from public.children c
      where c.id = ai_messages.child_id
        and public.can_access_family(c.parent_id)
    )
  );

-- ============================================================================
-- AUTH TRIGGER: AUTO-PROVISION PROFILE & LINK CAREGIVER INVITES
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do update
    set full_name = excluded.full_name,
        email = excluded.email;

  update public.caregiver_members
  set caregiver_user_id = new.id,
      status = 'accepted'
  where lower(caregiver_email) = lower(new.email)
    and caregiver_user_id is null;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================================
-- STORAGE BUCKET: SCAN THUMBNAILS (PRIVATE)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('scan-thumbnails', 'scan-thumbnails', false)
on conflict (id) do nothing;

create policy "Family can view scan thumbnails"
  on storage.objects for select
  using (
    bucket_id = 'scan-thumbnails'
    and public.can_access_family(((storage.foldername(name))[1])::uuid)
  );

create policy "Family can upload scan thumbnails"
  on storage.objects for insert
  with check (
    bucket_id = 'scan-thumbnails'
    and public.can_access_family(((storage.foldername(name))[1])::uuid)
  );
