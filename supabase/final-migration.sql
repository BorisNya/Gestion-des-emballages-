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

create unique index if not exists packaging_items_name_unique on public.packaging_items (lower(name));

create table if not exists public.packaging_movements (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  package_id uuid not null references public.packaging_items(id),
  quantity integer not null check (quantity > 0),
  partner text,
  movement_date date not null default current_date,
  note text,
  damage_source text,
  created_at timestamptz not null default now()
);

create index if not exists packaging_movements_date_idx on public.packaging_movements (movement_date desc, created_at desc);
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(), name text not null,
  legal_name text, status text not null default 'ACTIVE', timezone text not null default 'UTC',
  phone text, email text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('SUPER_CTI','DG','RESPONSABLE_DEPOT','GESTIONNAIRE','CLIENT')),
  status text not null default 'ACTIVE', created_at timestamptz not null default now(), unique(company_id,user_id)
);

do $$
declare
  membership_constraint text;
begin
  select conname into membership_constraint
  from pg_constraint
  where conrelid = 'public.memberships'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) like '%role%';

  if membership_constraint is not null then
    execute format('alter table public.memberships drop constraint %I', membership_constraint);
  end if;

  alter table public.memberships
    add constraint memberships_role_check
    check (role in (
      'SUPER_ADMIN',
      'SUPER_CTI',
      'DG',
      'CHEF_DEPOT',
      'RESPONSABLE_DEPOT',
      'RESPONSABLE_EMBALLAGE',
      'GESTIONNAIRE',
      'CLIENT',
      'PARTENAIRE'
    ));
end;
$$;

create table if not exists public.depots (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  name text not null, depot_type text not null check (depot_type in ('BRASSERIE','DEPOT_PRINCIPAL','DEPOT_SECONDAIRE','CLIENT','PARTENAIRE')),
  status text not null default 'ACTIVE', created_at timestamptz not null default now(), unique(company_id,name)
);

create table if not exists public.depot_user_assignments (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  depot_id uuid not null references public.depots(id), user_id uuid not null references auth.users(id) on delete cascade,
  permission_profile text not null default 'GESTIONNAIRE_DEPOT', active boolean not null default true,
  unique(company_id,depot_id,user_id)
);

alter table public.packaging_items add column if not exists company_id uuid references public.companies(id);
alter table public.packaging_items add column if not exists depot_id uuid references public.depots(id);
alter table public.packaging_items add column if not exists code text;
alter table public.packaging_items add column if not exists is_active boolean not null default true;

alter table public.packaging_movements add column if not exists company_id uuid references public.companies(id);
alter table public.packaging_movements add column if not exists reference text;
alter table public.packaging_movements add column if not exists status text not null default 'VALIDÉ';
alter table public.packaging_movements add column if not exists source_depot_id uuid references public.depots(id);
alter table public.packaging_movements add column if not exists destination_depot_id uuid references public.depots(id);
alter table public.packaging_movements add column if not exists created_by uuid references auth.users(id);
alter table public.packaging_movements add column if not exists approved_by uuid references auth.users(id);
alter table public.packaging_movements add column if not exists approved_at timestamptz;
alter table public.packaging_movements add column if not exists idempotency_key text;
alter table public.packaging_movements add column if not exists reason text;

create table if not exists public.stock_ledger (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  depot_id uuid not null references public.depots(id), item_id uuid not null references public.packaging_items(id),
  movement_id uuid references public.packaging_movements(id), direction text not null,
  quantity numeric(14,3) not null check (quantity >= 0), signed_quantity numeric(14,3) not null,
  posted_at timestamptz not null default now()
);

create table if not exists public.approvals (
  id uuid primary key default gen_random_uuid(), movement_id uuid not null references public.packaging_movements(id),
  approver_id uuid not null references auth.users(id), decision text not null,
  reason text, decided_at timestamptz not null default now()
);

create table if not exists public.debt_accounts (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  debtor_depot_id uuid not null references public.depots(id), creditor_depot_id uuid not null references public.depots(id),
  item_id uuid references public.packaging_items(id), status text not null default 'ACTIVE',
  created_at timestamptz not null default now(), check (debtor_depot_id <> creditor_depot_id)
);

create table if not exists public.debt_entries (
  id uuid primary key default gen_random_uuid(), debt_account_id uuid not null references public.debt_accounts(id),
  movement_id uuid references public.packaging_movements(id), entry_type text not null,
  quantity_delta numeric(14,3) not null, created_at timestamptz not null default now(), created_by uuid references auth.users(id)
);

