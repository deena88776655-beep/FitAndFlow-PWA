begin;

-- Feedback intake foundation. Public clients call a Supabase Edge Function;
-- that function first commits a separate rate-limit reservation, then calls
-- the validation/storage RPC below. Neither privileged RPC is exposed to
-- anon/authenticated clients. This separation prevents invalid requests or a
-- client-requested PostgREST rollback from undoing the rate-limit reservation.

-- Ensure existing Auth users have a profile row. Do not copy local names.
insert into public.profiles (user_id)
select auth_user.id
from auth.users as auth_user
on conflict (user_id) do nothing;

alter table public.feedback
  add column if not exists author_display_name text null
    check (author_display_name is null or length(btrim(author_display_name)) between 1 and 40);

-- Inbox data and status updates are available only through the existing admin
-- RLS predicate. Remove the old author-own read policy as feedback is private
-- admin inbox content, not a user-facing feedback history.
alter table public.feedback enable row level security;
alter table public.feedback force row level security;
revoke all on table public.feedback from public, anon, authenticated;
grant select (id, kind, message, status, created_at, updated_at, author_display_name)
  on table public.feedback to authenticated;
grant update (status) on table public.feedback to authenticated;

drop policy if exists feedback_author_read_own on public.feedback;
drop policy if exists feedback_admin_read_all on public.feedback;
drop policy if exists feedback_admin_update_status on public.feedback;

-- Remove any other select/update policies that could broaden inbox access.
do $$
declare
  policy_row record;
begin
  for policy_row in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'feedback'
      and cmd in ('SELECT', 'UPDATE', 'ALL')
  loop
    execute format('drop policy %I on public.feedback', policy_row.policyname);
  end loop;
end;
$$;

create policy feedback_admin_read_all on public.feedback
  for select to authenticated
  using ((select private.is_admin()));

create policy feedback_admin_update_status on public.feedback
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- Non-privileged identities have no route to feedback insertion. Edge Function
-- calls use the server-only service_role key stored in Supabase Function Secrets.
revoke insert, delete on table public.feedback from public, anon, authenticated;
revoke update (author_display_name, author_id, kind, message, created_at, updated_at)
  on table public.feedback from public, anon, authenticated;

create table if not exists private.feedback_submission_rate_limits (
  id bigint generated always as identity primary key,
  ip_hash text not null check (ip_hash ~ '^[0-9a-f]{64}$'),
  submitted_at timestamptz not null default now()
);
alter table private.feedback_submission_rate_limits enable row level security;
alter table private.feedback_submission_rate_limits force row level security;
revoke all on table private.feedback_submission_rate_limits from public, anon, authenticated;
grant usage on schema private to service_role;
create index if not exists feedback_submission_ip_time_idx
  on private.feedback_submission_rate_limits (ip_hash, submitted_at desc);

