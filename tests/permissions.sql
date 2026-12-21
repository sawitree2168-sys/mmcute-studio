begin;
insert into auth.users(id,email) values('00000000-0000-4000-8000-000000000001','qa-catalog@example.invalid'),('00000000-0000-4000-8000-000000000002','qa-sales@example.invalid'),('00000000-0000-4000-8000-000000000003','qa-owner@example.invalid');
insert into public.shop_members(email,login_id,user_id,role) values('qa-owner@example.invalid','qa-owner','00000000-0000-4000-8000-000000000003','owner'),('qa-catalog@example.invalid','qa-catalog','00000000-0000-4000-8000-000000000001','catalog'),('qa-sales@example.invalid','qa-sales','00000000-0000-4000-8000-000000000002','sales');
-- A different account presenting a member's email must get no role.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000099","email":"qa-owner@example.invalid","role":"authenticated"}',true);
set local role authenticated;
do $$begin if shop_private.role() is not null then raise exception 'Email alone granted a role';end if;end$$;
reset role;
insert into public.shop_records(kind,id,data) values('issues','qa-private','{"title":"Private test","resolved":false}');
set local role anon;
do $$begin if exists(select 1 from public.shop_records where kind in ('sales','expenses','issues')) then raise exception 'Private data leaked';end if;end$$;
reset role;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","email":"qa-catalog@example.invalid","role":"authenticated"}',true);
set local role authenticated;
do $$begin
begin insert into public.shop_records(kind,id,data) values('sales','forbidden','{"customer":"QA","date":"2026-12-20","items":[{"title":"Test","quantity":1,"price":35}],"discount":0,"payments":[]}'::jsonb);raise exception 'Catalog role wrote sales';exception when insufficient_privilege then null;end;
begin insert into public.shop_members(email,role) values('intruder@example.invalid','owner');raise exception 'Catalog role granted owner';exception when insufficient_privilege then null;end;
end$$;
reset role;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","email":"qa-sales@example.invalid","role":"authenticated"}',true);
set local role authenticated;
insert into public.shop_records(kind,id,data) values('sales','qa-sale','{"customer":"QA","date":"2026-12-20","items":[{"title":"Test","quantity":2,"price":35}],"discount":10,"payments":[{"date":"2026-12-20","amount":20}]}');
do $$begin if not exists(select 1 from public.shop_records where id='qa-sale' and data->>'total'='60' and data->>'paid'='20') then raise exception 'Incorrect totals';end if;end$$;
update public.shop_records set data=jsonb_set(data,'{payments}','[{"date":"2026-12-20","amount":20},{"date":"2026-12-21","amount":40}]') where id='qa-sale' and version=1;
do $$begin if not exists(select 1 from public.shop_records where id='qa-sale' and data->>'paid'='60' and version=2) then raise exception 'Incorrect receipts or version';end if;end$$;
do $$begin
begin insert into public.shop_records(kind,id,data) values('sales','qa-overpaid','{"customer":"QA","date":"2026-12-20","items":[{"title":"Test","quantity":1,"price":35}],"discount":0,"payments":[{"date":"2026-12-20","amount":99}]}');raise exception 'Overpayment was accepted';exception when raise_exception then if SQLERRM='Overpayment was accepted' then raise;end if;end;
end$$;
reset role;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","email":"qa-owner@example.invalid","role":"authenticated"}',true);
set local role authenticated;
update public.shop_members set role='viewer' where login_id='qa-catalog';
do $$begin
if not exists(select 1 from public.shop_members where login_id='qa-catalog' and role='viewer') then raise exception 'Owner could not change helper role';end if;
begin update public.shop_members set user_id='00000000-0000-4000-8000-000000000003' where login_id='qa-sales';raise exception 'Owner rebound an account';exception when insufficient_privilege then null;end;
begin insert into public.shop_members(email,login_id,role) values('x@example.invalid','qa-extra','viewer');raise exception 'Browser created a member';exception when insufficient_privilege then null;end;
end$$;
reset role;
rollback;
