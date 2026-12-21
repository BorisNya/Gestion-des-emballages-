create extension if not exists pgcrypto;

create table if not exists public.packaging_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  unit text not null,
  available integer not null default 0 check (available >= 0),
  circulating integer not null default 0 check (circulating >= 0),
  threshold integer not null default 0 check (threshold >= 0),
  created_at timestamptz not null default now()
);

create unique index if not exists packaging_items_name_unique
  on public.packaging_items (lower(name));

create table if not exists public.packaging_movements (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('Réception', 'Sortie', 'Retour client', 'Casse')),
  package_id uuid not null references public.packaging_items(id) on delete restrict,
  quantity integer not null check (quantity > 0),
  partner text,
  movement_date date not null default current_date,
  note text,
  damage_source text check (damage_source is null or damage_source in ('available', 'circulating')),
  created_at timestamptz not null default now()
);

create index if not exists packaging_movements_date_idx
  on public.packaging_movements (movement_date desc, created_at desc);

alter table public.packaging_items enable row level security;
alter table public.packaging_movements enable row level security;

drop policy if exists "Authenticated users can view packaging items" on public.packaging_items;
create policy "Authenticated users can view packaging items"
  on public.packaging_items for select to authenticated
  using (auth.uid() is not null);

drop policy if exists "Authenticated users can add packaging items" on public.packaging_items;
create policy "Authenticated users can add packaging items"
  on public.packaging_items for insert to authenticated
  with check (auth.uid() is not null);

drop policy if exists "Authenticated users can view packaging movements" on public.packaging_movements;
create policy "Authenticated users can view packaging movements"
  on public.packaging_movements for select to authenticated
  using (auth.uid() is not null);

grant usage on schema public to authenticated;
revoke all on public.packaging_items from anon, authenticated;
revoke all on public.packaging_movements from anon, authenticated;
grant select, insert on public.packaging_items to authenticated;
grant select on public.packaging_movements to authenticated;

create or replace function public.record_packaging_movement(
  p_type text,
  p_package_id uuid,
  p_quantity integer,
  p_partner text default null,
  p_movement_date date default current_date,
  p_note text default null,
  p_damage_source text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  item public.packaging_items%rowtype;
  movement_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Une connexion est requise pour enregistrer un mouvement.';
  end if;

  if p_quantity is null or p_quantity <= 0 then
    raise exception 'La quantité doit être supérieure à zéro.';
  end if;

  select * into item
  from public.packaging_items
  where id = p_package_id
  for update;

  if not found then
    raise exception 'Cet emballage n’existe plus dans le dépôt.';
  end if;

  if p_type = 'Réception' then
    update public.packaging_items
    set available = available + p_quantity
    where id = p_package_id;
  elsif p_type = 'Sortie' then
    if item.available < p_quantity then
      raise exception 'Stock insuffisant : % unité(s) disponible(s).', item.available;
    end if;
    update public.packaging_items
    set available = available - p_quantity,
        circulating = circulating + p_quantity
    where id = p_package_id;
  elsif p_type = 'Retour client' then
    if item.circulating < p_quantity then
      raise exception 'Retour supérieur aux emballages actuellement en circulation (% unité(s)).', item.circulating;
    end if;
    update public.packaging_items
    set available = available + p_quantity,
        circulating = circulating - p_quantity
    where id = p_package_id;
  elsif p_type = 'Casse' then
    if p_damage_source = 'available' then
      if item.available < p_quantity then
        raise exception 'Quantité supérieure au stock disponible (% unité(s)).', item.available;
      end if;
      update public.packaging_items
      set available = available - p_quantity
      where id = p_package_id;
    elsif p_damage_source = 'circulating' then
      if item.circulating < p_quantity then
        raise exception 'Quantité supérieure aux emballages en circulation (% unité(s)).', item.circulating;
      end if;
      update public.packaging_items
      set circulating = circulating - p_quantity
      where id = p_package_id;
    else
      raise exception 'Précisez si la casse concerne le dépôt ou un client.';
    end if;
  else
    raise exception 'Type de mouvement non reconnu.';
  end if;

  insert into public.packaging_movements (
    type, package_id, quantity, partner, movement_date, note, damage_source
  ) values (
    p_type, p_package_id, p_quantity, nullif(trim(p_partner), ''),
    coalesce(p_movement_date, current_date), nullif(trim(p_note), ''),
    case when p_type = 'Casse' then p_damage_source else null end
  )
  returning id into movement_id;

  return movement_id;
end;
$$;

revoke all on function public.record_packaging_movement(text, uuid, integer, text, date, text, text) from public, anon, authenticated;
grant execute on function public.record_packaging_movement(text, uuid, integer, text, date, text, text) to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'packaging_items'
    ) then
      alter publication supabase_realtime add table public.packaging_items;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'packaging_movements'
    ) then
      alter publication supabase_realtime add table public.packaging_movements;
    end if;
  end if;
end;
$$;