create table if not exists public.debt_settlements (
  id uuid primary key default gen_random_uuid(), debt_account_id uuid not null references public.debt_accounts(id),
  quantity_settled numeric(14,3) not null check (quantity_settled > 0), idempotency_key text not null,
  created_by uuid references auth.users(id), created_at timestamptz not null default now(),
  unique(debt_account_id,idempotency_key)
);

create table if not exists public.business_days (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  depot_id uuid not null references public.depots(id), business_date date not null,
  status text not null default 'OPEN', opened_by uuid references auth.users(id), opened_at timestamptz not null default now(),
  closed_by uuid references auth.users(id), closed_at timestamptz, unique(depot_id,business_date)
);

create table if not exists public.daily_closures (
  id uuid primary key default gen_random_uuid(), business_day_id uuid not null unique references public.business_days(id),
  snapshot_json jsonb not null, totals_json jsonb not null, created_by uuid references auth.users(id),
  created_at timestamptz not null default now(), reopened_by uuid references auth.users(id),
  reopened_at timestamptz, reopen_reason text
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(), company_id uuid references public.companies(id), actor_id uuid references auth.users(id),
  entity_type text not null, entity_id text, action text not null, before_json jsonb, after_json jsonb,
  ip_hash text, created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  plan_code text not null, starts_at timestamptz not null, expires_at timestamptz not null,
  status text not null, grace_until timestamptz, updated_at timestamptz not null default now()
);

create table if not exists public.idempotency_keys (
  id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies(id),
  key text not null, operation_type text not null, response_json jsonb,
  created_at timestamptz not null default now(), expires_at timestamptz, unique(company_id,key)
);

create or replace function public.current_company_id()
returns uuid language sql stable security definer set search_path=public,pg_temp as $$
  select company_id from public.memberships where user_id=auth.uid() and status='ACTIVE' order by created_at limit 1
$$;

create or replace function public.current_role()
returns text language sql stable security definer set search_path=public,pg_temp as $$
  select role from public.memberships where user_id=auth.uid() and status='ACTIVE' order by created_at limit 1
$$;

create or replace function public.bootstrap_tenant(p_company_name text default 'Mon dépôt')
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_company uuid; v_depot uuid; v_item record;
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  select company_id into v_company from public.memberships where user_id=auth.uid() and status='ACTIVE' order by created_at limit 1;
  if v_company is null then
    insert into public.companies(name,status) values(p_company_name,'ACTIVE') returning id into v_company;
    insert into public.memberships(company_id,user_id,role,status) values(v_company,auth.uid(),'DG','ACTIVE');
  end if;
  select id into v_depot from public.depots where company_id=v_company order by created_at limit 1;
  if v_depot is null then
    insert into public.depots(company_id,name,depot_type,status) values(v_company,'Dépôt principal','DEPOT_PRINCIPAL','ACTIVE') returning id into v_depot;
  end if;
  update public.packaging_items set company_id=v_company where company_id is null;
  update public.packaging_items set depot_id=v_depot where depot_id is null;
  update public.packaging_movements set company_id=v_company where company_id is null;
  for v_item in select id,available from public.packaging_items where company_id=v_company loop
    if not exists (select 1 from public.stock_ledger where company_id=v_company and depot_id=v_depot and item_id=v_item.id) then
      insert into public.stock_ledger(company_id,depot_id,item_id,direction,quantity,signed_quantity)
      values(v_company,v_depot,v_item.id,'CORRECTION',coalesce(v_item.available,0),coalesce(v_item.available,0));
    end if;
  end loop;
  insert into public.depot_user_assignments(company_id,depot_id,user_id,permission_profile,active)
  values(v_company,v_depot,auth.uid(),'GESTIONNAIRE_DEPOT',true)
  on conflict(company_id,depot_id,user_id) do update set active=true;
  return v_company;
end;
$$;

