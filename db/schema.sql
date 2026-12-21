create schema if not exists shop_private;
revoke all on schema shop_private from public;
create table public.shop_members(email text primary key check(email=lower(email)),role text not null check(role in ('owner','catalog','sales','viewer')),active boolean not null default true);
create table public.shop_records(kind text not null check(kind in ('products','categories','settings','sales','expenses','promotions','issues')), id text not null, data jsonb not null check(jsonb_typeof(data)='object'),version integer not null default 1,updated_at timestamptz not null default now(),primary key(kind,id));
create table public.shop_audit(id bigint generated always as identity primary key,actor uuid,kind text,record_id text,operation text,created_at timestamptz default now());
alter table public.shop_members enable row level security;
alter table public.shop_records enable row level security;
alter table public.shop_audit enable row level security;
create function shop_private.role() returns text language sql stable security definer set search_path='' as $$select role from public.shop_members where email=lower(auth.jwt()->>'email') and active and auth.uid() is not null and not coalesce((auth.jwt()->>'is_anonymous')::boolean,false)$$;
grant usage on schema shop_private to authenticated;
grant execute on function shop_private.role() to authenticated;
create policy members_read on public.shop_members for select to authenticated using (shop_private.role()='owner' or email=lower(auth.jwt()->>'email'));
create policy members_insert on public.shop_members for insert to authenticated with check(shop_private.role()='owner' and role<>'owner');
create policy members_update on public.shop_members for update to authenticated using(shop_private.role()='owner' and role<>'owner') with check(shop_private.role()='owner' and role<>'owner');
create policy public_catalog on public.shop_records for select to anon,authenticated using (kind in ('products','categories','promotions') and coalesce((data->>'active')::boolean,false) or kind='settings');
create policy staff_records on public.shop_records for select to authenticated using (shop_private.role()='owner' or shop_private.role()='viewer' or shop_private.role()='catalog' and kind in ('products','categories','settings','promotions','issues') or shop_private.role()='sales' and kind in ('sales','expenses','products','categories','settings','promotions','issues'));
create policy staff_insert on public.shop_records for insert to authenticated with check (shop_private.role()='owner' or shop_private.role()='catalog' and kind in ('products','categories','promotions','issues') or shop_private.role()='sales' and kind in ('sales','expenses','issues'));
create policy staff_update on public.shop_records for update to authenticated using(shop_private.role()='owner' or shop_private.role()='catalog' and kind in ('products','categories','promotions','issues') or shop_private.role()='sales' and kind in ('sales','expenses','issues')) with check(shop_private.role()='owner' or shop_private.role()='catalog' and kind in ('products','categories','promotions','issues') or shop_private.role()='sales' and kind in ('sales','expenses','issues'));
create policy audit_read on public.shop_audit for select to authenticated using(shop_private.role()='owner');
grant select,insert,update on public.shop_members,public.shop_records to authenticated;
grant select on public.shop_records to anon;
grant select on public.shop_audit to authenticated;
create function shop_private.validate_record() returns trigger language plpgsql set search_path='' as $$
declare x jsonb; total numeric:=0; paid numeric:=0;
begin
if TG_OP='UPDATE' then new.version:=old.version+1; end if;
new.updated_at:=now();
if new.kind='products' then
 if coalesce(new.data->>'title','')='' or coalesce(new.data->>'code','')='' or (new.data->>'price')::numeric < 0 then raise exception 'Invalid product';end if;
 if exists(select 1 from public.shop_records where kind='products' and id<>new.id and lower(data->>'code')=lower(new.data->>'code')) then raise exception 'Duplicate product code';end if;
end if;
if new.kind='sales' then
 if coalesce(new.data->>'customer','')='' or coalesce(new.data->>'date','')='' or jsonb_array_length(new.data->'items')=0 then raise exception 'Customer, date and items required';end if;
 perform (new.data->>'date')::date;
 for x in select * from jsonb_array_elements(new.data->'items') loop
 if jsonb_typeof(x->'quantity') is distinct from 'number' or jsonb_typeof(x->'price') is distinct from 'number' or (x->>'quantity')::numeric <=0 or (x->>'quantity')::numeric<>trunc((x->>'quantity')::numeric) or (x->>'price')::numeric <0 or x->>'title' is null then raise exception 'Invalid sale item';end if;
 total:=total+(x->>'quantity')::numeric*(x->>'price')::numeric;
 end loop;
 if coalesce((new.data->>'discount')::numeric,0)<0 or coalesce((new.data->>'discount')::numeric,0)>total then raise exception 'Invalid discount';end if;
 total:=total-coalesce((new.data->>'discount')::numeric,0);
 for x in select * from jsonb_array_elements(coalesce(new.data->'payments','[]'::jsonb)) loop
 if jsonb_typeof(x->'amount') is distinct from 'number' or (x->>'amount')::numeric<=0 or x->>'date' is null then raise exception 'Invalid payment';end if;
 perform (x->>'date')::date; paid:=paid+(x->>'amount')::numeric;
 end loop;
 if paid>total then raise exception 'Payment exceeds balance';end if;
 new.data:=new.data || jsonb_build_object('total',total,'paid',paid);
