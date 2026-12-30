-- Store daily usage only. No manuscript, answer, vector or interview transcript.
create table private.paperpilot_inference_usage (
 bucket text primary key, used_on date not null, calls integer not null check(calls > 0)
);
alter table private.paperpilot_inference_usage enable row level security;
revoke all on private.paperpilot_inference_usage from public,anon,authenticated;
create or replace function public.reserve_paperpilot_interview()
returns boolean language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'UTC')::date;
begin
  if uid is null or coalesce(auth.jwt()->>'is_anonymous','true') <> 'false' then return false; end if;
  perform pg_advisory_xact_lock(71300301);
  delete from private.paperpilot_inference_usage where used_on < today;
  if exists(select 1 from private.paperpilot_inference_usage
    where (bucket='all' and calls>=150) or (bucket=uid::text and calls>=15))
    then return false; end if;
  insert into private.paperpilot_inference_usage as counters(bucket,used_on,calls)
  values ('all',today,1),(uid::text,today,1)
  on conflict (bucket) do update set calls=counters.calls+1;
  return true;
end $$;
revoke all on function public.reserve_paperpilot_interview() from public,anon;
grant execute on function public.reserve_paperpilot_interview() to authenticated;
