-- Run only in the shop owner's dedicated Supabase project.
begin;
create table public.mmcute_editors (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.mmcute_editors enable row level security;
revoke all on public.mmcute_editors from anon, authenticated;
grant select on public.mmcute_editors to authenticated;
create policy mmcute_read_own_role on public.mmcute_editors for select to authenticated
using (user_id = (select auth.uid()));

create table public.mmcute_products (
  slug text primary key check (slug ~ '^[a-z]{1,5}-[0-9]{3,6}$'),
  code text not null unique check (code ~ '^[A-Z]{1,5}_[0-9]{3,6}$' and slug=lower(replace(code,'_','-'))),
  title text not null check (length(btrim(title)) between 1 and 200),
  category text not null check (category in ('สื่อแต่งห้อง','ภาษาไทย','ภาษาอังกฤษ','ภาษาจีน','วันและเดือน','สีและตัวเลข','สุขภาพและอนามัย','สื่อแจกฟรี','สูตรคูณ','เทศกาล')),
  description text not null default '' check (length(description)<=3000),
  pages integer check (pages between 1 and 10000),
  price integer check (price between 0 and 1000000),
  "print" text not null default '' check (length("print")<=200),
  lam text not null default '' check (length(lam)<=200),
  note text not null default '' check (length(note)<=1000),
  images text[] not null check (cardinality(images) between 1 and 12 and array_position(images,null) is null),
  archived boolean not null default false,
  revision bigint not null default 1 check (revision > 0)
);
alter table public.mmcute_products enable row level security;
revoke all on public.mmcute_products from anon, authenticated;
grant select on public.mmcute_products to anon, authenticated;
grant insert,update on public.mmcute_products to authenticated;
create policy mmcute_read_active on public.mmcute_products for select to anon, authenticated using (not archived);
create policy mmcute_editor_read on public.mmcute_products for select to authenticated
using (exists(select 1 from public.mmcute_editors where user_id=(select auth.uid())));
create policy mmcute_editor_insert on public.mmcute_products for insert to authenticated
with check (not archived and exists(select 1 from public.mmcute_editors where user_id=(select auth.uid())));
create policy mmcute_editor_update on public.mmcute_products for update to authenticated
using (exists(select 1 from public.mmcute_editors where user_id=(select auth.uid())))
with check (exists(select 1 from public.mmcute_editors where user_id=(select auth.uid())));
-- The app issues updates with a revision precondition and can restore archived products.
-- Keep the link and revision stable even for writes made outside the UI.
create function public.mmcute_product_revision() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if old.slug <> new.slug or old.code <> new.code then
    raise exception 'Product ID is immutable';
  end if;
  new.revision := old.revision+1;
  return new;
end;
$$;
revoke all on function public.mmcute_product_revision() from public, anon, authenticated;
create trigger mmcute_product_version before update on public.mmcute_products
for each row execute function public.mmcute_product_revision();

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('mmcute-product-images','mmcute-product-images',true,5242880,
array['image/webp','image/png','image/jpeg']);
create policy mmcute_editor_image_insert on storage.objects for insert to authenticated
with check (
 bucket_id='mmcute-product-images' and name ~ '^[a-z0-9-]+\.(webp|png|jpe?g)$' and
 exists(select 1 from public.mmcute_editors where user_id=(select auth.uid()))
);
commit;