end if;
if new.kind='expenses' and ((new.data->>'amount')::numeric <=0 or coalesce(new.data->>'date','')='' or coalesce(new.data->>'title','')='') then raise exception 'Invalid expense';end if;
if new.kind='promotions' and ((new.data->>'price')::numeric <0 or coalesce(new.data->>'title','')='') then raise exception 'Invalid promotion';end if;
return new;
end $$;
create trigger validate_record before insert or update on public.shop_records for each row execute function shop_private.validate_record();
create function shop_private.audit_record() returns trigger language plpgsql security definer set search_path='' as $$begin insert into public.shop_audit(actor,kind,record_id,operation) values(auth.uid(),new.kind,new.id,TG_OP); return new;end$$;
create trigger audit_record after insert or update on public.shop_records for each row execute function shop_private.audit_record();
revoke all on function shop_private.audit_record(),shop_private.validate_record() from public;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('shop-images','shop-images',true,5242880,array['image/jpeg','image/png','image/webp']),('shop-files','shop-files',false,52428800,array['application/pdf','application/zip']);
create policy read_images on storage.objects for select to anon,authenticated using(bucket_id='shop-images');
create policy upload_catalog on storage.objects for insert to authenticated with check(bucket_id in ('shop-images','shop-files') and shop_private.role() in ('owner','catalog'));
create policy read_private_files on storage.objects for select to authenticated using(bucket_id='shop-files' and shop_private.role() in ('owner','catalog','sales'));

create unique index product_code_unique on public.shop_records(lower(data->>'code')) where kind='products';
alter table public.shop_records add constraint product_shape check (kind<>'products' or (coalesce(jsonb_typeof(data->'title')='string' and length(trim(data->>'title'))>0,false) and coalesce(jsonb_typeof(data->'code')='string' and length(trim(data->>'code'))>0,false) and coalesce(data->'price'='null'::jsonb or (jsonb_typeof(data->'price')='number' and (data->>'price')::numeric>=0),false) and coalesce(jsonb_typeof(data->'active')='boolean',false)));
alter table public.shop_records add constraint sale_shape check(kind<>'sales' or (coalesce(jsonb_typeof(data->'customer')='string' and length(trim(data->>'customer'))>0,false) and coalesce(jsonb_typeof(data->'items')='array' and jsonb_array_length(data->'items')>0,false) and coalesce(jsonb_typeof(data->'payments')='array',false) and coalesce(jsonb_typeof(data->'discount')='number' and (data->>'discount')::numeric>=0,false)));

-- 2026-12-20: ID + password sign-in (see db/migrations/20261220_login_id_accounts.sql)
-- Sign-in with a shop ID and password instead of a personal email.
-- Accounts are created only by the shop-accounts Edge Function (service role),
-- and membership is bound to the auth user id, never to a self-chosen email.
alter table public.shop_members add column if not exists user_id uuid unique references auth.users(id) on delete cascade;
alter table public.shop_members add column if not exists login_id text unique check (login_id ~ '^[a-z0-9][a-z0-9._-]{2,29}$');
create or replace function shop_private.role() returns text language sql stable security definer set search_path='' as $$
  select role from public.shop_members
  where user_id = auth.uid() and active and auth.uid() is not null
    and not coalesce((auth.jwt()->>'is_anonymous')::boolean,false)
$$;
alter policy members_read on public.shop_members using (shop_private.role()='owner' or user_id = auth.uid());
-- Members are created only by the Edge Function.
alter policy members_insert on public.shop_members with check (false);
-- Owners may change a helper's role and active flag, never the account binding.
create or replace function shop_private.lock_member_identity() returns trigger language plpgsql set search_path='' as $$
begin
  if current_user in ('authenticated','anon') and (new.email is distinct from old.email or new.user_id is distinct from old.user_id or new.login_id is distinct from old.login_id) then
    raise exception 'Member identity can only be changed by the account service' using errcode='42501';
  end if;
  return new;
end $$;
create trigger lock_member_identity before update on public.shop_members for each row execute function shop_private.lock_member_identity();
