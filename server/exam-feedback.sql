create schema cecmb_feedback_private;
revoke all on schema cecmb_feedback_private from public,anon,authenticated;
grant usage on schema cecmb_feedback_private to authenticated;

create table cecmb_feedback_private.entries (
 id uuid primary key,
 author_id uuid references public.cecmb_profiles(id) on delete set null,
 program text not null,
 study_year integer not null,
 language text not null check (language in ('ro','ru')),
 subject text not null check (char_length(subject)<=120),
 advice text not null check (char_length(advice)<=1000),
 feedback text not null check (char_length(feedback)<=1500),
 public_subject text check (char_length(public_subject) between 1 and 120),
 public_advice text check (char_length(public_advice) between 1 and 1000),
 created_at timestamptz not null default now(),
 published_at timestamptz,
 check(advice<>'' or feedback<>''),
 check((public_advice is null)=(published_at is null) and (public_subject is null)=(published_at is null))
);
alter table cecmb_feedback_private.entries enable row level security;
revoke all on cecmb_feedback_private.entries from public,anon,authenticated;
create index cecmb_feedback_author_idx on cecmb_feedback_private.entries(author_id,created_at desc);
create index cecmb_feedback_new_idx on cecmb_feedback_private.entries(created_at desc,id desc);
create index cecmb_feedback_public_idx on cecmb_feedback_private.entries(language,published_at desc,id desc)
 where published_at is not null;

create function cecmb_feedback_private.request(action text,payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 caller uuid:=auth.uid();
 student public.cecmb_profiles;
 is_operator boolean;
 entry_id uuid;
 subject_text text:=btrim(coalesce(payload->>'subject',''));
 advice_text text:=btrim(coalesce(payload->>'advice',''));
 feedback_text text:=btrim(coalesce(payload->>'feedback',''));
 page_no integer:=0;
 row_limit constant integer:=20;
 entries jsonb;
begin
 select * into student from public.cecmb_profiles where id=caller and active and study_year>0;
 if not found then return jsonb_build_object('error','sign_in'); end if;
 if payload ? 'page' and payload->>'page' ~ '^[0-9]{1,4}$' then page_no:=(payload->>'page')::integer; end if;
 if action='submit' then
  if not coalesce(payload->>'id' ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$',false)
   or (advice_text='' and feedback_text='') or (advice_text<>'' and subject_text='')
   or char_length(subject_text)>120 or char_length(advice_text)>1000 or char_length(feedback_text)>1500
  then return jsonb_build_object('error','invalid'); end if;
  entry_id:=(payload->>'id')::uuid;
  perform pg_advisory_xact_lock(hashtextextended(caller::text,20261206));
  if exists(select 1 from cecmb_feedback_private.entries where id=entry_id and author_id=caller
   and subject=subject_text and advice=advice_text and feedback=feedback_text) then
   return jsonb_build_object('saved',true);
  end if;
  if (select count(*) from cecmb_feedback_private.entries where author_id=caller and created_at>=now()-interval '24 hours')>=5
  then return jsonb_build_object('error','daily_limit'); end if;
  insert into cecmb_feedback_private.entries(id,author_id,program,study_year,language,subject,advice,feedback)
  values(entry_id,caller,student.study_program,student.study_year,student.study_language,subject_text,advice_text,feedback_text)
  on conflict do nothing;
  return case when found then jsonb_build_object('saved',true) else jsonb_build_object('error','invalid') end;
 end if;
 if action='tips' then
  select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) into entries from (
   select public_subject as subject,program,study_year,public_advice from cecmb_feedback_private.entries
   where language=student.study_language and published_at is not null
   order by published_at desc,id desc limit row_limit+1 offset page_no*row_limit
  ) t;
  return jsonb_build_object('entries',entries,'more',jsonb_array_length(entries)>row_limit);
 end if;
 select exists(select 1 from public.cecmb_stats_operator where operator_id=caller and activated_at is not null)
 into is_operator;
 if action='access' then return jsonb_build_object('allowed',is_operator); end if;
 if not is_operator then return jsonb_build_object('error','access'); end if;
 if action='inbox' then
  select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) into entries from (
   select e.id,e.program,e.study_year,e.language,e.subject,e.advice,e.feedback,e.public_subject,e.public_advice,e.created_at,
    concat_ws(' ',p.first_name,p.last_name) as author
   from cecmb_feedback_private.entries e left join public.cecmb_profiles p on p.id=e.author_id
   order by e.created_at desc,e.id desc limit row_limit+1 offset page_no*row_limit
  ) t;
  return jsonb_build_object('entries',entries,'more',jsonb_array_length(entries)>row_limit);
 end if;
 if action in ('publish','unpublish') and payload->>'id' ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
  entry_id:=(payload->>'id')::uuid;
  if action='unpublish' then
   update cecmb_feedback_private.entries set public_subject=null,public_advice=null,published_at=null where id=entry_id;
  elsif char_length(advice_text) between 1 and 1000 and char_length(subject_text) between 1 and 120 then
   update cecmb_feedback_private.entries set public_subject=subject_text,public_advice=advice_text,published_at=now()
   where id=entry_id and advice<>'';
  else return jsonb_build_object('error','invalid'); end if;
  if found then return jsonb_build_object('saved',true); end if;
 end if;
 return jsonb_build_object('error','invalid');
end $$;
revoke all on function cecmb_feedback_private.request(text,jsonb) from public,anon,authenticated;
grant execute on function cecmb_feedback_private.request(text,jsonb) to authenticated;

create function public.cecmb_exam_feedback(action text,payload jsonb)
returns jsonb language sql security invoker set search_path=''
as $$ select cecmb_feedback_private.request(action,payload) $$;
revoke all on function public.cecmb_exam_feedback(text,jsonb) from public,anon,authenticated;
grant execute on function public.cecmb_exam_feedback(text,jsonb) to authenticated;
