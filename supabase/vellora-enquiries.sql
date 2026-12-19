-- =============================================================================
-- Vellora Luxury Living: enquiry storage for a shared Supabase project
-- =============================================================================
-- Run once: Supabase dashboard → SQL Editor → New query → paste this file → Run.
--
-- Safe to run again. It creates or updates only objects named "vellora" and
-- does not change anything else in the project:
--
--   vellora                              private schema, not exposed by the API
--   vellora.enquiries                    one row per enquiry from the website
--   public.vellora_submit_enquiry(...)   the only thing the website can call
--
-- The website's publishable key can call that function and nothing else here.
-- It cannot read, change or delete enquiries.
--
-- View enquiries: Table Editor → schema "vellora" → enquiries.
-- Check the set-up from the project folder: npm run check:supabase
-- =============================================================================


-- 1. Private schema ------------------------------------------------------------
-- Not listed in the API's exposed schemas, so it can't be reached with any API key.
create schema if not exists vellora;
revoke all on schema vellora from public, anon, authenticated;
comment on schema vellora is
  'Vellora Luxury Living website (velloraluxuryliving.com). Not exposed through the API.';


-- 2. Enquiries table -------------------------------------------------------------
create table if not exists vellora.enquiries (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),   -- stored in UTC (India is UTC+5:30)
  status      text not null default 'new'
              check (status in ('new', 'contacted', 'quoted', 'won', 'lost', 'spam')),
  topic       text not null default 'consultation', -- consultation or bespoke
  channel     text check (channel in ('whatsapp', 'email')),
  name        text not null,
  phone       text not null,
  email       text,
  city        text,
  project     text,                                  -- "Your project" choice on the form
  message     text not null,
  product     text,                                  -- product slug when sent from a product page
  page        text,                                  -- where the form was sent from
  notes       text                                   -- your own follow-up notes
);
comment on table vellora.enquiries is
  'Enquiries from the Vellora website. Update status and notes as you follow up.';

-- Locked down twice: row level security with no policies, and no table privileges
-- for the API roles. Only the function below (and the dashboard) can add rows.
alter table vellora.enquiries enable row level security;
revoke all on table vellora.enquiries from public, anon, authenticated;

create index if not exists enquiries_created_at_idx on vellora.enquiries (created_at desc);
create index if not exists enquiries_phone_created_at_idx on vellora.enquiries (phone, created_at desc);


-- 3. The function the website calls -------------------------------------------
-- It runs with the owner's rights (security definer), so it can add a row
-- without giving the website any access to the table itself. It checks and
-- tidies every value and filters spam before storing anything.
create or replace function public.vellora_submit_enquiry(
  p_name    text,
  p_phone   text,
  p_message text,
  p_email   text default null,
  p_city    text default null,
  p_project text default null,
  p_topic   text default null,
  p_channel text default null,
  p_product text default null,
  p_page    text default null,
  p_website text default null   -- hidden spam-trap field: people leave it empty, bots fill it in
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name    text := left(btrim(coalesce(p_name, '')), 120);
  v_phone   text := left(btrim(coalesce(p_phone, '')), 40);
  v_message text := left(btrim(coalesce(p_message, '')), 4000);
  v_email   text := nullif(left(btrim(coalesce(p_email, '')), 200), '');
  v_city    text := nullif(left(btrim(coalesce(p_city, '')), 120), '');
  v_project text := nullif(left(btrim(coalesce(p_project, '')), 120), '');
  v_topic   text := lower(btrim(coalesce(p_topic, '')));
  v_channel text := lower(btrim(coalesce(p_channel, '')));
  v_product text := lower(btrim(coalesce(p_product, '')));
  v_page    text := nullif(left(btrim(coalesce(p_page, '')), 300), '');
begin
  -- Spam bots fill in every field, including the hidden one: accept quietly, store nothing.
  if btrim(coalesce(p_website, '')) <> '' then
    return;
  end if;

  if v_name = '' or v_message = '' or length(regexp_replace(v_phone, '[^0-9]', '', 'g')) < 7 then
    raise exception 'Please include a name, a phone number and a message.';
  end if;

  -- Tidy optional values instead of rejecting the enquiry.
  if v_email is not null and v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    v_email := null;
  end if;
  if v_topic !~ '^[a-z0-9-]{1,40}$' then
    v_topic := 'consultation';
  end if;
  if v_channel not in ('whatsapp', 'email') then
    v_channel := null;
  end if;
  if v_product !~ '^[a-z0-9-]{1,120}$' then
    v_product := null;
  end if;

  -- The same enquiry again within ten minutes (a double click or a retry): keep the first.
  if exists (
    select 1 from vellora.enquiries e
    where e.phone = v_phone
      and e.message = v_message
      and e.created_at > now() - interval '10 minutes'
  ) then
    return;
  end if;

  -- At most five enquiries an hour from one phone number.
  if (select count(*) from vellora.enquiries e
      where e.phone = v_phone
        and e.created_at > now() - interval '1 hour') >= 5 then
    return;
  end if;

  -- Flood guard: if the form is being spammed, stop storing so the shared
  -- project's database can't be filled up. Visitors can still reach you on
  -- WhatsApp or by email, which do not depend on this.
  if (select count(*) from vellora.enquiries e
      where e.created_at > now() - interval '1 hour') >= 200 then
    raise exception 'Too many enquiries right now. Please try again later.';
  end if;

  insert into vellora.enquiries (topic, channel, name, phone, email, city, project, message, product, page)
  values (v_topic, v_channel, v_name, v_phone, v_email, v_city, v_project, v_message, v_product, v_page);
end;
$$;

comment on function public.vellora_submit_enquiry(text, text, text, text, text, text, text, text, text, text, text) is
  'Called by velloraluxuryliving.com to store an enquiry in vellora.enquiries. Insert only.';

-- Only the website's roles may call it.
revoke all on function public.vellora_submit_enquiry(text, text, text, text, text, text, text, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.vellora_submit_enquiry(text, text, text, text, text, text, text, text, text, text, text)
  to anon, authenticated;

-- Make the function available to the API straight away.
notify pgrst, 'reload schema';


-- =============================================================================
-- To remove everything this file created, including all stored enquiries,
-- run these two lines on their own:
--
--   drop function if exists public.vellora_submit_enquiry(text, text, text, text, text, text, text, text, text, text, text);
--   drop schema if exists vellora cascade;
-- =============================================================================
