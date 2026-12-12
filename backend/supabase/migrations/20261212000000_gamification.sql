-- ═══════════════════════════════════════════════════════════════════════════
-- SiagaAI — Community verification, points & leaderboard (gamification).
--
-- Principles
--  • Server-authoritative: points are DERIVED in SQL from verified data; there is no
--    "points" column a client could write to.
--  • Points only for reports that are verified as accurate:
--      - community consensus: ≥ 3 distinct OTHER users confirm (and confirms ≥ 2× disputes), or
--      - a moderator (e.g. BPBD officer, profiles.role = 'moderator') verifies it.
--    Reports disputed by ≥ 3 users (disputes > confirms) are rejected and cost points.
--  • One vote per user per report, never on your own report, voting window 72 h.
--  • Anti-spam: max 10 reports per user per 24 h; new rows are forced to a clean state.
--  • Privacy: leaderboards expose a shortened display name only — never user ids or e-mails.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── Columns ────────────────────────────────────────────────────────────────
alter table public.profiles
  add column if not exists role text not null default 'citizen';
do $$ begin
  alter table public.profiles add constraint profiles_role_check check (role in ('citizen', 'moderator'));
exception when duplicate_object then null;
end $$;

-- Sample/demo rows are flagged so the UI can label them and partner exports can exclude them.
alter table public.profiles add column if not exists is_sample boolean not null default false;
alter table public.community_reports add column if not exists is_sample boolean not null default false;
alter table public.community_reports add column if not exists disputes integer not null default 0;
alter table public.community_reports add column if not exists resolved_at timestamptz;
alter table public.community_reports add column if not exists resolved_by text;
do $$ begin
  alter table public.community_reports
    add constraint community_reports_resolved_by_check check (resolved_by in ('community', 'moderator'));
exception when duplicate_object then null;
end $$;
create index if not exists community_reports_resolved_idx
  on public.community_reports (verification_status, resolved_at);
create index if not exists community_reports_user_idx on public.community_reports (user_id, created_at desc);

-- ── Votes (one per user per report) ────────────────────────────────────────
create table if not exists public.report_votes (
  report_id uuid not null references public.community_reports (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  vote text not null check (vote in ('confirm', 'dispute')),
  created_at timestamptz not null default now(),
  primary key (report_id, user_id)
);
create index if not exists report_votes_user_idx on public.report_votes (user_id);
alter table public.report_votes enable row level security;
-- Users may read their own votes (to show which reports they already voted on).
-- There are NO insert/update/delete policies: votes are written only through vote_report().
drop policy if exists "report_votes_read_own" on public.report_votes;
create policy "report_votes_read_own" on public.report_votes for select to authenticated
  using (auth.uid() = user_id);

-- ── New reports always start clean; rate limit ─────────────────────────────
create or replace function public.community_reports_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.verification_status := 'unverified';
  new.confirmations := 0;
  new.disputes := 0;
  new.resolved_at := null;
  new.resolved_by := null;
  new.is_sample := false;
  new.created_at := now();
  if (select count(*) from public.community_reports
      where user_id = new.user_id and created_at > now() - interval '24 hours') >= 10 then
    raise exception 'rate_limited: maximum 10 reports per 24 hours' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists community_reports_before_insert on public.community_reports;
create trigger community_reports_before_insert before insert on public.community_reports
  for each row execute function public.community_reports_before_insert();

-- ── Voting ─────────────────────────────────────────────────────────────────
create or replace function public.vote_report(p_report uuid, p_vote text)
returns table (status verification_status, confirmations integer, disputes integer)
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  r public.community_reports%rowtype;
  c integer;
  d integer;
begin
  if uid is null then raise exception 'auth_required' using errcode = '42501'; end if;
  if p_vote not in ('confirm', 'dispute') then raise exception 'invalid_vote' using errcode = '22023'; end if;

  select * into r from public.community_reports where id = p_report for update;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if r.user_id = uid then raise exception 'own_report' using errcode = '42501'; end if;

  -- Resolved or older than 72 h: voting is closed, return the current state unchanged.
  if r.verification_status <> 'unverified' or r.created_at < now() - interval '72 hours' then
    return query select r.verification_status, r.confirmations, r.disputes;
    return;
  end if;

  insert into public.report_votes (report_id, user_id, vote) values (p_report, uid, p_vote)
  on conflict (report_id, user_id) do update set vote = excluded.vote, created_at = now();

  select count(*) filter (where v.vote = 'confirm'), count(*) filter (where v.vote = 'dispute')
    into c, d from public.report_votes v where v.report_id = p_report;

  update public.community_reports cr set
    confirmations = c,
    disputes = d,
    verification_status = case
      when c >= 3 and c >= 2 * d then 'confirmed'::verification_status
      when d >= 3 and d > c then 'rejected'::verification_status
      else 'unverified'::verification_status end,
    resolved_at = case when (c >= 3 and c >= 2 * d) or (d >= 3 and d > c) then now() end,
    resolved_by = case when (c >= 3 and c >= 2 * d) or (d >= 3 and d > c) then 'community' end
  where cr.id = p_report
  returning cr.verification_status, cr.confirmations, cr.disputes into r.verification_status, r.confirmations, r.disputes;

  return query select r.verification_status, r.confirmations, r.disputes;
end $$;
revoke all on function public.vote_report(uuid, text) from public, anon;
grant execute on function public.vote_report(uuid, text) to authenticated;

-- Legacy endpoint (was spammable: unlimited increments). Now one deduplicated vote.
create or replace function public.confirm_report(report_id uuid) returns integer
language sql security definer set search_path = public as $$
  select v.confirmations from public.vote_report(report_id, 'confirm') v;
$$;
revoke all on function public.confirm_report(uuid) from public, anon;
grant execute on function public.confirm_report(uuid) to authenticated;

-- Moderators (e.g. BPBD officers) can verify or reject directly.
create or replace function public.moderate_report(p_report uuid, p_status verification_status)
returns verification_status
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.profiles where user_id = auth.uid() and role = 'moderator') then
    raise exception 'moderator_only' using errcode = '42501';
  end if;
  update public.community_reports set
    verification_status = p_status,
    resolved_at = case when p_status = 'unverified' then null else now() end,
    resolved_by = case when p_status = 'unverified' then null else 'moderator' end
  where id = p_report;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  return p_status;
