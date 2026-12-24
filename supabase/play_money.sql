-- Play-money only. Run last; safe to re-run.
-- Removes crypto payments, withdrawal fees and crash-point overrides.
-- Past payment records are kept so real money can be returned.
begin;

do $$
declare
  f record;
  w record;
  v_balance numeric(14,2);
begin
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in (
      'create_deposit_request', 'confirm_deposit_sent', 'mark_deposit_address_copied',
      'admin_approve_deposit', 'admin_reject_deposit',
      'create_withdrawal_request', 'admin_confirm_withdrawal', 'admin_set_withdrawal_escrow',
      'admin_release_withdrawal', 'admin_reject_withdrawal',
      'has_approved_commission_fee', 'has_approved_escrow_fee', 'withdraw_play_credit',
      'admin_force_current_crash', 'admin_set_next_crash', 'admin_clear_next_crash'
    )
  loop
    execute 'drop function ' || f.sig;
  end loop;

  if to_regclass('public.deposit_methods') is not null then
    update public.deposit_methods set is_active = false where is_active;
  end if;

  -- Return credits held by withdrawals that never completed.
  if to_regclass('public.withdrawal_requests') is not null then
    for w in
      select * from public.withdrawal_requests
      where status in ('processing', 'awaiting_confirmation') for update
    loop
      update public.profiles set balance = balance + w.amount_usd
        where id = w.user_id returning balance into v_balance;
      insert into public.wallet_ledger (user_id, kind, amount, balance_after, note)
        values (w.user_id, 'deposit', w.amount_usd, v_balance, 'Withdrawal closed, credits returned');
      update public.withdrawal_requests
        set status = 'cancelled', reviewed_at = clock_timestamp() where id = w.id;
    end loop;
  end if;

  -- Track repayment of real crypto. Statuses are left as they were.
  if to_regclass('public.deposit_requests') is not null then
    alter table public.deposit_requests add column if not exists refunded_at timestamptz;
    alter table public.deposit_requests add column if not exists refund_reference text;
  end if;
end;
$$;

delete from public.admin_settings where key = 'next_crash_point';

-- Every crash point comes from the committed seed.
create or replace function public.advance_round()
returns public.rounds
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.rounds%rowtype;
  i integer;
  seed text;
  crash numeric(12,2);
  fly integer;
  ts timestamptz;
  crash_at timestamptz;
begin
  perform pg_advisory_xact_lock(842174);
  select * into r from public.rounds order by round_number desc limit 1 for update;

  if not found then
    ts := clock_timestamp();
    seed := encode(extensions.gen_random_bytes(32), 'hex');
    crash := public.crash_from_seed(seed, 1);
    fly := public.fly_ms(crash);
    insert into public.rounds (
      round_number, server_seed, server_seed_hash, crash_point, fly_ms, status,
      betting_started_at, betting_ends_at
    ) values (
      1,
      seed,
      encode(extensions.digest(convert_to(seed, 'UTF8'), 'sha256'), 'hex'),
      crash,
      fly,
      'betting',
      ts,
      ts + interval '6 seconds'
    )
    returning * into r;
  end if;

  for i in 1..180 loop
    if r.status = 'betting' and clock_timestamp() >= r.betting_ends_at then
      update public.rounds
        set status = 'flying',
            flying_started_at = r.betting_ends_at
        where id = r.id
        returning * into r;
      continue;
    end if;

    if r.status = 'flying' then
      if r.flying_started_at is null then
        return r;
      end if;
      perform public.settle_due_autos(r.id);
      crash_at := r.flying_started_at + r.fly_ms * interval '1 millisecond';
      if clock_timestamp() >= crash_at then
        update public.rounds
          set status = 'crashed',
              crashed_at = crash_at
          where id = r.id
          returning * into r;
        update public.bets
          set status = 'lost',
              profit = -amount,
              settled_at = crash_at
          where round_id = r.id and status = 'open';
        continue;
      end if;
      return r;
    end if;

    if r.status = 'crashed' and r.crashed_at is not null and clock_timestamp() >= r.crashed_at + interval '3 seconds' then
      ts := clock_timestamp();
      seed := encode(extensions.gen_random_bytes(32), 'hex');
      crash := public.crash_from_seed(seed, r.round_number + 1);
      fly := public.fly_ms(crash);
      insert into public.rounds (
        round_number, server_seed, server_seed_hash, crash_point, fly_ms, status,
        betting_started_at, betting_ends_at
      ) values (
        r.round_number + 1,
        seed,
        encode(extensions.digest(convert_to(seed, 'UTF8'), 'sha256'), 'hex'),
        crash,
        fly,
        'betting',
        ts,
        ts + interval '6 seconds'
      )
      returning * into r;
      continue;
    end if;

    return r;
  end loop;

  return r;
end;
$$;

revoke all on function public.advance_round() from public, anon, authenticated;

commit;
