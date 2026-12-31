-- Kendi Booth analytics: anonymous counts, and the sign-in for /admin.
-- Everything lives in the private schema kendi_stats. The outside world can only call the five functions at the bottom.
create extension if not exists pgcrypto with schema extensions;
create schema if not exists kendi_stats;
revoke all on schema kendi_stats from public, anon, authenticated;

create table if not exists kendi_stats.events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  name text not null,
  visitor uuid not null,
  device text not null default 'Computer',
  ref text,
  country text,
  props jsonb not null default '{}'
);
create index if not exists events_at on kendi_stats.events (at);
-- one row: the admin password, and the one-time code that lets it be set
create table if not exists kendi_stats.admin (
  one boolean primary key default true check (one),
  password text,
  setup_hash text,
  setup_until timestamptz
);
create table if not exists kendi_stats.sessions (token_hash text primary key, until timestamptz not null);
create table if not exists kendi_stats.tries (at timestamptz not null default now(), ip text not null);
alter table kendi_stats.events enable row level security;
alter table kendi_stats.admin enable row level security;
alter table kendi_stats.sessions enable row level security;
alter table kendi_stats.tries enable row level security;
revoke all on all tables in schema kendi_stats from public, anon, authenticated;

create or replace function kendi_stats.hash(t text) returns text language sql immutable set search_path = '' as
$$ select encode(extensions.digest(t, 'sha256'), 'hex') $$;
create or replace function kendi_stats.header(h text) returns text language sql stable set search_path = '' as
$$ select nullif(current_setting('request.headers', true), '')::json ->> h $$;
-- at most 10 tries in 15 minutes from one address, and 100 from everywhere. People already signed in are not affected.
create or replace function kendi_stats.too_many() returns boolean language plpgsql set search_path = '' as $$
declare who text := coalesce(kendi_stats.header('cf-connecting-ip'), '?');
begin
  delete from kendi_stats.tries where at < now() - interval '15 minutes';
  insert into kendi_stats.tries (ip) values (who);
  return (select count(*) filter (where ip = who) > 10 or count(*) > 100 from kendi_stats.tries);
end $$;
create or replace function kendi_stats.new_session() returns text language plpgsql set search_path = '' as $$
declare t text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  delete from kendi_stats.sessions where until < now();
  insert into kendi_stats.sessions values (kendi_stats.hash(t), now() + interval '30 days');
  return t;
end $$;
revoke all on all functions in schema kendi_stats from public, anon, authenticated;

-- 1. the site reports something that happened. No IP address, name or photo is stored.
create or replace function public.kendi_track(p_name text, p_visitor uuid, p_device text default null, p_ref text default null, p_props jsonb default '{}')
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_name is null or p_visitor is null or p_name not in ('visit','start','blocked','strip','save','link','invite','joined') then return; end if;
  -- a ceiling, so nobody can fill the database
  if (select count(*) from kendi_stats.events where at > now() - interval '1 day') >= 20000 then return; end if;
  if random() < 0.01 then delete from kendi_stats.events where at < now() - interval '400 days'; end if;
  insert into kendi_stats.events (name, visitor, device, ref, country, props) values (
    p_name, p_visitor,
    case when p_device in ('Phone','Tablet','Computer') then p_device else 'Computer' end,
    nullif(left(p_ref, 80), ''),
    nullif(left(kendi_stats.header('cf-ipcountry'), 2), 'XX'),
    case when jsonb_typeof(p_props) = 'object' then
      (select coalesce(jsonb_object_agg(key, left(value, 40)), '{}') from jsonb_each_text(p_props)
        where key in ('page','source','layout','filter','frame','kind') and value is not null)
    else '{}' end);
end $$;

-- 2. choose the password, once, with the setup code
create or replace function public.kendi_admin_setup(p_code text, p_password text)
returns json language plpgsql security definer set search_path = '' as $$
begin
  if kendi_stats.too_many() then return json_build_object('error', 'Too many tries. Wait 15 minutes, then try again.'); end if;
  if length(coalesce(p_password, '')) < 10 then return json_build_object('error', 'Use at least 10 characters.'); end if;
  if octet_length(p_password) > 72 then return json_build_object('error', 'That password is too long.'); end if;
  update kendi_stats.admin set password = extensions.crypt(p_password, extensions.gen_salt('bf', 10)), setup_hash = null, setup_until = null
    where setup_hash = kendi_stats.hash(p_code) and setup_until > now();
  if not found then return json_build_object('error', 'This setup link was already used or has expired.'); end if;
  delete from kendi_stats.sessions where true;
  return json_build_object('token', kendi_stats.new_session());
end $$;

