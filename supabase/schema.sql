create table shops(id uuid primary key default gen_random_uuid(), owner uuid not null unique references auth.users default auth.uid(), name text not null, whatsapp text not null);
create table items(id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops on delete cascade, title text not null, price int not null check(price>0), image_url text not null, sold boolean not null default false, held_by uuid, held_until timestamptz, created_at timestamptz default now());
create table holds(id uuid primary key, item_id uuid not null references items on delete cascade, name text not null, phone text not null);
create table tryons(id uuid primary key default gen_random_uuid(), clothsy_id text, created_at timestamptz default now());

alter table shops enable row level security;
alter table items enable row level security;
alter table holds enable row level security;
alter table tryons enable row level security;

create policy shop_read on shops for select using (true);
create policy shop_add on shops for insert with check (owner = auth.uid());
create policy item_read on items for select using (true);
create policy item_add on items for insert with check (not sold and held_by is null and exists(select 1 from shops s where s.id=shop_id and s.owner=auth.uid()));
create policy hold_read on holds for select using (exists(select 1 from items i join shops s on s.id=i.shop_id where i.id=item_id and s.owner=auth.uid()));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('items','items',true,4194304,'{image/jpeg,image/png}');
create policy item_upload on storage.objects for insert to authenticated with check (bucket_id='items' and (storage.foldername(name))[1]=auth.uid()::text);

create function hold_item(p_item uuid,p_name text,p_phone text) returns timestamptz language plpgsql as $$
declare v_hold uuid := gen_random_uuid(); v_until timestamptz;
begin
  perform pg_advisory_xact_lock(hashtext(p_phone));
  if exists(select 1 from items i join holds h on h.id=i.held_by where h.phone=p_phone and i.held_until>now() and not i.sold) then raise exception 'ACTIVE_HOLD'; end if;
  update items set held_by=v_hold, held_until=now()+interval '30 minutes' where id=p_item and not sold and (held_until is null or held_until<now()) returning held_until into v_until;
  if v_until is null then raise exception 'UNAVAILABLE'; end if;
  insert into holds values(v_hold,p_item,p_name,p_phone);
  return v_until;
end $$;
revoke execute on function hold_item from public, anon, authenticated;
