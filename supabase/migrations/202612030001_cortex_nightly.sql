alter publication supabase_realtime add table public.fp_research_runs;
alter table public.fp_cortex_state alter column weights set default '{"psych":0.3333333333333333,"twist":0.3333333333333333,"dark":0.3333333333333333}'::jsonb;
alter table public.fp_shared_cortex_optins alter column weights set default '{"psych":0.3333333333333333,"twist":0.3333333333333333,"dark":0.3333333333333333}'::jsonb;
update public.fp_cortex_state c set
 weights=case when weights='{"psych":0.4,"twist":0.35,"dark":0.25}'::jsonb and rated_sample_size<5 then '{"psych":0.3333333333333333,"twist":0.3333333333333333,"dark":0.3333333333333333}'::jsonb else weights end,
 rated_sample_size=(select count(*) from public.fp_user_entries e where e.user_id=c.user_id and e.watch_state='watched' and e.personal_rating is not null);
