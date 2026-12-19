-- =============================================================================
-- Vellora Luxury Living: admin access to enquiries (the website's /admin page)
-- =============================================================================
-- Run AFTER vellora-enquiries.sql, in Supabase → SQL Editor → New query → Run.
--
-- The admin signs in on /admin with Google (or a password). Their Supabase user
-- must already exist: satyamnallapu1234@gmail.com does (Google sign-in).
-- For a new admin without one: Authentication → Users → Add user.
--
-- Also add the admin page to Authentication → URL Configuration → Redirect URLs,
-- e.g. https://vellora-luxury-living.mrktkings.workers.dev/admin, or Google
-- sign-in returns to the project's default Site URL instead.
--
-- Safe to run again. It creates or updates only objects named "vellora":
--
--   vellora.admins                        who may use the admin page
--   vellora.is_admin()                    checks the signed-in user
--   public.vellora_admin_me()             "am I an admin?"
--   public.vellora_admin_enquiries(...)   list enquiries (admins only)
--   public.vellora_admin_update(...)      change status and notes (admins only)
--
-- The enquiries table stays private. The public website key still cannot read
-- it: every function checks that the caller is signed in AND on the admin list.
-- An admin is pinned by their Supabase user id, so someone signing up later with
-- the same email address cannot become an admin.
-- =============================================================================


-- 1. Admin list -------------------------------------------------------------------
create table if not exists vellora.admins (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  email     text not null,
  added_at  timestamptz not null default now()
);
comment on table vellora.admins is 'Supabase users who may open the Vellora /admin page.';
alter table vellora.admins enable row level security;
revoke all on table vellora.admins from public, anon, authenticated;


-- 2. Admin check ---------------------------------------------------------------------
create or replace function vellora.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from vellora.admins a
    join auth.users u on u.id = a.user_id
    where a.user_id = auth.uid()
      and u.email_confirmed_at is not null
  );
$$;
revoke all on function vellora.is_admin() from public, anon, authenticated;


-- 3. Functions the admin page calls -------------------------------------------------
create or replace function public.vellora_admin_me()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select vellora.is_admin();
$$;

create or replace function public.vellora_admin_enquiries(p_status text default null, p_limit int default 1000)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not vellora.is_admin() then
    raise exception 'Not authorised' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(to_jsonb(e) order by e.created_at desc)
    from (
      select *
      from vellora.enquiries
      where p_status is null or status = p_status
      order by created_at desc
      limit least(greatest(coalesce(p_limit, 1000), 1), 5000)
    ) e
  ), '[]'::jsonb);
end;
$$;

create or replace function public.vellora_admin_update(p_id bigint, p_status text, p_notes text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not vellora.is_admin() then
    raise exception 'Not authorised' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('new', 'contacted', 'quoted', 'won', 'lost', 'spam') then
    raise exception 'Unknown status';
  end if;
  update vellora.enquiries
     set status = p_status,
         notes  = nullif(left(btrim(coalesce(p_notes, '')), 4000), '')
   where id = p_id;
  if not found then
    raise exception 'Enquiry not found';
  end if;
end;
$$;

-- Signed-in users only. The functions themselves then check the admin list.
revoke all on function public.vellora_admin_me() from public, anon, authenticated;
revoke all on function public.vellora_admin_enquiries(text, int) from public, anon, authenticated;
revoke all on function public.vellora_admin_update(bigint, text, text) from public, anon, authenticated;
grant execute on function public.vellora_admin_me() to authenticated;
grant execute on function public.vellora_admin_enquiries(text, int) to authenticated;
grant execute on function public.vellora_admin_update(bigint, text, text) to authenticated;

notify pgrst, 'reload schema';


-- 4. Add the admin -------------------------------------------------------------------
-- Adds the Supabase user with this email (it must exist and be confirmed).
-- To add someone else later, run this block again with their email.
insert into vellora.admins (user_id, email)
select id, lower(email)
from auth.users
where lower(email) = 'satyamnallapu1234@gmail.com'
  and email_confirmed_at is not null
on conflict (user_id) do nothing;

-- Shows who is an admin now. An empty result means the user above doesn't exist
-- yet: create it (see the top of this file), then run this file again.
select email, added_at from vellora.admins order by added_at;


-- =============================================================================
-- Remove an admin:     delete from vellora.admins where email = '...';
-- Remove admin access entirely (enquiries are kept):
--   drop function if exists public.vellora_admin_update(bigint, text, text);
--   drop function if exists public.vellora_admin_enquiries(text, int);
--   drop function if exists public.vellora_admin_me();
--   drop function if exists vellora.is_admin();
--   drop table if exists vellora.admins;
-- =============================================================================
