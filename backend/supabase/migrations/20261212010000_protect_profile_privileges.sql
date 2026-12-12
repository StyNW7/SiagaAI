-- ═══════════════════════════════════════════════════════════════════════════
-- SiagaAI — protect privilege columns on profiles.
-- The owner policy lets users edit their own profile, which would also let them set
-- role = 'moderator' (and then verify their own reports) or flip is_sample.
-- Only admins (service_role / postgres, e.g. the SQL editor) may change these columns.
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function public.profiles_protect_privileges() returns trigger
language plpgsql set search_path = public as $$
begin
  -- current_user is the API role for requests coming through PostgREST.
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.role := 'citizen';
      new.is_sample := false;
    else
      new.role := old.role;
      new.is_sample := old.is_sample;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists profiles_protect_privileges on public.profiles;
create trigger profiles_protect_privileges before insert or update on public.profiles
  for each row execute function public.profiles_protect_privileges();
