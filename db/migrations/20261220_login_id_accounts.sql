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

drop policy if exists members_insert on public.shop_members;
drop policy if exists members_read on public.shop_members;
create policy members_read on public.shop_members for select to authenticated
  using (shop_private.role()='owner' or user_id = auth.uid());

-- Owners may only change a helper's role and active flag from the browser.
revoke insert, update on public.shop_members from authenticated;
grant update (role, active) on public.shop_members to authenticated;
