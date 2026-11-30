create table public.admin_emails (
  email text primary key,
  created_at timestamptz not null default now()
);
grant all on public.admin_emails to service_role;
alter table public.admin_emails enable row level security;

insert into public.admin_emails (email) values ('ayoubzela@gmail.com');

create or replace function public.grant_admin_on_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    if new.email is not null and exists (
      select 1 from public.admin_emails where lower(email) = lower(new.email)
    ) then
      insert into public.user_roles (user_id, role)
      values (new.id, 'admin')
      on conflict (user_id, role) do nothing;
    end if;
  exception when others then
    -- never block a sign-up because of role assignment
    null;
  end;
  return new;
end;
$$;
revoke execute on function public.grant_admin_on_signup() from public, anon, authenticated;

create trigger on_auth_user_created_grant_admin
after insert on auth.users
for each row execute function public.grant_admin_on_signup();