end $$;
revoke all on function public.moderate_report(uuid, verification_status) from public, anon;
grant execute on function public.moderate_report(uuid, verification_status) to authenticated;

-- ── Points (derived, never stored) ─────────────────────────────────────────
-- +50 verified report · +10 photo on a verified report · +15 first reporter in the area
-- +5 accurate vote (confirmed what was verified / disputed what was rejected) · −20 rejected report
create or replace function public.points_events()
returns table (user_id uuid, kind text, points integer, at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.user_id, 'verified_report', 50, r.resolved_at
    from public.community_reports r where r.verification_status = 'confirmed'
  union all
  select r.user_id, 'photo_bonus', 10, r.resolved_at
    from public.community_reports r where r.verification_status = 'confirmed' and r.image_url is not null
  union all
  select r.user_id, 'first_reporter', 15, r.resolved_at
    from public.community_reports r
   where r.verification_status = 'confirmed'
     and not exists (
       select 1 from public.community_reports o
        where o.id <> r.id and o.user_id <> r.user_id and o.hazard_type = r.hazard_type
          and o.verification_status <> 'rejected'
          and o.created_at < r.created_at and o.created_at > r.created_at - interval '6 hours'
          and abs(o.latitude - r.latitude) < 0.05 and abs(o.longitude - r.longitude) < 0.05)
  union all
  select v.user_id, 'accurate_vote', 5, r.resolved_at
    from public.report_votes v join public.community_reports r on r.id = v.report_id
   where (r.verification_status = 'confirmed' and v.vote = 'confirm')
      or (r.verification_status = 'rejected' and v.vote = 'dispute')
  union all
  select r.user_id, 'rejected_report', -20, r.resolved_at
    from public.community_reports r where r.verification_status = 'rejected';
$$;
-- Internal: only the functions below may read raw events.
revoke all on function public.points_events() from public, anon, authenticated;

-- "Rina Kartika" → "Rina K." (privacy-preserving public name).
create or replace function public.public_name(p_user uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select case
       when split_part(trim(p.display_name), ' ', 2) <> ''
         then split_part(trim(p.display_name), ' ', 1) || ' ' || upper(left(split_part(trim(p.display_name), ' ', 2), 1)) || '.'
       else nullif(trim(p.display_name), '') end
     from public.profiles p where p.user_id = p_user),
    'Warga');
$$;
revoke all on function public.public_name(uuid) from public, anon, authenticated;

drop function if exists public.my_contribution();
drop function if exists public.leaderboard_history(integer);
drop function if exists public.leaderboard(date, integer);

