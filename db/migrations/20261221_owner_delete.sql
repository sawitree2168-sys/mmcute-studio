-- Owner-only delete for catalog records (products, categories, promotions).
-- Sales, expenses, settings and issues stay undeletable from the browser.
create policy owner_delete on public.shop_records for delete to authenticated
  using (shop_private.role() = 'owner' and kind in ('products','categories','promotions'));

-- Record deletes in the audit log too (the existing trigger only covers insert/update).
create or replace function shop_private.audit_record() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if TG_OP = 'DELETE' then
    insert into public.shop_audit(actor,kind,record_id,operation) values(auth.uid(),old.kind,old.id,TG_OP);
    return old;
  end if;
  insert into public.shop_audit(actor,kind,record_id,operation) values(auth.uid(),new.kind,new.id,TG_OP);
  return new;
end$$;
revoke all on function shop_private.audit_record() from public;
create trigger audit_record_delete after delete on public.shop_records for each row execute function shop_private.audit_record();
