-- Run after catalog.sql and store-settings.sql, only in the customer's project.
begin;
alter table public.mmcute_editors add column email text check (length(email)<=254);
create unique index mmcute_editor_email on public.mmcute_editors(lower(email)) where email is not null;
create table public.mmcute_owners(
 user_id uuid primary key references public.mmcute_editors(user_id) on delete restrict
);
alter table public.mmcute_owners enable row level security;
revoke all on public.mmcute_owners from public,anon,authenticated;
grant select on public.mmcute_owners to authenticated;
create policy mmcute_owner_read_own on public.mmcute_owners for select to authenticated
using (user_id=(select auth.uid()));
grant delete on public.mmcute_editors to authenticated;
grant insert on public.mmcute_editors to service_role;
create policy mmcute_owner_read_team on public.mmcute_editors for select to authenticated
using (exists(select 1 from public.mmcute_owners where user_id=(select auth.uid())));
create policy mmcute_owner_remove_assistant on public.mmcute_editors for delete to authenticated
using (user_id<>(select auth.uid()) and exists(select 1 from public.mmcute_owners where user_id=(select auth.uid())));

drop policy mmcute_category_editor_insert on public.mmcute_categories;
drop policy mmcute_category_editor_update on public.mmcute_categories;
drop policy mmcute_banner_editor_update on public.mmcute_banners;
create policy mmcute_category_owner_insert on public.mmcute_categories for insert to authenticated
with check (key ~ '^cat-[a-f0-9-]{36}$' and exists(select 1 from public.mmcute_owners where user_id=(select auth.uid())));
create policy mmcute_category_owner_update on public.mmcute_categories for update to authenticated
using (exists(select 1 from public.mmcute_owners where user_id=(select auth.uid())))
with check (exists(select 1 from public.mmcute_owners where user_id=(select auth.uid())));
create policy mmcute_banner_owner_update on public.mmcute_banners for update to authenticated
using (exists(select 1 from public.mmcute_owners where user_id=(select auth.uid())))
with check (exists(select 1 from public.mmcute_owners where user_id=(select auth.uid())));

create schema if not exists mmcute_private;
revoke all on schema mmcute_private from public,anon,authenticated;
grant usage on schema mmcute_private to authenticated;
create table mmcute_private.invite_budget(day date primary key,used integer not null check(used between 1 and 12));
revoke all on mmcute_private.invite_budget from public,anon,authenticated;
create function mmcute_private.reserve_shop_invite() returns boolean
language plpgsql security definer set search_path='' as $$
declare saved integer;
begin
 if not exists(select 1 from public.mmcute_owners where user_id=(select auth.uid())) then return false; end if;
 insert into mmcute_private.invite_budget(day,used) values ((now() at time zone 'Asia/Bangkok')::date,1)
 on conflict(day) do update set used=mmcute_private.invite_budget.used+1 where mmcute_private.invite_budget.used<12 returning used into saved;
 return saved is not null;
end;
$$;
revoke all on function mmcute_private.reserve_shop_invite() from public,anon,authenticated;
grant execute on function mmcute_private.reserve_shop_invite() to authenticated;
create function public.mmcute_reserve_shop_invite() returns boolean
language sql security invoker set search_path='' as $$select mmcute_private.reserve_shop_invite()$$;
revoke all on function public.mmcute_reserve_shop_invite() from public,anon,authenticated;
grant execute on function public.mmcute_reserve_shop_invite() to authenticated;
commit;