create or replace function public.submit_packaging_movement(p_idempotency_key text,p_source_depot uuid,p_destination_depot uuid,p_item_id uuid,p_quantity numeric,p_movement_date date default current_date,p_reason text default null)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_company uuid; v_movement uuid; v_stock numeric;
begin
  v_company:=public.current_company_id();
  if v_company is null then raise exception 'Aucune société associée'; end if;
  if p_quantity<=0 then raise exception 'La quantité doit être supérieure à zéro'; end if;
  if p_source_depot is not null and p_destination_depot is not null and p_source_depot=p_destination_depot then raise exception 'La source et la destination doivent être différentes'; end if;
  select id into v_movement from public.packaging_movements where company_id=v_company and idempotency_key=p_idempotency_key;
  if v_movement is not null then return v_movement; end if;
  if p_source_depot is not null then
    select coalesce(sum(signed_quantity),0) into v_stock from public.stock_ledger where company_id=v_company and depot_id=p_source_depot and item_id=p_item_id;
    if v_stock<p_quantity then raise exception 'Stock insuffisant'; end if;
  end if;
  insert into public.packaging_movements(company_id,reference,type,package_id,quantity,status,source_depot_id,destination_depot_id,movement_date,created_by,idempotency_key,reason)
  values(v_company,'MV-'||to_char(now(),'YYYYMMDD')||'-'||upper(substr(gen_random_uuid()::text,1,8)),'Sortie',p_item_id,p_quantity,'EN_ATTENTE',p_source_depot,p_destination_depot,coalesce(p_movement_date,current_date),auth.uid(),p_idempotency_key,p_reason)
  returning id into v_movement;
  return v_movement;
end;
$$;

create or replace function public.validate_packaging_movement(p_movement_id uuid,p_decision text,p_reason text default null)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare v_company uuid; v_move record; v_stock numeric;
begin
  v_company:=public.current_company_id();
  if public.current_role() not in ('SUPER_CTI','DG','RESPONSABLE_DEPOT') then raise exception 'Permission de validation requise'; end if;
  select * into v_move from public.packaging_movements where id=p_movement_id and company_id=v_company for update;
  if not found then raise exception 'Mouvement introuvable'; end if;
  if v_move.status<> 'EN_ATTENTE' then raise exception 'Transition non autorisée'; end if;
  if v_move.created_by=auth.uid() then raise exception 'Le créateur ne peut pas valider sa propre opération'; end if;
  if p_decision='REFUSÉ' then
    update public.packaging_movements set status='REFUSÉ',approved_by=auth.uid(),approved_at=now(),reason=coalesce(p_reason,reason) where id=p_movement_id;
  elsif p_decision='VALIDÉ' then
    if v_move.source_depot_id is not null then
      select coalesce(sum(signed_quantity),0) into v_stock from public.stock_ledger where company_id=v_company and depot_id=v_move.source_depot_id and item_id=v_move.package_id;
      if v_stock<v_move.quantity then raise exception 'Stock insuffisant'; end if;
      insert into public.stock_ledger(company_id,depot_id,item_id,movement_id,direction,quantity,signed_quantity)
      values(v_company,v_move.source_depot_id,v_move.package_id,p_movement_id,'OUT',v_move.quantity,-v_move.quantity);
    end if;
    if v_move.destination_depot_id is not null then
      insert into public.stock_ledger(company_id,depot_id,item_id,movement_id,direction,quantity,signed_quantity)
      values(v_company,v_move.destination_depot_id,v_move.package_id,p_movement_id,'IN',v_move.quantity,v_move.quantity);
    end if;
    update public.packaging_movements set status='VALIDÉ',approved_by=auth.uid(),approved_at=now(),reason=coalesce(p_reason,reason) where id=p_movement_id;
  else raise exception 'Décision non autorisée'; end if;
  insert into public.approvals(movement_id,approver_id,decision,reason) values(p_movement_id,auth.uid(),p_decision,p_reason);
end;
$$;

create or replace function public.settle_debt_account(p_debt_account_id uuid,p_quantity numeric,p_idempotency_key text)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_company uuid; v_origin numeric; v_settled numeric; v_result uuid;
begin
  v_company:=public.current_company_id();
  if not exists(select 1 from public.debt_accounts where id=p_debt_account_id and company_id=v_company) then raise exception 'Compte de dette introuvable'; end if;
  select coalesce(sum(quantity_delta),0) into v_origin from public.debt_entries where debt_account_id=p_debt_account_id;
  select coalesce(sum(quantity_settled),0) into v_settled from public.debt_settlements where debt_account_id=p_debt_account_id;
  if p_quantity<=0 or p_quantity>v_origin-v_settled then raise exception 'Régularisation invalide'; end if;
  insert into public.debt_settlements(debt_account_id,quantity_settled,idempotency_key,created_by)
  values(p_debt_account_id,p_quantity,p_idempotency_key,auth.uid())
  on conflict(debt_account_id,idempotency_key) do nothing returning id into v_result;
  if v_result is not null then
    insert into public.debt_entries(debt_account_id,entry_type,quantity_delta,created_by)
    values(p_debt_account_id,'REGULARIZATION',-p_quantity,auth.uid());
  end if;
  return v_result;
end;
$$;