-- Monthly leaderboard (month = any date inside the month; defaults to the current month).
create or replace function public.leaderboard(p_month date default null, p_limit integer default 50)
returns table (rank integer, name text, points integer, verified integer, validations integer, is_me boolean, sample boolean)
language sql stable security definer set search_path = public as $$
  with m as (select date_trunc('month', coalesce(p_month::timestamptz, now())) as start),
  agg as (
    select e.user_id,
           sum(e.points)::integer as pts,
           count(*) filter (where e.kind = 'verified_report')::integer as verified,
           count(*) filter (where e.kind = 'accurate_vote')::integer as validations
      from public.points_events() e, m
     where e.at >= m.start and e.at < m.start + interval '1 month'
     group by e.user_id
    having sum(e.points) > 0)
  select (rank() over (order by a.pts desc, a.verified desc))::integer,
         public.public_name(a.user_id), a.pts, a.verified, a.validations,
         coalesce(a.user_id = auth.uid(), false),
         coalesce(p.is_sample, false)
    from agg a left join public.profiles p on p.user_id = a.user_id
   order by a.pts desc, a.verified desc
   limit least(greatest(coalesce(p_limit, 50), 1), 100);
$$;
grant execute on function public.leaderboard(date, integer) to anon, authenticated;

-- One row per month: participants, totals and the top 3 (Hall of Fame).
create or replace function public.leaderboard_history(p_months integer default 12)
returns table (month date, participants integer, total_points integer, verified_reports integer,
               top_points integer, champion text, runner_up text, third text, my_rank integer, my_points integer,
               sample boolean)
language sql stable security definer set search_path = public as $$
  with months as (
    select (date_trunc('month', now()) - make_interval(months => g))::date as start
      from generate_series(0, least(greatest(coalesce(p_months, 12), 1), 24) - 1) g),
  per as (
    select date_trunc('month', e.at)::date as month, e.user_id,
           sum(e.points)::integer as pts,
           count(*) filter (where e.kind = 'verified_report')::integer as verified
      from public.points_events() e
     where e.at >= (select min(start) from months)
     group by 1, 2
    having sum(e.points) > 0),
  ranked as (
    select per.*, coalesce(p.is_sample, false) as is_sample,
           rank() over (partition by month order by pts desc, verified desc) as rk
      from per left join public.profiles p on p.user_id = per.user_id)
  select mo.start,
         count(r.user_id)::integer,
         coalesce(sum(r.pts), 0)::integer,
         coalesce(sum(r.verified), 0)::integer,
         coalesce(max(r.pts), 0)::integer,
         max(public.public_name(r.user_id)) filter (where r.rk = 1),
         max(public.public_name(r.user_id)) filter (where r.rk = 2),
         max(public.public_name(r.user_id)) filter (where r.rk = 3),
         max(r.rk) filter (where r.user_id = auth.uid())::integer,
         max(r.pts) filter (where r.user_id = auth.uid())::integer,
         coalesce(bool_or(r.is_sample), false)
    from months mo left join ranked r on r.month = mo.start
   group by mo.start
   order by mo.start desc;
$$;
grant execute on function public.leaderboard_history(integer) to anon, authenticated;

-- The signed-in user's own contribution summary.
create or replace function public.my_contribution()
returns table (points_total integer, points_month integer, rank_month integer, verified integer,
               pending integer, rejected integer, validations integer, photo_verified integer,
               first_reports integer, months_top3 integer, best_rank integer)
language sql stable security definer set search_path = public as $$
  with me as (select auth.uid() as id),
  ev as (select e.* from public.points_events() e, me where e.user_id = me.id),
  month_rank as (
    select l.rank from public.leaderboard(null, 100) l where l.is_me),
  hist as (select h.my_rank from public.leaderboard_history(24) h where h.my_rank is not null)
  select greatest(coalesce((select sum(points) from ev), 0), 0)::integer,
         greatest(coalesce((select sum(points) from ev where at >= date_trunc('month', now())), 0), 0)::integer,
         (select rank from month_rank),
         (select count(*) from ev where kind = 'verified_report')::integer,
         (select count(*) from public.community_reports r, me where r.user_id = me.id and r.verification_status = 'unverified')::integer,
         (select count(*) from ev where kind = 'rejected_report')::integer,
         (select count(*) from ev where kind = 'accurate_vote')::integer,
         (select count(*) from ev where kind = 'photo_bonus')::integer,
         (select count(*) from ev where kind = 'first_reporter')::integer,
         (select count(*) from hist where my_rank <= 3)::integer,
         (select min(my_rank) from hist)::integer
    from me where me.id is not null;
$$;
revoke all on function public.my_contribution() from public, anon;
grant execute on function public.my_contribution() to authenticated;
