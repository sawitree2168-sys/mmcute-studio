-- Apply once, after catalog.sql and before enabling the connected storefront.
begin;
create table public.mmcute_categories (
  key text primary key check (length(key) between 1 and 80),
  label text not null check (length(btrim(label)) between 1 and 80),
  sort_order integer not null default 100 check (sort_order between 1 and 9999),
  visible boolean not null default true
);
create unique index mmcute_category_names on public.mmcute_categories (lower(btrim(label)));
insert into public.mmcute_categories (key,label,sort_order)
select v,v,n*10 from unnest(array['สื่อแต่งห้อง','ภาษาไทย','ภาษาอังกฤษ','ภาษาจีน','วันและเดือน','สีและตัวเลข','สุขภาพและอนามัย','สื่อแจกฟรี','สูตรคูณ','เทศกาล']) with ordinality as x(v,n);
alter table public.mmcute_products drop constraint mmcute_products_category_check;
alter table public.mmcute_products add constraint mmcute_products_category_fkey
foreign key (category) references public.mmcute_categories(key) on delete restrict on update restrict;
create index mmcute_products_category_idx on public.mmcute_products(category);

create table public.mmcute_banners (
  page text primary key check (page in ('home','search','contact')),
  image_path text check (image_path ~ '^[a-f0-9-]{36}\.(webp|png|jpg)$')
);
insert into public.mmcute_banners(page) values('home'),('search'),('contact');
alter table public.mmcute_categories enable row level security;
alter table public.mmcute_banners enable row level security;
revoke all on public.mmcute_categories,public.mmcute_banners from public,anon,authenticated;
grant select on public.mmcute_categories,public.mmcute_banners to anon,authenticated;
grant insert(key,label,sort_order,visible), update(label,sort_order,visible)
on public.mmcute_categories to authenticated;
grant update(image_path) on public.mmcute_banners to authenticated;
create policy mmcute_category_public_read on public.mmcute_categories for select to anon,authenticated using(true);
create policy mmcute_banner_public_read on public.mmcute_banners for select to anon,authenticated using(true);
create policy mmcute_category_editor_insert on public.mmcute_categories for insert to authenticated
with check (key ~ '^cat-[a-f0-9-]{36}$' and exists(select 1 from public.mmcute_editors where user_id=(select auth.uid())));
create policy mmcute_category_editor_update on public.mmcute_categories for update to authenticated
using (exists(select 1 from public.mmcute_editors where user_id=(select auth.uid())))
with check (exists(select 1 from public.mmcute_editors where user_id=(select auth.uid())));
create policy mmcute_banner_editor_update on public.mmcute_banners for update to authenticated
using (exists(select 1 from public.mmcute_editors where user_id=(select auth.uid())))
with check (exists(select 1 from public.mmcute_editors where user_id=(select auth.uid())));
alter table public.mmcute_products add column extra_categories text[] not null default '{}'
check (cardinality(extra_categories)<=20 and array_position(extra_categories,null) is null);
create function public.mmcute_check_extra_categories() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.category=any(new.extra_categories) or
    cardinality(new.extra_categories) <> (select count(distinct key) from unnest(new.extra_categories) as u(key)) or
    cardinality(new.extra_categories) <> (select count(*) from public.mmcute_categories where key=any(new.extra_categories))
 then raise exception 'Unknown or repeated extra category' using errcode='23514'; end if;
 return new;
end;
$$;
revoke all on function public.mmcute_check_extra_categories() from public,anon,authenticated;
create trigger mmcute_product_extra_categories before insert or update of category,extra_categories on public.mmcute_products
for each row execute function public.mmcute_check_extra_categories();
commit;
