create table private.pp_reviewers (
 account uuid primary key references auth.users(id) on delete cascade
);
create table private.pp_faculty (
 account uuid primary key references auth.users(id) on delete cascade,
 email text not null, institution text not null, directory text not null,
 state text not null check (state in ('pending','approved','rejected')),
 code uuid unique not null default gen_random_uuid(),
 requested timestamptz not null default now(), reviewed timestamptz,
 reviewer uuid references auth.users(id) on delete set null
);
create table private.pp_copies (
 id uuid primary key default gen_random_uuid(),
 project uuid not null references public.projects(id) on delete cascade,
 author uuid not null references auth.users(id) on delete cascade,
 recipient uuid not null references private.pp_faculty(account) on delete cascade,
 version_time timestamptz not null, shared timestamptz not null default now(),
 title text not null, abstract text, manuscript text,
 check (author<>recipient),unique(project,recipient,version_time)
);
create index pp_sent on private.pp_copies(author);
create index pp_received on private.pp_copies(recipient);
alter table private.pp_reviewers enable row level security;
alter table private.pp_faculty enable row level security;
alter table private.pp_copies enable row level security;
revoke all on private.pp_reviewers,private.pp_faculty,private.pp_copies from public,anon,authenticated;

-- A random code identifies an approved recipient. It is never a reading credential.
create function public.paperpilot_review(op text, args jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid();
 mail text;
 faculty private.pp_faculty%rowtype;
 target uuid;
 result jsonb;
 admin boolean;
begin
 select lower(email) into mail from auth.users where id=me and email_confirmed_at is not null
 and is_anonymous is false and deleted_at is null and (banned_until is null or banned_until<now());
 if mail is null then raise exception 'Confirmation required' using errcode='42501'; end if;
 select exists(select from private.pp_reviewers where account=me) into admin;
 if op='apply' then
  if mail !~ '^[^@]+@[a-z0-9.-]+[.](edu|ac[.][a-z]{2}|edu[.][a-z]{2})$'
    or coalesce(length(trim(args->>'institution')),0) not between 2 and 160
    or length(args->>'directory')>500 or coalesce(args->>'directory','') !~ '^https://[A-Za-z0-9.-]+/[^[:space:]]+$'
    then return '{"error":"eligibility"}'; end if;
  insert into private.pp_faculty as f(account,email,institution,directory,state)
  values(me,mail,trim(args->>'institution'),args->>'directory','pending')
  on conflict(account) do update set email=excluded.email,institution=excluded.institution,
    directory=excluded.directory,state='pending',requested=now(),reviewed=null,reviewer=null,code=gen_random_uuid()
    where f.state='rejected' or f.email<>excluded.email;
  if not found then return '{"error":"existing"}'; end if;
  delete from private.pp_copies where recipient=me;
 elsif op in ('approve','reject') and admin then
  target:=(args->>'account')::uuid;
  update private.pp_faculty f set state=case when op='approve' then 'approved' else 'rejected' end,
   reviewed=now(),reviewer=me
  where account=target and account<>me and code=(args->>'ticket')::uuid
   and (state='pending' or (op='reject' and state='approved'))
   and exists(select from auth.users u where u.id=f.account and lower(u.email)=f.email and u.email_confirmed_at is not null);
  if not found then return '{"error":"unavailable"}'; end if;
  if op='reject' then delete from private.pp_copies where recipient=target; end if;
 elsif op in ('lookup','share') then
  select f.* into faculty from private.pp_faculty f join auth.users u on u.id=f.account
   where f.code=(args->>'code')::uuid and f.account<>me and state='approved' and lower(u.email)=f.email
   and u.email_confirmed_at is not null and u.deleted_at is null and (u.banned_until is null or u.banned_until<now()) for update of f;
  if not found then return '{"error":"unavailable"}'; end if;
  if op='lookup' then return jsonb_build_object('email',faculty.email,'institution',faculty.institution); end if;
  perform pg_advisory_xact_lock(hashtext(me::text));
  if (select count(*) from private.pp_copies where author=me)>=10 then return '{"error":"limit"}'; end if;
  insert into private.pp_copies(project,author,recipient,version_time,title,abstract,manuscript)
   select id,me,faculty.account,updated_at,title,abstract,full_text from public.projects
   where user_id=me and id=(args->>'project')::uuid and updated_at=(args->>'version')::timestamptz
    and length(title)<=300 and coalesce(length(abstract),0)<=200000 and coalesce(length(full_text),0)<=2000000
   on conflict do nothing;
  if not found then return '{"error":"stale"}'; end if;
 elsif op='revoke' then
  delete from private.pp_copies where id=(args->>'id')::uuid and author=me;
  if not found then return '{"error":"unavailable"}'; end if;
 elsif op='open' then
  select jsonb_build_object('title',c.title,'abstract',c.abstract,'manuscript',c.manuscript,'version',c.version_time)
  into result from private.pp_copies c join private.pp_faculty f on f.account=c.recipient
  where c.id=(args->>'id')::uuid and c.recipient=me and f.state='approved' and f.email=mail;
  return coalesce(result,'{"error":"unavailable"}'::jsonb);
 elsif op<>'list' or op is null then raise exception 'Denied' using errcode='42501';
 end if;
 select * into faculty from private.pp_faculty where account=me and email=mail;
 return jsonb_build_object(
  'state',coalesce(faculty.state,'none'),'code',case when faculty.state='approved' then faculty.code end,
  'projects',coalesce((select jsonb_agg(x) from (select id,title,updated_at as version from public.projects where user_id=me order by updated_at desc limit 100)x),'[]'),
  'sent',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'title',c.title,'version',c.version_time,'email',f.email) order by c.shared desc) from private.pp_copies c join private.pp_faculty f on f.account=c.recipient where c.author=me),'[]'),
  'received',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'title',c.title,'version',c.version_time) order by c.shared desc) from private.pp_copies c where c.recipient=me and faculty.state='approved'),'[]'),
  'queue',case when admin then coalesce((select jsonb_agg(x) from (select account,email,institution,directory,state,code as ticket from private.pp_faculty where account<>me and state in ('pending','approved') order by requested desc)x),'[]') end);
end $$;
revoke all on function public.paperpilot_review(text,jsonb) from public,anon;
grant execute on function public.paperpilot_review(text,jsonb) to authenticated;
