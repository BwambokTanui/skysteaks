-- Admin dashboard: roles and play-credit balances. Crash points cannot be overridden.
-- Run after schema.sql / sports.sql.

alter table public.profiles
  add column if not exists is_admin boolean not null default false;

alter table public.rounds
  add column if not exists forced boolean not null default false;

create table if not exists public.admin_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

grant all on public.admin_settings to service_role;
revoke all on public.admin_settings from anon, authenticated;

create or replace function public.fly_ms(p_crash numeric)
returns integer
language sql
immutable
as $$
  select case
    when p_crash <= 1 then 0
    else ceil(ln(p_crash) / 0.00006)::integer
  end;
$$;

create or replace function public.admin_set_balance(p_user uuid, p_balance numeric)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  bal numeric(14,2);
begin
  if p_user is null then raise exception 'user required'; end if;
  if p_balance is null or p_balance < 0 or p_balance > 1000000 then
    raise exception 'balance must be 0..1000000';
  end if;
  bal := round(p_balance::numeric, 2);
  update public.profiles set balance = bal where id = p_user;
  if not found then raise exception 'user not found'; end if;
  return jsonb_build_object('userId', p_user, 'balance', bal);
end;
$$;

create or replace function public.admin_set_flag(p_user uuid, p_admin boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles set is_admin = coalesce(p_admin, false) where id = p_user;
  if not found then raise exception 'user not found'; end if;
  return jsonb_build_object('userId', p_user, 'isAdmin', coalesce(p_admin, false));
end;
$$;

revoke all on function public.admin_set_balance(uuid, numeric) from public, anon, authenticated;
revoke all on function public.admin_set_flag(uuid, boolean) from public, anon, authenticated;

grant execute on function public.admin_set_balance(uuid, numeric) to service_role;
grant execute on function public.admin_set_flag(uuid, boolean) to service_role;