-- A service-only RPC called by the Edge Function before it parses or validates
-- the user payload. Edge code HMAC-SHA-256 hashes the trusted CF-Connecting-IP
-- value with FEEDBACK_RATE_LIMIT_SALT and sends only the 64-hex digest here.
-- Every request attempt is recorded, including malformed, honeypot, and
-- content-invalid submissions. It returns a result instead of raising for
-- ordinary rate-limit outcomes so the reservation transaction commits.
create or replace function public.reserve_feedback_submission(p_ip_hash text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  current_time_at timestamptz := statement_timestamp();
  hour_count bigint;
  day_count bigint;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Server-only operation' using errcode = '42501';
  end if;
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid rate-limit key' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_ip_hash, 782371));
  insert into private.feedback_submission_rate_limits (ip_hash, submitted_at)
  values (p_ip_hash, current_time_at);

  select count(*) filter (where submitted_at > current_time_at - interval '1 hour'),
         count(*) filter (where submitted_at > current_time_at - interval '24 hours')
    into hour_count, day_count
  from private.feedback_submission_rate_limits
  where ip_hash = p_ip_hash;

  if hour_count > 5 or day_count > 15 then
    return jsonb_build_object('allowed', false, 'code', 'rate_limited');
  end if;
  return jsonb_build_object('allowed', true, 'code', 'ok');
end;
$$;
revoke all on function public.reserve_feedback_submission(text)
  from public, anon, authenticated;
grant execute on function public.reserve_feedback_submission(text) to service_role;

-- Edge Function calls this only after the separate reservation has committed.
-- The consent boolean is authoritative: a supplied name is ignored unless the
-- submitter explicitly checked the optional name-sharing control.
create or replace function public.store_feedback(
  p_kind text,
  p_message text,
  p_share_display_name boolean default false,
  p_display_name text default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  clean_message text := btrim(coalesce(p_message, ''));
  clean_name text := nullif(btrim(coalesce(p_display_name, '')), '');
  final_name text := null;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Server-only operation' using errcode = '42501';
  end if;

  if p_kind is null or p_kind not in ('suggestion', 'feature_request', 'bug_report') then
    return jsonb_build_object('ok', false, 'code', 'invalid_kind');
  end if;
  if char_length(clean_message) < 10 or char_length(clean_message) > 1500 then
    return jsonb_build_object('ok', false, 'code', 'invalid_message');
  end if;
  if clean_message ~* '[[:alnum:]._%+-]+@[[:alnum:].-]+\.[[:alpha:]]{2,}' then
    return jsonb_build_object('ok', false, 'code', 'email_not_allowed');
  end if;

  if p_share_display_name is true then
    if clean_name is null or char_length(clean_name) > 40
       or clean_name ~* '[[:alnum:]._%+-]+@[[:alnum:].-]+\.[[:alpha:]]{2,}' then
      return jsonb_build_object('ok', false, 'code', 'invalid_display_name');
    end if;
    final_name := clean_name;
  end if;

  insert into public.feedback (author_id, author_display_name, kind, message)
  values (null, final_name, p_kind, clean_message);

  return jsonb_build_object('ok', true, 'code', 'submitted');
end;
$$;
revoke all on function public.store_feedback(text, text, boolean, text)
  from public, anon, authenticated;
grant execute on function public.store_feedback(text, text, boolean, text)
  to service_role;

-- Scheduled expiry is required: request-only cleanup is not reliable when the
-- app is quiet. Supabase Cron (pg_cron) runs daily and deletes hashes older
-- than 29 days, keeping worst-case physical retention under 30 days. Job is
-- idempotently replaced on migration reruns.
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;
do $$
declare
  old_job record;
begin
  for old_job in select jobid from cron.job where jobname = 'fitflow-feedback-rate-limit-expiry'
  loop
    perform cron.unschedule(old_job.jobid);
  end loop;
  perform cron.schedule(
    'fitflow-feedback-rate-limit-expiry',
    '17 3 * * *',
    $job$delete from private.feedback_submission_rate_limits where submitted_at < now() - interval '29 days'$job$
  );
end;
$$;

-- Verify RLS, grants, policies and private function exposure before commit.
-- Any mismatch aborts the transaction instead of leaving partial permissions.
do $$
declare
  policy_count integer;
  function_is_definer boolean;
begin
  if not exists (
    select 1 from pg_class
    where oid = 'private.feedback_submission_rate_limits'::regclass
      and relrowsecurity and relforcerowsecurity
  ) then
    raise exception 'Feedback rate-limit table must have forced RLS';
  end if;

  if has_table_privilege('anon', 'public.feedback', 'INSERT')
     or has_table_privilege('authenticated', 'public.feedback', 'INSERT')
     or has_table_privilege('anon', 'public.feedback', 'SELECT')
     or has_table_privilege('anon', 'public.feedback', 'UPDATE')
     or has_table_privilege('anon', 'private.feedback_submission_rate_limits', 'SELECT')
     or has_table_privilege('authenticated', 'private.feedback_submission_rate_limits', 'SELECT')
     or has_function_privilege('anon', 'public.reserve_feedback_submission(text)', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.reserve_feedback_submission(text)', 'EXECUTE')
     or has_function_privilege('anon', 'public.store_feedback(text,text,boolean,text)', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.store_feedback(text,text,boolean,text)', 'EXECUTE') then
    raise exception 'Feedback or limiter permissions are broader than intended';
  end if;

  if not has_column_privilege('authenticated', 'public.feedback', 'status', 'UPDATE')
     or has_column_privilege('authenticated', 'public.feedback', 'message', 'UPDATE')
     or has_column_privilege('authenticated', 'public.feedback', 'author_id', 'SELECT')
     or has_column_privilege('authenticated', 'public.feedback', 'author_display_name', 'UPDATE')
     or not has_function_privilege('service_role', 'public.reserve_feedback_submission(text)', 'EXECUTE')
     or not has_function_privilege('service_role', 'public.store_feedback(text,text,boolean,text)', 'EXECUTE') then
    raise exception 'Feedback column permissions or server RPC grants are incomplete';
  end if;

  select count(*) into policy_count
  from pg_policies
  where schemaname = 'public' and tablename = 'feedback'
    and cmd in ('SELECT', 'UPDATE', 'ALL');
  if policy_count <> 2
     or not exists (
       select 1 from pg_policies
       where schemaname = 'public' and tablename = 'feedback'
         and policyname = 'feedback_admin_read_all' and cmd = 'SELECT'
         and 'authenticated' = any(roles) and qual like '%is_admin%'
     )
     or not exists (
       select 1 from pg_policies
       where schemaname = 'public' and tablename = 'feedback'
         and policyname = 'feedback_admin_update_status' and cmd = 'UPDATE'
         and 'authenticated' = any(roles) and qual like '%is_admin%'
         and with_check like '%is_admin%'
     ) then
    raise exception 'Feedback inbox reads and status updates must be admin-only';
  end if;

  select prosecdef into function_is_definer
  from pg_proc
  where oid = 'public.reserve_feedback_submission(text)'::regprocedure;
  if function_is_definer is distinct from true then
    raise exception 'Rate reservation must use its controlled definer context';
  end if;
  select prosecdef into function_is_definer
  from pg_proc
  where oid = 'public.store_feedback(text,text,boolean,text)'::regprocedure;
  if function_is_definer is distinct from true then
    raise exception 'Feedback storage must use its controlled definer context';
  end if;
end;
$$;

-- Exercise actual row filtering with a synthetic non-admin JWT identity. The
-- temporary row is deleted before commit; no real user's feedback is touched.
do $$
declare
  test_feedback_id uuid := gen_random_uuid();
begin
  insert into public.feedback (id, author_id, kind, message)
  values (test_feedback_id, null, 'suggestion', 'temporary RLS permission test');
  perform set_config('fitflow.feedback_test_id', test_feedback_id::text, true);
  perform set_config('fitflow.feedback_test_user', gen_random_uuid()::text, true);
end;
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub', current_setting('fitflow.feedback_test_user'), true);
do $$
declare
  test_feedback_id uuid := current_setting('fitflow.feedback_test_id')::uuid;
  affected_rows integer;
begin
  if exists (select 1 from public.feedback where id = test_feedback_id) then
    raise exception 'A regular user unexpectedly read a feedback inbox row';
  end if;
  update public.feedback set status = 'reviewing' where id = test_feedback_id;
  get diagnostics affected_rows = row_count;
  if affected_rows <> 0 then
    raise exception 'A regular user unexpectedly changed feedback status';
  end if;
end;
$$;
reset role;
delete from public.feedback
where id = current_setting('fitflow.feedback_test_id')::uuid;

commit;
