-- Supplementary role simulation, NOT genuine browser/account acceptance.
-- Run as an administrator in one transaction. Every temporary mutation rolls back.
begin;
select set_config('fp.test_owner',(select owner_user_id::text from public.fp_shared_collections order by created_at limit 1),true);
select set_config('fp.test_other',(select id::text from auth.users where id::text<>current_setting('fp.test_owner') order by created_at limit 1),true);
select set_config('fp.test_collection',(select id::text from public.fp_shared_collections where owner_user_id::text=current_setting('fp.test_owner') order by created_at limit 1),true);
select set_config('request.jwt.claim.sub',current_setting('fp.test_other'),true);
set local role authenticated;
do $$ declare n integer; begin
 if current_setting('fp.test_other','true') is null then raise exception 'A second existing test identity is required'; end if;
 select count(*) into n from public.fp_user_entries where user_id::text=current_setting('fp.test_owner');
 if n<>0 then raise exception 'Outsider read exposed owner feedback'; end if;
 update public.fp_user_entries set thoughts='Forbidden test write' where user_id::text=current_setting('fp.test_owner');
 get diagnostics n=row_count;if n<>0 then raise exception 'Outsider update changed owner feedback'; end if;
end $$;
reset role;
insert into public.fp_shared_members(collection_id,user_id,role,display_name)
values(current_setting('fp.test_collection')::uuid,current_setting('fp.test_other')::uuid,'viewer','Rollback-only acceptance fixture');
set local role authenticated;
do $$ declare n integer; first_id text; second_id text; begin
 select count(*) into n from public.fp_user_entries where user_id::text=current_setting('fp.test_owner');
 if n=0 then raise exception 'Co-member cannot read owner feedback'; end if;
 update public.fp_user_entries set thoughts='Forbidden member write' where user_id::text=current_setting('fp.test_owner');
 get diagnostics n=row_count;if n<>0 then raise exception 'Co-member updated another account'; end if;
 begin
  insert into public.fp_user_entries(user_id,title_id,watch_state) values(current_setting('fp.test_owner')::uuid,'wikidata-Q22972803','watched');
  raise exception 'Cross-account INSERT was allowed';
 exception when insufficient_privilege then null; end;
 first_id:=public.fp_add_wikidata_title(p_entity_id=>'Q22972803',p_title=>'The Wailing',p_year=>2016,p_media_type=>'Film',p_country=>'',p_language=>'',p_original_title=>'',p_creator=>'',p_cast=>'',p_runtime=>'',p_genres=>'',p_description=>'');
 update public.fp_user_entries set watch_state='watched',personal_rating=8,thoughts='Rollback-only verdict' where user_id=auth.uid() and title_id=first_id;
 second_id:=public.fp_add_wikidata_title(p_entity_id=>'Q22972803',p_title=>'The Wailing',p_year=>2016,p_media_type=>'Film',p_country=>'',p_language=>'',p_original_title=>'',p_creator=>'',p_cast=>'',p_runtime=>'',p_genres=>'',p_description=>'');
 if first_id<>second_id or first_id<>'wikidata-Q22972803' then raise exception 'Import changed stable identity'; end if;
 select count(*) into n from public.fp_user_entries where user_id=auth.uid() and title_id=first_id and watch_state='watched' and personal_rating=8 and thoughts='Rollback-only verdict';
 if n<>1 then raise exception 'Repeated import overwrote verdict or duplicated entry'; end if;
end $$;
reset role;
delete from public.fp_shared_members where collection_id=current_setting('fp.test_collection')::uuid and user_id=current_setting('fp.test_other')::uuid;
set local role authenticated;
do $$ declare n integer; begin
 select count(*) into n from public.fp_user_entries where user_id::text=current_setting('fp.test_owner');
 if n<>0 then raise exception 'Removed membership retained owner visibility'; end if;
end $$;
reset role;
select 'PASS: outsider denied, member read allowed, other-user writes denied, repeated import preserves verdict, removal revokes read; all mutations rolled back' as role_simulation;
rollback;
