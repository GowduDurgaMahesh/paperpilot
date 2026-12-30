begin;
do $$
declare
 a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); r uuid:=gen_random_uuid();
 p uuid; v timestamptz; x jsonb; params jsonb; token text; copy_id text;
begin
 insert into auth.users(id,email,email_confirmed_at,is_anonymous,raw_user_meta_data)
 select n,n::text||'@fictional.example.edu',now(),false,'{}'::jsonb from unnest(array[a,b,r]) n;
 insert into private.pp_reviewers values (r);
 insert into public.projects(user_id,title,abstract,full_text) values(a,'Fictional','Test','First version') returning id,updated_at into p,v;
 if has_table_privilege('authenticated','private.pp_copies','SELECT') or has_function_privilege('anon','public.paperpilot_review(text,jsonb)','EXECUTE') then raise exception 'unexpected access'; end if;
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',b::text,true);
 x:=public.paperpilot_review('apply','{"institution":"Fictional University","directory":"https://fictional.example.edu/staff/test"}');
 if x->>'state' is distinct from 'pending' then raise exception 'apply failed'; end if;
 begin
  perform public.paperpilot_review('approve',jsonb_build_object('account',b));
  raise exception 'self approval';
 exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',r::text,true);
 select j->>'ticket' into token from jsonb_array_elements(public.paperpilot_review('list')->'queue') j where j->>'account'=b::text;
 params:=jsonb_build_object('account',b,'ticket',token);
 perform public.paperpilot_review('approve',params);
 perform set_config('request.jwt.claim.sub',a::text,true);
 if public.paperpilot_review('list')->'queue' is distinct from 'null'::jsonb then raise exception 'queue exposed'; end if;
 if public.paperpilot_review('share',jsonb_build_object('code',token,'project',p,'version',v-interval '1 second'))->>'error' is distinct from 'stale' then raise exception 'stale version'; end if;
 x:=public.paperpilot_review('share',jsonb_build_object('code',token,'project',p,'version',v));
 copy_id:=x->'sent'->0->>'id';
 if copy_id is null then raise exception 'share failed'; end if;
 update public.projects set full_text='Later version' where id=p;
 perform set_config('request.jwt.claim.sub',r::text,true);
 if public.paperpilot_review('open',jsonb_build_object('id',copy_id))->>'error' is null then raise exception 'admin read'; end if;
 perform set_config('request.jwt.claim.sub',b::text,true);
 if public.paperpilot_review('open',jsonb_build_object('id',copy_id))->>'manuscript' is distinct from 'First version' then raise exception 'snapshot changed'; end if;
 if public.paperpilot_review('revoke',jsonb_build_object('id',copy_id))->>'error' is null then raise exception 'unauthorized revoke';end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform public.paperpilot_review('revoke',jsonb_build_object('id',copy_id));
 perform set_config('request.jwt.claim.sub',b::text,true);
 if public.paperpilot_review('open',jsonb_build_object('id',copy_id))->>'error' is null then raise exception 'revoked read'; end if;
end $$;
select 'passed' as verification;
rollback;