create or replace function public.close_business_day(p_depot_id uuid,p_business_date date)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_company uuid; v_day uuid; v_closure uuid; v_totals jsonb;
begin
  v_company:=public.current_company_id();
  if public.current_role() not in ('SUPER_CTI','DG','RESPONSABLE_DEPOT') then raise exception 'Permission de clôture requise'; end if;
  select id into v_day from public.business_days where company_id=v_company and depot_id=p_depot_id and business_date=p_business_date for update;
  if v_day is null then
    insert into public.business_days(company_id,depot_id,business_date,status,opened_by)
    values(v_company,p_depot_id,p_business_date,'OPEN',auth.uid()) returning id into v_day;
  end if;
  if exists(select 1 from public.packaging_movements where company_id=v_company and status='EN_ATTENTE' and movement_date=p_business_date) then
    raise exception 'Des opérations en attente empêchent la clôture'; end if;
  select jsonb_object_agg(coalesce(item_id::text,'?'), total) into v_totals
  from (select item_id,sum(signed_quantity) total from public.stock_ledger where company_id=v_company and depot_id=p_depot_id group by item_id) s;
  insert into public.daily_closures(business_day_id,snapshot_json,totals_json,created_by)
  values(v_day,v_totals,v_totals,auth.uid()) on conflict(business_day_id) do nothing returning id into v_closure;
  update public.business_days set status='CLOSED',closed_by=auth.uid(),closed_at=now() where id=v_day;
  return v_closure;
end;
$$;

alter table public.companies enable row level security;
alter table public.memberships enable row level security;
alter table public.depots enable row level security;
alter table public.depot_user_assignments enable row level security;
alter table public.packaging_items enable row level security;
alter table public.packaging_movements enable row level security;
alter table public.stock_ledger enable row level security;
alter table public.approvals enable row level security;
alter table public.debt_accounts enable row level security;
alter table public.debt_entries enable row level security;
alter table public.debt_settlements enable row level security;
alter table public.business_days enable row level security;
alter table public.daily_closures enable row level security;
alter table public.audit_logs enable row level security;

create or replace function public.rls_company_match(p_company_id uuid) returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select p_company_id is not null and p_company_id=public.current_company_id()
$$;

drop policy if exists "Authenticated users can view packaging items" on public.packaging_items;
drop policy if exists "Authenticated users can add packaging items" on public.packaging_items;
drop policy if exists "Authenticated users can view packaging movements" on public.packaging_movements;

drop policy if exists "company membership view" on public.companies;
create policy "company membership view" on public.companies for select to authenticated using (id=public.current_company_id());
drop policy if exists "membership view" on public.memberships;
create policy "membership view" on public.memberships for select to authenticated using (company_id=public.current_company_id());
drop policy if exists "depots company" on public.depots;
create policy "depots company" on public.depots for all to authenticated using (company_id=public.current_company_id()) with check (company_id=public.current_company_id());
drop policy if exists "items company" on public.packaging_items;
create policy "items company" on public.packaging_items for all to authenticated using (company_id=public.current_company_id()) with check (company_id=public.current_company_id());
drop policy if exists "movements company" on public.packaging_movements;
create policy "movements company" on public.packaging_movements for all to authenticated using (company_id=public.current_company_id()) with check (company_id=public.current_company_id());
drop policy if exists "ledger company" on public.stock_ledger;
create policy "ledger company" on public.stock_ledger for select to authenticated using (company_id=public.current_company_id());
drop policy if exists "debt account company" on public.debt_accounts;
create policy "debt account company" on public.debt_accounts for all to authenticated using (company_id=public.current_company_id()) with check (company_id=public.current_company_id());
drop policy if exists "business day company" on public.business_days;
create policy "business day company" on public.business_days for all to authenticated using (company_id=public.current_company_id()) with check (company_id=public.current_company_id());
drop policy if exists "closure company" on public.daily_closures;
create policy "closure company" on public.daily_closures for all to authenticated using (exists(select 1 from public.business_days b where b.id=daily_closures.business_day_id and b.company_id=public.current_company_id())) with check (exists(select 1 from public.business_days b where b.id=business_day_id and b.company_id=public.current_company_id()));

grant usage on schema public to authenticated;
grant select,insert on public.packaging_items to authenticated;
grant select,insert on public.packaging_movements to authenticated;
grant execute on function public.bootstrap_tenant(text) to authenticated;
grant execute on function public.submit_packaging_movement(text,uuid,uuid,uuid,numeric,date,text) to authenticated;
grant execute on function public.validate_packaging_movement(uuid,text,text) to authenticated;
grant execute on function public.settle_debt_account(uuid,numeric,text) to authenticated;
grant execute on function public.close_business_day(uuid,date) to authenticated;