-- 3. sign in
create or replace function public.kendi_admin_login(p_password text)
returns json language plpgsql security definer set search_path = '' as $$
begin
  if kendi_stats.too_many() then return json_build_object('error', 'Too many tries. Wait 15 minutes, then try again.'); end if;
  if not exists (select 1 from kendi_stats.admin where password = extensions.crypt(coalesce(p_password, ''), password)) then
    return json_build_object('error', 'That password is not right.');
  end if;
  return json_build_object('token', kendi_stats.new_session());
end $$;

-- 4. sign out
create or replace function public.kendi_admin_logout(p_token text)
returns void language sql security definer set search_path = '' as
$$ delete from kendi_stats.sessions where token_hash = kendi_stats.hash(p_token) $$;

-- 5. the numbers. Days start at midnight in Manila.
create or replace function public.kendi_admin_stats(p_token text, p_days int default 7)
returns json language plpgsql security definer set search_path = '' as $$
declare
  tz constant text := 'Asia/Manila';
  n int := least(greatest(coalesce(p_days, 7), 1), 365);
  today date := (now() at time zone tz)::date;
  since timestamptz := (today - (n - 1))::timestamp at time zone tz;
  -- the same stretch of time just before, up to the same hour, so a half-finished day compares fairly
  prev timestamptz := since - make_interval(days => n);
  prev_end timestamptz := now() - make_interval(days => n);
begin
  if not exists (select 1 from kendi_stats.sessions where token_hash = kendi_stats.hash(p_token) and until > now()) then
    return json_build_object('error', 'signed out');
  end if;
  return (
    with e as materialized (select *, (at at time zone tz) as t from kendi_stats.events where at >= since),
    p as materialized (select * from kendi_stats.events where at >= prev and at < prev_end),
    groups as (
      select 'ref' as g, coalesce(ref, 'Direct or unknown') as k, visitor::text as u from e where name = 'visit'
      union all select 'device', device, visitor::text from e where name = 'visit'
      union all select 'country', coalesce(country, '?'), visitor::text from e where name = 'visit'
      union all select 'page', coalesce(props->>'page', 'Home'), visitor::text from e where name = 'visit'
      union all select q.key, q.value, e.id::text from e, jsonb_each_text(e.props) q where e.name = 'strip' and q.key in ('source','layout','filter')
      union all select q.key, q.value, e.id::text from e, jsonb_each_text(e.props) q where e.name = 'save' and q.key in ('kind','frame')
    ),
    ranked as (select g, k, count(distinct u) as c, row_number() over (partition by g order by count(distinct u) desc, k) as r from groups group by g, k)
    select json_build_object(
      'days', n, 'today', today,
      'first', (select min(at) from kendi_stats.events),
      'now', (select json_build_object('visitors', count(distinct visitor) filter (where name = 'visit'), 'visits', count(*) filter (where name = 'visit')) from e),
      'before', (select json_build_object('visitors', count(distinct visitor) filter (where name = 'visit'), 'visits', count(*) filter (where name = 'visit')) from p),
      'events', (select coalesce(json_object_agg(name, c), '{}') from (select name, count(*) c from e group by name) x),
      'events_before', (select coalesce(json_object_agg(name, c), '{}') from (select name, count(*) c from p group by name) x),
      'people', (select coalesce(json_object_agg(name, c), '{}') from (select name, count(distinct visitor) c from e group by name) x),
      'daily', (select json_agg(json_build_object('d', d::date, 'visitors', coalesce(v, 0), 'strips', coalesce(s, 0)) order by d)
        from generate_series(today - (n - 1), today, interval '1 day') d
        left join (select t::date td, count(distinct visitor) filter (where name = 'visit') v, count(*) filter (where name = 'strip') s from e group by 1) x on td = d::date),
      'hours', (select json_agg(coalesce(c, 0) order by h) from generate_series(0, 23) h
        left join (select extract(hour from t)::int eh, count(*) c from e where name = 'visit' group by 1) x on eh = h),
      'top', (select coalesce(json_object_agg(g, rows), '{}') from (select g, json_agg(json_build_array(k, c) order by r) as rows from ranked where r <= 8 group by g) x)
    ));
end $$;

revoke all on function public.kendi_track(text, uuid, text, text, jsonb), public.kendi_admin_setup(text, text), public.kendi_admin_login(text), public.kendi_admin_logout(text), public.kendi_admin_stats(text, int) from public;
grant execute on function public.kendi_track(text, uuid, text, text, jsonb), public.kendi_admin_setup(text, text), public.kendi_admin_login(text), public.kendi_admin_logout(text), public.kendi_admin_stats(text, int) to anon, authenticated;

notify pgrst, 'reload schema';
