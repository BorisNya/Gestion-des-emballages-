-- Executer ce script dans Supabase SQL Editor.
-- Il definit romaricnya@gmail.com comme SUPER_ADMIN.

do $$
declare
  v_user_id uuid;
  v_company_id uuid;
  v_membership_id uuid;
begin
  select id into v_user_id
  from auth.users
  where lower(email) = 'romaricnya@gmail.com'
  limit 1;

  if v_user_id is null then
    raise exception 'Utilisateur romaricnya@gmail.com introuvable dans auth.users';
  end if;

  select id into v_company_id
  from public.companies
  order by created_at
  limit 1;

  if v_company_id is null then
    insert into public.companies(name, legal_name, status)
    values('Administration', 'Compte administrateur de la plateforme', 'ACTIVE')
    returning id into v_company_id;
  end if;

  select id into v_membership_id
  from public.memberships
  where user_id = v_user_id
  order by created_at
  limit 1;

  if v_membership_id is null then
    insert into public.memberships(company_id, user_id, role, status)
    values(v_company_id, v_user_id, 'SUPER_ADMIN', 'ACTIVE');
  else
    update public.memberships
    set role = 'SUPER_ADMIN',
        status = 'ACTIVE',
        company_id = v_company_id
    where id = v_membership_id;

    delete from public.memberships
    where user_id = v_user_id
      and id <> v_membership_id;
  end if;
end;
$$;

select u.email, m.role, m.status, c.name as company
from auth.users u
left join public.memberships m on m.user_id = u.id
left join public.companies c on c.id = m.company_id
where lower(u.email) = 'romaricnya@gmail.com';
