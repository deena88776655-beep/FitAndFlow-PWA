begin;

-- Fit & Flow backend foundation.
-- Creates empty tables and security policies. It does not store private
-- wellness, food journal, diary, or individual workout-history records.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table if not exists private.admin_allowlist (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table private.admin_allowlist enable row level security;
alter table private.admin_allowlist force row level security;
revoke all on table private.admin_allowlist from public, anon, authenticated;

-- SECURITY DEFINER is required because clients have no direct access to this
-- table. The migration's final checks require the function owner to have
-- BYPASSRLS (as Supabase's postgres role does), which also permits access while
-- FORCE ROW LEVEL SECURITY is enabled on admin_allowlist.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.admin_allowlist as allowed_admin
    where allowed_admin.user_id = (select auth.uid())
  );
$$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text null
    check (display_name is null or (length(btrim(display_name)) between 1 and 40)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on table public.profiles from public, anon, authenticated;
grant select (display_name, created_at, updated_at)
  on table public.profiles to authenticated;
grant update (display_name) on table public.profiles to authenticated;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;
revoke all on function public.create_profile_for_new_user()
  from public, anon, authenticated;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
revoke all on function public.set_updated_at()
  from public, anon, authenticated;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  author_id uuid null references auth.users (id) on delete set null,
  kind text not null
    check (kind in ('suggestion', 'feature_request', 'bug_report')),
  message text not null
    check (length(btrim(message)) between 1 and 3000),
  status text not null default 'new'
    check (status in ('new', 'reviewing', 'planned', 'completed', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
revoke all on table public.feedback from public, anon, authenticated;

-- Direct inserts are intentionally blocked. A later rate-limited server
-- function must validate guest and signed-in submissions before inserting.
grant select (id, kind, message, status, created_at, updated_at)
  on table public.feedback to authenticated;
grant update (status) on table public.feedback to authenticated;

drop policy if exists feedback_author_read_own on public.feedback;
create policy feedback_author_read_own on public.feedback
  for select to authenticated
  using ((select auth.uid()) = author_id);

drop policy if exists feedback_admin_read_all on public.feedback;
create policy feedback_admin_read_all on public.feedback
  for select to authenticated
  using ((select private.is_admin()));

drop policy if exists feedback_admin_update_status on public.feedback;
create policy feedback_admin_update_status on public.feedback
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop trigger if exists feedback_set_updated_at on public.feedback;
create trigger feedback_set_updated_at
  before update on public.feedback
  for each row execute function public.set_updated_at();

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title_en text not null
    check (length(btrim(title_en)) between 1 and 120),
  title_ar text not null
    check (length(btrim(title_ar)) between 1 and 120),
  body_en text not null
    check (length(btrim(body_en)) between 1 and 2000),
  body_ar text not null
    check (length(btrim(body_ar)) between 1 and 2000),
  published_at timestamptz null,
  expires_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (expires_at is null or published_at is null or expires_at > published_at)
);
-- Also handles a table created from an earlier draft that omitted this column.
alter table public.announcements
  add column if not exists updated_at timestamptz not null default now();
alter table public.announcements enable row level security;
revoke all on table public.announcements from public, anon, authenticated;
-- Column-level grants prevent exposing legacy or future account-ID columns,
-- even if someone adds them to this table later.
grant select (id, title_en, title_ar, body_en, body_ar, published_at, expires_at, created_at, updated_at)
  on table public.announcements to anon, authenticated;
grant insert (title_en, title_ar, body_en, body_ar, published_at, expires_at)
  on table public.announcements to authenticated;
grant update (title_en, title_ar, body_en, body_ar, published_at, expires_at)
  on table public.announcements to authenticated;
grant delete on table public.announcements to authenticated;

-- This table contains announcement content only; it deliberately has no
-- author/user/account identifier columns. Guests see published rows only.
drop policy if exists announcements_read_published on public.announcements;
create policy announcements_read_published on public.announcements
  for select to anon, authenticated
  using (
    published_at is not null
    and published_at <= now()
    and (expires_at is null or expires_at > now())
  );

drop policy if exists announcements_admin_read_all on public.announcements;
create policy announcements_admin_read_all on public.announcements
  for select to authenticated
  using ((select private.is_admin()));

drop policy if exists announcements_admin_insert on public.announcements;
create policy announcements_admin_insert on public.announcements
  for insert to authenticated
  with check ((select private.is_admin()));

drop policy if exists announcements_admin_update on public.announcements;
create policy announcements_admin_update on public.announcements
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists announcements_admin_delete on public.announcements;
create policy announcements_admin_delete on public.announcements
  for delete to authenticated
  using ((select private.is_admin()));

drop trigger if exists announcements_set_updated_at on public.announcements;
create trigger announcements_set_updated_at
  before update on public.announcements
  for each row execute function public.set_updated_at();

create index if not exists feedback_author_created_at_idx
  on public.feedback (author_id, created_at desc);
create index if not exists feedback_status_created_at_idx
  on public.feedback (status, created_at desc);
create index if not exists announcements_published_at_idx
  on public.announcements (published_at desc);

-- Admin-only registered-user count. Auth emails and identifiers are never
-- returned by this function.
create or replace function public.admin_registered_user_count()
returns bigint
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  return (select count(*)::bigint from auth.users);
end;
$$;
revoke all on function public.admin_registered_user_count()
  from public, anon, authenticated;
grant execute on function public.admin_registered_user_count() to authenticated;

-- Admin-only names directory. It returns only chosen display names and join
-- timestamps: no email addresses, Auth IDs, or wellness/activity records.
create or replace function public.admin_user_display_names()
returns table (display_name text, joined_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  return query
    select profile.display_name, profile.created_at
    from public.profiles as profile
    where profile.display_name is not null
    order by profile.created_at desc;
end;
$$;
revoke all on function public.admin_user_display_names()
  from public, anon, authenticated;
grant execute on function public.admin_user_display_names() to authenticated;

-- Verify the migration's security assumptions before commit. Any failure
-- aborts the transaction, leaving no partial schema or permissions behind.
do $$
declare
  admin_check_owner_bypasses_rls boolean;
  test_admin_id uuid;
  test_regular_id uuid;
  inserted_admin_rows integer;
  previous_sub text;
begin
  if not exists (
    select 1 from pg_roles
    where rolname = current_user
      and (rolsuper or rolbypassrls)
  ) then
    raise exception 'Run this migration with a Supabase SQL Editor role that can bypass RLS';
  end if;

  if not exists (
    select 1 from pg_class
    where oid = 'private.admin_allowlist'::regclass
      and relrowsecurity
      and relforcerowsecurity
  ) then
    raise exception 'admin_allowlist must have RLS and FORCE RLS enabled';
  end if;

  select role.rolsuper or role.rolbypassrls
    into admin_check_owner_bypasses_rls
  from pg_proc as function_def
  join pg_roles as role on role.oid = function_def.proowner
  where function_def.oid = 'private.is_admin()'::regprocedure;

  if admin_check_owner_bypasses_rls is distinct from true then
    raise exception 'private.is_admin() owner must bypass RLS for forced-RLS lookup';
  end if;

  -- Prove the forced-RLS helper executes in this project. With no authenticated
  -- user/JWT in the SQL Editor, it must resolve safely to false.
  if private.is_admin() is distinct from false then
    raise exception 'private.is_admin() should deny an unauthenticated SQL Editor session';
  end if;

  if not (select relrowsecurity from pg_class where oid = 'public.profiles'::regclass)
     or not (select relrowsecurity from pg_class where oid = 'public.feedback'::regclass)
     or not (select relrowsecurity from pg_class where oid = 'public.announcements'::regclass) then
    raise exception 'RLS must be enabled on every public table';
  end if;

  if has_column_privilege('anon', 'public.profiles', 'display_name', 'SELECT')
     or has_column_privilege('anon', 'public.profiles', 'display_name', 'UPDATE')
     or has_column_privilege('anon', 'public.feedback', 'message', 'SELECT')
     or has_table_privilege('anon', 'public.feedback', 'INSERT')
     or has_table_privilege('authenticated', 'public.feedback', 'INSERT') then
    raise exception 'Guest/user profile or feedback grants are broader than intended';
  end if;

  if not has_column_privilege('authenticated', 'public.profiles', 'display_name', 'SELECT')
     or not has_column_privilege('authenticated', 'public.profiles', 'display_name', 'UPDATE')
     or has_column_privilege('authenticated', 'public.profiles', 'user_id', 'UPDATE')
     or has_column_privilege('authenticated', 'public.profiles', 'user_id', 'SELECT')
     or not has_column_privilege('authenticated', 'public.feedback', 'message', 'SELECT')
     or has_column_privilege('authenticated', 'public.feedback', 'message', 'UPDATE')
     or has_column_privilege('authenticated', 'public.feedback', 'author_id', 'UPDATE')
     or has_column_privilege('authenticated', 'public.feedback', 'author_id', 'SELECT')
     or not has_column_privilege('authenticated', 'public.feedback', 'status', 'UPDATE') then
    raise exception 'Profile/feedback column permissions do not match the intended scope';
  end if;

  if not has_column_privilege('anon', 'public.announcements', 'title_en', 'SELECT')
     or has_table_privilege('anon', 'public.announcements', 'INSERT')
     or has_table_privilege('anon', 'public.announcements', 'UPDATE')
     or has_table_privilege('anon', 'public.announcements', 'DELETE') then
    raise exception 'Guest announcement permissions are broader than public content read-only';
  end if;

  -- If an older schema has account identifiers on announcements, verify none
  -- of those columns can be read through the Data API.
  if exists (
    select 1
    from information_schema.columns as column_info
    where column_info.table_schema = 'public'
      and column_info.table_name = 'announcements'
      and column_info.column_name in ('created_by', 'author_id', 'user_id', 'email')
      and has_column_privilege(
        'anon', 'public.announcements', column_info.column_name, 'SELECT'
      )
  ) then
    raise exception 'Announcement account identifiers must not be publicly readable';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
      and policyname = 'profiles_select_own' and cmd = 'SELECT'
      and 'authenticated' = any (roles)
      and qual like '%auth.uid%'
  ) or not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
      and policyname = 'profiles_update_own' and cmd = 'UPDATE'
      and 'authenticated' = any (roles)
      and qual like '%auth.uid%'
      and with_check like '%auth.uid%'
  ) then
    raise exception 'Profile RLS must restrict reads and updates to the matching Auth user';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'feedback'
      and policyname = 'feedback_admin_update_status' and cmd = 'UPDATE'
      and 'authenticated' = any (roles)
      and qual like '%is_admin%'
      and with_check like '%is_admin%'
  ) or exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'feedback'
      and cmd = 'UPDATE' and policyname <> 'feedback_admin_update_status'
  ) then
    raise exception 'Feedback updates must be restricted to the admin-only status policy';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'announcements'
      and policyname = 'announcements_read_published' and cmd = 'SELECT'
      and 'anon' = any (roles)
      and qual like '%published_at%'
      and qual like '%expires_at%'
  ) then
    raise exception 'Guest announcement policy must be limited to published, unexpired rows';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'announcements'
      and policyname = 'announcements_admin_insert' and cmd = 'INSERT'
      and 'authenticated' = any (roles)
      and with_check like '%is_admin%'
  ) or not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'announcements'
      and policyname = 'announcements_admin_update' and cmd = 'UPDATE'
      and 'authenticated' = any (roles)
      and qual like '%is_admin%'
      and with_check like '%is_admin%'
  ) or not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'announcements'
      and policyname = 'announcements_admin_delete' and cmd = 'DELETE'
      and 'authenticated' = any (roles)
      and qual like '%is_admin%'
  ) then
    raise exception 'Announcement writes must require the admin check';
  end if;

  if has_function_privilege('anon', 'public.admin_registered_user_count()', 'EXECUTE')
     or has_function_privilege('anon', 'public.admin_user_display_names()', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.admin_registered_user_count()', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.admin_user_display_names()', 'EXECUTE') then
    raise exception 'Admin RPC execution grants do not match the intended roles';
  end if;

  -- Run each admin RPC with no authenticated admin identity. Both must deny.
  begin
    perform public.admin_registered_user_count();
    raise exception 'Registered-user count unexpectedly allowed a non-admin';
  exception when insufficient_privilege then
    null;
  end;

  begin
    perform * from public.admin_user_display_names();
    raise exception 'Display-name directory unexpectedly allowed a non-admin';
  exception when insufficient_privilege then
    null;
  end;

  -- Exercise both admin and regular-user authorization branches when at least
  -- one real Auth account exists. The temporary allowlist row and claim change
  -- are confined to this transaction and removed before COMMIT.
  select auth_user.id into test_admin_id
  from auth.users as auth_user
  order by auth_user.created_at
  limit 1;

  if test_admin_id is not null then
    previous_sub := current_setting('request.jwt.claim.sub', true);
    insert into private.admin_allowlist (user_id)
      values (test_admin_id)
      on conflict (user_id) do nothing;
    get diagnostics inserted_admin_rows = row_count;

    perform set_config('request.jwt.claim.sub', test_admin_id::text, true);
    if private.is_admin() is distinct from true then
      raise exception 'Admin check failed for an allowlisted test identity';
    end if;
    perform public.admin_registered_user_count();
    perform * from public.admin_user_display_names();

    loop
      test_regular_id := gen_random_uuid();
      exit when not exists (
        select 1 from private.admin_allowlist where user_id = test_regular_id
      );
    end loop;

    perform set_config('request.jwt.claim.sub', test_regular_id::text, true);
    if private.is_admin() is distinct from false then
      raise exception 'Regular-user check unexpectedly granted admin access';
    end if;
    begin
      perform public.admin_registered_user_count();
      raise exception 'Registered-user count unexpectedly allowed a regular user';
    exception when insufficient_privilege then
      null;
    end;
    begin
      perform * from public.admin_user_display_names();
      raise exception 'Display-name directory unexpectedly allowed a regular user';
    exception when insufficient_privilege then
      null;
    end;

    if inserted_admin_rows = 1 then
      delete from private.admin_allowlist where user_id = test_admin_id;
    end if;
    perform set_config('request.jwt.claim.sub', coalesce(previous_sub, ''), true);
  else
    raise notice 'No Auth users exist yet; positive admin-path tests will run after the first account is created and allowlisted.';
  end if;
end;
$$;

commit;
