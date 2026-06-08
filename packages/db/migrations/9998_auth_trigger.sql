-- 9998_auth_trigger.sql — RUN THIS IN THE SUPABASE SQL EDITOR.
-- The pooler `postgres` role cannot create triggers on the auth schema; the SQL
-- Editor runs with the privileges needed. Run AFTER 9999_rls.sql (which defines
-- public.handle_new_auth_user()). This keeps the public.users mirror in sync
-- whenever a Supabase Auth user is created.

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();
