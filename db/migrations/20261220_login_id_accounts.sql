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
