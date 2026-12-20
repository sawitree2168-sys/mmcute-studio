-- Optional, apply only when the shop owner has approved paid AI scanning.
begin;
create schema if not exists mmcute_private;
revoke all on schema mmcute_private from public,anon,authenticated;
grant usage on schema mmcute_private to authenticated;
create table mmcute_private.scan_budget (
  day date primary key,
  used integer not null check(used between 1 and 40)
);
revoke all on mmcute_private.scan_budget from public,anon,authenticated;
create function mmcute_private.reserve_product_scan() returns boolean
language plpgsql security definer set search_path='' as $$
declare saved integer;
begin
 if not exists(select 1 from public.mmcute_editors where user_id=(select auth.uid())) then return false; end if;
 insert into mmcute_private.scan_budget(day,used)
 values ((now() at time zone 'Asia/Bangkok')::date,1)
 on conflict(day) do update set used=mmcute_private.scan_budget.used+1 where mmcute_private.scan_budget.used<40 returning used into saved;
 return saved is not null;
end;
$$;
revoke all on function mmcute_private.reserve_product_scan() from public,anon,authenticated;
grant execute on function mmcute_private.reserve_product_scan() to authenticated;
create function public.mmcute_reserve_product_scan() returns boolean
language sql security invoker set search_path='' as $$select mmcute_private.reserve_product_scan()$$;
revoke all on function public.mmcute_reserve_product_scan() from public,anon,authenticated;
grant execute on function public.mmcute_reserve_product_scan() to authenticated;
commit;
