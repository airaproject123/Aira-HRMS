-- migrations/9999_rls.sql
-- The RLS backstop layer. Runs over the session pooler as the project `postgres`
-- role, so everything here lives in the PUBLIC schema (the auth schema is locked
-- down on Supabase). The single auth.users trigger lives in 9998_auth_trigger.sql
-- and must be run from the Supabase SQL Editor (elevated role).
--
-- Drizzle connects with the service role through PgBouncer and BYPASSES RLS;
-- the repository tenant_id predicate is the primary isolation layer. These
-- policies protect any path that reaches Postgres with a *user* JWT —
-- Realtime subscriptions, Storage, and direct browser Supabase SDK calls.

-- Claim helper: tenant_id surfaced from the JWT app_metadata. In public schema
-- so it can be created over the pooler; still reads the request JWT claims.
create or replace function public.tenant_id() returns uuid
language sql stable as $$
  select coalesce(
    (current_setting('request.jwt.claims', true)::jsonb -> 'app_metadata' ->> 'tenant_id')::uuid,
    '00000000-0000-0000-0000-000000000000'::uuid
  );
$$;

-- Four-policy template applied to every tenant-scoped table.
do $$
declare
  t text;
  tenant_tables text[] := array[
    'branches','users','roles','user_roles','departments','designations',
    'employees','shifts','attendance_logs','leave_types','leave_balances',
    'leave_requests','holidays','salary_components','salary_structures',
    'payroll_runs','payslips','workflows','workflow_instances','notifications',
    'documents','jobs','candidates','applications','interviews','offer_letters',
    'kpis','okr_objectives','appraisal_cycles','appraisals','feedback_360'
  ];
begin
  foreach t in array tenant_tables loop
    execute format('alter table public.%I enable row level security;', t);

    execute format('drop policy if exists %I on public.%I;', t || '_select', t);
    execute format(
      'create policy %I on public.%I for select using (tenant_id = public.tenant_id());',
      t || '_select', t);

    execute format('drop policy if exists %I on public.%I;', t || '_insert', t);
    execute format(
      'create policy %I on public.%I for insert with check (tenant_id = public.tenant_id());',
      t || '_insert', t);

    execute format('drop policy if exists %I on public.%I;', t || '_update', t);
    execute format(
      'create policy %I on public.%I for update using (tenant_id = public.tenant_id()) with check (tenant_id = public.tenant_id());',
      t || '_update', t);

    execute format('drop policy if exists %I on public.%I;', t || '_delete', t);
    execute format(
      'create policy %I on public.%I for delete using (tenant_id = public.tenant_id());',
      t || '_delete', t);
  end loop;
end $$;

-- tenants table itself: a user may only read their own tenant.
alter table public.tenants enable row level security;
drop policy if exists tenants_select on public.tenants;
create policy tenants_select on public.tenants
  for select using (id = public.tenant_id());

-- audit_logs: INSERT + SELECT only. No update/delete policy is EVER granted → immutable.
alter table public.audit_logs enable row level security;
drop policy if exists audit_insert on public.audit_logs;
create policy audit_insert on public.audit_logs
  for insert with check (tenant_id = public.tenant_id());
drop policy if exists audit_select on public.audit_logs;
create policy audit_select on public.audit_logs
  for select using (tenant_id = public.tenant_id());

-- Function used by the auth.users trigger (the trigger itself is in 9998).
create or replace function public.handle_new_auth_user() returns trigger
language plpgsql security definer as $$
begin
  insert into public.users (id, tenant_id, email, full_name, status)
  values (
    new.id,
    coalesce(new.raw_app_meta_data ->> 'tenant_id', new.raw_user_meta_data ->> 'tenant_id')::uuid,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.email),
    'active'
  ) on conflict (id) do nothing;
  return new;
end; $$;
