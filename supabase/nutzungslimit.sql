-- Tageslimit fuer KI-Analysen. Kann gefahrlos mehrfach ausgefuehrt werden.
create table if not exists public.analysis_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  count integer not null default 0,
  primary key (user_id, day)
);

-- Ohne Policy: Nur der Server darf zaehlen, Nutzer koennen ihr Limit nicht zuruecksetzen.
alter table public.analysis_usage enable row level security;
revoke all on public.analysis_usage from anon, authenticated;
grant select, insert, update on public.analysis_usage to service_role;

create or replace function public.claim_analysis(p_user_id uuid, p_user_limit integer, p_total_limit integer)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_day date := (now() at time zone 'Europe/Berlin')::date;
begin
  -- Nacheinander zaehlen, damit gleichzeitige Anfragen das Limit nicht umgehen.
  perform pg_advisory_xact_lock(hashtext('slidecoach.claim_analysis'));

  if coalesce((select u.count from public.analysis_usage u where u.user_id = p_user_id and u.day = v_day), 0)
    >= p_user_limit then
    return 'user_limit';
  end if;

  if coalesce((select sum(u.count) from public.analysis_usage u where u.day = v_day), 0) >= p_total_limit then
    return 'total_limit';
  end if;

  insert into public.analysis_usage as u (user_id, day, count)
  values (p_user_id, v_day, 1)
  on conflict (user_id, day) do update set count = u.count + 1;

  return 'ok';
end;
$$;

revoke execute on function public.claim_analysis(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.claim_analysis(uuid, integer, integer) to service_role;

-- Dieselben Dateigrenzen auch direkt im Speicher.
update storage.buckets
set file_size_limit = 4194304,
    allowed_mime_types = array[
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    ]
where id = 'presentations';
