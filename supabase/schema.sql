-- Supabase schema and required event/Pit Stop structure for BALAP.

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  year smallint not null,
  is_demo boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  username text unique check (username ~ '^[a-z0-9_-]{3,50}$'),
  role text not null default 'panitia' check (role in ('admin', 'panitia')),
  active boolean not null default true,
  invite_pending boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists username text;
alter table public.profiles alter column username drop not null;
alter table public.profiles add column if not exists invite_pending boolean not null default false;
create unique index if not exists profiles_email_unique
  on public.profiles (email) where email is not null;
create unique index if not exists profiles_username_unique
  on public.profiles (lower(username)) where username is not null;

create table if not exists public.initial_admin_claims (
  singleton boolean primary key default true check (singleton),
  email text not null,
  created_at timestamptz not null default now()
);
alter table public.initial_admin_claims enable row level security;

create or replace function public.claim_initial_admin(p_email text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if exists (select 1 from public.profiles) then
    return false;
  end if;
  insert into public.initial_admin_claims (singleton, email)
  values (true, lower(trim(p_email)))
  on conflict (singleton) do nothing;
  return found;
end;
$$;

create or replace function public.release_initial_admin_claim(p_email text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  delete from public.initial_admin_claims
  where singleton and email = lower(trim(p_email));
end;
$$;

revoke all on public.initial_admin_claims from public, anon, authenticated;
grant all on public.initial_admin_claims to service_role;
revoke all on function public.claim_initial_admin(text) from public, anon, authenticated;
revoke all on function public.release_initial_admin_claim(text) from public, anon, authenticated;
grant execute on function public.claim_initial_admin(text) to service_role;
grant execute on function public.release_initial_admin_claim(text) to service_role;

create table if not exists public.pit_stops (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  code text not null check (code in ('PS1', 'PS2', 'PS3', 'PS4', 'PS5')),
  name text not null,
  category text,
  unique (event_id, code)
);

create table if not exists public.daily_sales (
  id uuid primary key default gen_random_uuid(),
  pit_stop_id uuid not null references public.pit_stops(id) on delete cascade,
  business_date date not null,
  rupiah_amount bigint not null default 0 check (rupiah_amount >= 0),
  voucher_amount bigint not null default 0 check (voucher_amount >= 0),
  qris_amount bigint not null default 0 check (qris_amount >= 0),
  total_amount bigint generated always as
    (rupiah_amount + voucher_amount + qris_amount) stored,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (pit_stop_id, business_date)
);

create table if not exists public.garap_sessions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  session_date date not null,
  ps1_count integer not null default 0 check (ps1_count >= 0),
  ps2_count integer not null default 0 check (ps2_count >= 0),
  ps3_anak_count integer not null default 0 check (ps3_anak_count >= 0),
  ps3_seragam_count integer not null default 0 check (ps3_seragam_count >= 0),
  ps3_cowok_count integer not null default 0 check (ps3_cowok_count >= 0),
  ps3_religi_count integer not null default 0 check (ps3_religi_count >= 0),
  ps3_lainnya_count integer not null default 0 check (ps3_lainnya_count >= 0),
  ps4_count integer not null default 0 check (ps4_count >= 0),
  ps5_count integer not null default 0 check (ps5_count >= 0),
  box_ps4_count integer not null default 0 check (box_ps4_count >= 0),
  total_count integer generated always as (
    ps1_count + ps2_count + ps3_anak_count + ps3_seragam_count +
    ps3_cowok_count + ps3_religi_count + ps3_lainnya_count +
    ps4_count + ps5_count + box_ps4_count
  ) stored,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (event_id, session_date)
);

create table if not exists public.finance_transactions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  transaction_date date not null,
  kind text not null check (kind in (
    'saldo_awal', 'penjualan', 'donasi', 'penerimaan_lain',
    'operasional', 'penyaluran', 'administrasi'
  )),
  description text not null,
  amount bigint not null check (amount >= 0),
  direction text not null check (direction in ('masuk', 'keluar')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (event_id, transaction_date, kind, description)
);

create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  label text not null default 'Info' check (label in ('Info', 'Pengumuman', 'Penting')),
  title text not null,
  content text not null,
  created_by uuid references auth.users(id) on delete set null,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (event_id, title)
);

create table if not exists public.stock_bags (
  pit_stop_id uuid primary key references public.pit_stops(id) on delete cascade,
  incoming_count integer not null default 0 check (incoming_count >= 0),
  opened_count integer not null default 0 check (opened_count >= 0 and opened_count <= incoming_count),
  updated_at timestamptz not null default now()
);

create table if not exists public.stock_bag_entries (
  id uuid primary key default gen_random_uuid(),
  pit_stop_id uuid not null references public.pit_stops(id) on delete cascade,
  amount integer not null check (amount between 1 and 200),
  created_by uuid references auth.users(id) on delete set null,
  actor_username text,
  actor_email text,
  is_baseline boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.distributions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  recipient text not null,
  amount bigint not null check (amount >= 0),
  description text not null default '',
  distribution_date date,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.annual_income (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  income_year smallint not null check (income_year between 2000 and 2100),
  amount bigint not null check (amount >= 0),
  updated_at timestamptz not null default now(),
  unique (event_id, income_year)
);

create table if not exists public.site_settings (
  event_id uuid primary key references public.events(id) on delete cascade,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.donation_submissions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  donor_name text not null check (length(trim(donor_name)) between 1 and 200),
  phone text not null check (length(trim(phone)) between 1 and 50),
  item_description text not null check (length(trim(item_description)) between 1 and 500),
  estimated_quantity text not null check (length(trim(estimated_quantity)) between 1 and 100),
  notes text not null default '' check (length(notes) <= 2000),
  status text not null default 'Menunggu',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.daily_sales
  add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table public.garap_sessions
  add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table public.finance_transactions
  add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table public.news
  add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table public.stock_bag_entries add column if not exists actor_username text;
alter table public.distributions
  add column if not exists created_by uuid references auth.users(id) on delete set null;

update public.stock_bag_entries entries
set actor_username = profiles.username
from public.profiles profiles
where entries.created_by = profiles.user_id
  and entries.actor_username is null
  and profiles.username is not null;

create or replace function public.is_active_staff()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    where p.user_id = auth.uid()
      and p.active
      and p.role in ('admin', 'panitia')
  );
$$;

create or replace function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    where p.user_id = auth.uid()
      and p.active
      and p.role = 'admin'
  );
$$;

create or replace function public.update_staff_role(p_user_id uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  target_role text;
  target_active boolean;
  active_admin_count integer;
begin
  if not public.is_active_admin() then
    raise exception 'Admin access required';
  end if;
  if p_role is null or p_role not in ('admin', 'panitia') then
    raise exception 'Role must be admin or panitia';
  end if;

  perform pg_advisory_xact_lock(72024001);
  select role, active into target_role, target_active
  from public.profiles
  where user_id = p_user_id
  for update;
  if not found then
    raise exception 'User profile not found';
  end if;

  if target_active and target_role = 'admin' and p_role <> 'admin' then
    select count(*) into active_admin_count
    from public.profiles
    where active and role = 'admin';
    if active_admin_count <= 1 then
      raise exception 'The last active admin cannot be demoted';
    end if;
  end if;

  update public.profiles set role = p_role where user_id = p_user_id;
end;
$$;

create or replace function public.update_staff_username(p_user_id uuid, p_username text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_active_admin() then
    raise exception 'Admin access required';
  end if;
  if p_username is null or lower(trim(p_username)) !~ '^[a-z0-9_-]{3,50}$' then
    raise exception 'Username must be 3-50 lowercase letters, numbers, underscores, or hyphens';
  end if;
  if exists (
    select 1 from public.profiles
    where lower(username) = lower(trim(p_username)) and user_id <> p_user_id
  ) then
    raise exception 'Username tersebut sudah digunakan';
  end if;
  update public.profiles
  set username = lower(trim(p_username))
  where user_id = p_user_id;
  if not found then
    raise exception 'User profile not found';
  end if;
  update public.stock_bag_entries
  set actor_username = lower(trim(p_username))
  where created_by = p_user_id and actor_username is null;
end;
$$;

create or replace function public.save_daily_sale(
  p_pit_stop_id uuid,
  p_business_date date,
  p_rupiah_amount bigint,
  p_voucher_amount bigint,
  p_qris_amount bigint
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  existing public.daily_sales%rowtype;
begin
  if not public.is_active_staff() then
    raise exception 'Staff access required';
  end if;
  if not exists (
    select 1
    from public.pit_stops ps
    join public.events e on e.id = ps.event_id
    where ps.id = p_pit_stop_id and e.code = 'BALAP-TEST-2026'
  ) then
    raise exception 'Pit Stop not found';
  end if;
  if p_rupiah_amount < 0 or p_voucher_amount < 0 or p_qris_amount < 0 then
    raise exception 'Sales amounts cannot be negative';
  end if;

  select * into existing
  from public.daily_sales
  where pit_stop_id = p_pit_stop_id and business_date = p_business_date
  for update;
  if found then
    if existing.created_by is distinct from auth.uid() and not public.is_active_admin() then
      raise exception 'This sales record belongs to another staff member';
    end if;
    update public.daily_sales
    set rupiah_amount = p_rupiah_amount,
        voucher_amount = p_voucher_amount,
        qris_amount = p_qris_amount
    where id = existing.id;
  else
    insert into public.daily_sales
      (pit_stop_id, business_date, rupiah_amount, voucher_amount, qris_amount, created_by)
    values
      (p_pit_stop_id, p_business_date, p_rupiah_amount, p_voucher_amount, p_qris_amount, auth.uid());
  end if;
end;
$$;

create or replace function public.save_garap_session(
  p_session_date date,
  p_ps1_count integer,
  p_ps2_count integer,
  p_ps3_anak_count integer,
  p_ps3_seragam_count integer,
  p_ps3_cowok_count integer,
  p_ps3_religi_count integer,
  p_ps3_lainnya_count integer,
  p_ps4_count integer,
  p_ps5_count integer,
  p_box_ps4_count integer
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  target_event uuid;
  existing public.garap_sessions%rowtype;
begin
  if not public.is_active_staff() then
    raise exception 'Staff access required';
  end if;
  select id into target_event from public.events where code = 'BALAP-TEST-2026';
  if target_event is null then
    raise exception 'BALAP event not found';
  end if;

  select * into existing
  from public.garap_sessions
  where event_id = target_event and session_date = p_session_date
  for update;
  if found then
    if existing.created_by is distinct from auth.uid() and not public.is_active_admin() then
      raise exception 'This garap record belongs to another staff member';
    end if;
    update public.garap_sessions
    set ps1_count = p_ps1_count,
        ps2_count = p_ps2_count,
        ps3_anak_count = p_ps3_anak_count,
        ps3_seragam_count = p_ps3_seragam_count,
        ps3_cowok_count = p_ps3_cowok_count,
        ps3_religi_count = p_ps3_religi_count,
        ps3_lainnya_count = p_ps3_lainnya_count,
        ps4_count = p_ps4_count,
        ps5_count = p_ps5_count,
        box_ps4_count = p_box_ps4_count
    where id = existing.id;
  else
    insert into public.garap_sessions (
      event_id, session_date, ps1_count, ps2_count, ps3_anak_count,
      ps3_seragam_count, ps3_cowok_count, ps3_religi_count, ps3_lainnya_count,
      ps4_count, ps5_count, box_ps4_count, created_by
    ) values (
      target_event, p_session_date, p_ps1_count, p_ps2_count, p_ps3_anak_count,
      p_ps3_seragam_count, p_ps3_cowok_count, p_ps3_religi_count, p_ps3_lainnya_count,
      p_ps4_count, p_ps5_count, p_box_ps4_count, auth.uid()
    );
  end if;
end;
$$;

create or replace function public.add_stock_bags(p_code text, p_amount integer)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  target_pit_stop uuid;
begin
  if not public.is_active_staff() then
    raise exception 'Staff access required';
  end if;
  if p_amount < 1 or p_amount > 200 then
    raise exception 'Amount must be between 1 and 200';
  end if;

  select id into target_pit_stop
  from public.pit_stops
  where code = p_code
    and event_id = (select id from public.events where code = 'BALAP-TEST-2026')
  limit 1;

  if target_pit_stop is null then
    raise exception 'Pit Stop not found';
  end if;

  insert into public.stock_bags (pit_stop_id, incoming_count, opened_count)
  values (target_pit_stop, p_amount, 0)
  on conflict (pit_stop_id) do update
    set incoming_count = public.stock_bags.incoming_count + excluded.incoming_count,
        updated_at = now();

  insert into public.stock_bag_entries
    (pit_stop_id, amount, created_by, actor_username)
  values
    (target_pit_stop, p_amount, auth.uid(), coalesce(
      (select username from public.profiles where user_id = auth.uid()),
      'Panitia'
    ));
end;
$$;

create or replace function public.delete_stock_bag_entry(p_entry_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  entry public.stock_bag_entries%rowtype;
  current_incoming integer;
begin
  if not public.is_active_staff() then
    raise exception 'Staff access required';
  end if;

  select * into entry
  from public.stock_bag_entries
  where id = p_entry_id
  for update;
  if not found then
    raise exception 'Stock entry not found';
  end if;
  if not public.is_active_admin() and entry.created_by is distinct from auth.uid() then
    raise exception 'This stock entry belongs to another staff member';
  end if;
  if entry.is_baseline then
    raise exception 'Initial stock balance cannot be deleted';
  end if;

  select incoming_count
    into current_incoming
  from public.stock_bags
  where pit_stop_id = entry.pit_stop_id
  for update;
  if not found or current_incoming < entry.amount then
    raise exception 'Stock entry no longer matches the current stock';
  end if;
  update public.stock_bags
  set incoming_count = incoming_count - entry.amount,
      opened_count = least(opened_count, incoming_count - entry.amount),
      updated_at = now()
  where pit_stop_id = entry.pit_stop_id;
  delete from public.stock_bag_entries where id = entry.id;
end;
$$;

revoke all on function public.is_active_staff() from public;
revoke all on function public.is_active_admin() from public;
revoke all on function public.update_staff_role(uuid, text) from public, anon, authenticated;
revoke all on function public.update_staff_username(uuid, text) from public, anon, authenticated;
revoke all on function public.save_daily_sale(uuid, date, bigint, bigint, bigint) from public, anon, authenticated;
revoke all on function public.save_garap_session(date, integer, integer, integer, integer, integer, integer, integer, integer, integer, integer) from public, anon, authenticated;
revoke all on function public.add_stock_bags(text, integer) from public;
revoke all on function public.delete_stock_bag_entry(uuid) from public, anon, authenticated;
grant execute on function public.is_active_staff() to authenticated;
grant execute on function public.is_active_admin() to authenticated;
grant execute on function public.update_staff_role(uuid, text) to authenticated;
grant execute on function public.update_staff_username(uuid, text) to authenticated;
grant execute on function public.save_daily_sale(uuid, date, bigint, bigint, bigint) to authenticated;
grant execute on function public.save_garap_session(date, integer, integer, integer, integer, integer, integer, integer, integer, integer, integer) to authenticated;
grant execute on function public.add_stock_bags(text, integer) to authenticated;
grant execute on function public.delete_stock_bag_entry(uuid) to authenticated;

alter table public.events enable row level security;
alter table public.profiles enable row level security;
alter table public.pit_stops enable row level security;
alter table public.daily_sales enable row level security;
alter table public.garap_sessions enable row level security;
alter table public.finance_transactions enable row level security;
alter table public.news enable row level security;
alter table public.stock_bags enable row level security;
alter table public.stock_bag_entries enable row level security;
alter table public.distributions enable row level security;
alter table public.annual_income enable row level security;
alter table public.site_settings enable row level security;
alter table public.donation_submissions enable row level security;

drop policy if exists "Public can read event summaries" on public.events;
drop policy if exists "Public can read pit stop summaries" on public.pit_stops;
drop policy if exists "Public can read published news" on public.news;
drop policy if exists "Staff can manage news" on public.news;
drop policy if exists "Users can read own profile and admins can read all" on public.profiles;
drop policy if exists "Staff can read and manage sales" on public.daily_sales;
drop policy if exists "Staff can read and manage garap sessions" on public.garap_sessions;
drop policy if exists "Staff can read and manage finance" on public.finance_transactions;
drop policy if exists "Staff can read and manage stock" on public.stock_bags;
drop policy if exists "Staff can read and manage distributions" on public.distributions;
drop policy if exists "Staff can read news" on public.news;
drop policy if exists "Staff can insert news" on public.news;
drop policy if exists "Staff can update news" on public.news;
drop policy if exists "Admins can delete news" on public.news;
drop policy if exists "Owners and admins can delete news" on public.news;
drop policy if exists "Staff can read sales" on public.daily_sales;
drop policy if exists "Staff can insert sales" on public.daily_sales;
drop policy if exists "Staff can update sales" on public.daily_sales;
drop policy if exists "Admins can delete sales" on public.daily_sales;
drop policy if exists "Owners and admins can delete sales" on public.daily_sales;
drop policy if exists "Staff can read garap sessions" on public.garap_sessions;
drop policy if exists "Staff can insert garap sessions" on public.garap_sessions;
drop policy if exists "Staff can update garap sessions" on public.garap_sessions;
drop policy if exists "Admins can delete garap sessions" on public.garap_sessions;
drop policy if exists "Owners and admins can delete garap sessions" on public.garap_sessions;
drop policy if exists "Staff can read finance" on public.finance_transactions;
drop policy if exists "Staff can insert finance" on public.finance_transactions;
drop policy if exists "Staff can update finance" on public.finance_transactions;
drop policy if exists "Admins can delete finance" on public.finance_transactions;
drop policy if exists "Owners and admins can delete finance" on public.finance_transactions;
drop policy if exists "Staff can read stock" on public.stock_bags;
drop policy if exists "Staff can update stock" on public.stock_bags;
drop policy if exists "Staff can read stock history" on public.stock_bag_entries;
drop policy if exists "Staff can read distributions" on public.distributions;
drop policy if exists "Staff can insert distributions" on public.distributions;
drop policy if exists "Staff can update distributions" on public.distributions;
drop policy if exists "Admins can delete distributions" on public.distributions;
drop policy if exists "Owners and admins can delete distributions" on public.distributions;
drop policy if exists "Staff can read annual income" on public.annual_income;
drop policy if exists "Admins can insert annual income" on public.annual_income;
drop policy if exists "Admins can update annual income" on public.annual_income;
drop policy if exists "Admins can delete annual income" on public.annual_income;
drop policy if exists "Public can read site settings" on public.site_settings;
drop policy if exists "Admins can insert site settings" on public.site_settings;
drop policy if exists "Admins can update site settings" on public.site_settings;
drop policy if exists "Public can submit donations" on public.donation_submissions;
drop policy if exists "Staff can read donation submissions" on public.donation_submissions;
drop policy if exists "Admins can delete donation submissions" on public.donation_submissions;
drop policy if exists "Owners and admins can delete donation submissions" on public.donation_submissions;

create policy "Public can read event summaries"
  on public.events for select to anon, authenticated using (true);
create policy "Public can read pit stop summaries"
  on public.pit_stops for select to anon, authenticated using (true);
create policy "Public can read published news"
  on public.news for select to anon, authenticated using (true);
create policy "Staff can read news"
  on public.news for select to authenticated using (public.is_active_staff());
create policy "Staff can insert news"
  on public.news for insert to authenticated
  with check (public.is_active_staff() and created_by = auth.uid());
create policy "Staff can update news"
  on public.news for update to authenticated
  using (public.is_active_admin() or (public.is_active_staff() and created_by = auth.uid()))
  with check (public.is_active_admin() or (public.is_active_staff() and created_by = auth.uid()));
create policy "Owners and admins can delete news"
  on public.news for delete to authenticated
  using (public.is_active_admin() or (public.is_active_staff() and created_by = auth.uid()));
create policy "Users can read own profile and admins can read all"
  on public.profiles for select to authenticated
  using (user_id = auth.uid() or public.is_active_admin());
create policy "Staff can read sales"
  on public.daily_sales for select to authenticated using (public.is_active_staff());
create policy "Staff can insert sales"
  on public.daily_sales for insert to authenticated
  with check (public.is_active_staff() and created_by = auth.uid());
create policy "Staff can update sales"
  on public.daily_sales for update to authenticated
  using (public.is_active_admin() or (public.is_active_staff() and created_by = auth.uid()))
  with check (public.is_active_admin() or (public.is_active_staff() and created_by = auth.uid()));
create policy "Owners and admins can delete sales"
  on public.daily_sales for delete to authenticated
  using (public.is_active_admin() or (public.is_active_staff() and created_by = auth.uid()));
create policy "Staff can read garap sessions"
  on public.garap_sessions for select to authenticated using (public.is_active_staff());
create policy "Staff can insert garap sessions"
  on public.garap_sessions for insert to authenticated
  with check (public.is_active_staff() and created_by = auth.uid());
create policy "Staff can update garap sessions"
  on public.garap_sessions for update to authenticated
  using (public.is_active_admin() or (public.is_active_staff() and created_by = auth.uid()))
  with check (public.is_active_admin() or (public.is_active_staff() and created_by = auth.uid()));
create policy "Owners and admins can delete garap sessions"
  on public.garap_sessions for delete to authenticated
  using (public.is_active_admin() or (public.is_active_staff() and created_by = auth.uid()));
create policy "Staff can read finance"
  on public.finance_transactions for select to authenticated using (public.is_active_staff());
create policy "Staff can insert finance"
  on public.finance_transactions for insert to authenticated
  with check (public.is_active_staff() and created_by = auth.uid());
create policy "Staff can update finance"
  on public.finance_transactions for update to authenticated
  using (public.is_active_admin() or (public.is_active_staff() and created_by = auth.uid()))
  with check (public.is_active_admin() or (public.is_active_staff() and created_by = auth.uid()));
create policy "Owners and admins can delete finance"
  on public.finance_transactions for delete to authenticated
  using (public.is_active_admin() or (public.is_active_staff() and created_by = auth.uid()));
create policy "Staff can read stock"
  on public.stock_bags for select to authenticated using (public.is_active_staff());
create policy "Staff can update stock"
  on public.stock_bags for update to authenticated
  using (public.is_active_staff()) with check (public.is_active_staff());
create policy "Staff can read stock history"
  on public.stock_bag_entries for select to authenticated using (public.is_active_staff());
create policy "Staff can read distributions"
  on public.distributions for select to authenticated using (public.is_active_staff());
create policy "Staff can insert distributions"
  on public.distributions for insert to authenticated
  with check (public.is_active_staff() and created_by = auth.uid());
create policy "Staff can update distributions"
  on public.distributions for update to authenticated
  using (public.is_active_admin() or (public.is_active_staff() and created_by = auth.uid()))
  with check (public.is_active_admin() or (public.is_active_staff() and created_by = auth.uid()));
create policy "Owners and admins can delete distributions"
  on public.distributions for delete to authenticated
  using (public.is_active_admin() or (public.is_active_staff() and created_by = auth.uid()));
create policy "Staff can read annual income"
  on public.annual_income for select to authenticated using (public.is_active_staff());
create policy "Admins can insert annual income"
  on public.annual_income for insert to authenticated
  with check (public.is_active_admin());
create policy "Admins can update annual income"
  on public.annual_income for update to authenticated
  using (public.is_active_admin()) with check (public.is_active_admin());
create policy "Admins can delete annual income"
  on public.annual_income for delete to authenticated
  using (public.is_active_admin());
create policy "Public can read site settings"
  on public.site_settings for select to anon, authenticated using (true);
create policy "Admins can insert site settings"
  on public.site_settings for insert to authenticated
  with check (public.is_active_admin());
create policy "Admins can update site settings"
  on public.site_settings for update to authenticated
  using (public.is_active_admin()) with check (public.is_active_admin());
create policy "Public can submit donations"
  on public.donation_submissions for insert to anon, authenticated
  with check (
    event_id = (select id from public.events where code = 'BALAP-TEST-2026')
    and (
      (auth.uid() is null and created_by is null)
      or (public.is_active_staff() and created_by = auth.uid())
    )
  );
create policy "Staff can read donation submissions"
  on public.donation_submissions for select to authenticated
  using (public.is_active_staff());
create policy "Owners and admins can delete donation submissions"
  on public.donation_submissions for delete to authenticated
  using (public.is_active_admin() or (public.is_active_staff() and created_by = auth.uid()));

grant select on public.events, public.pit_stops, public.news to anon, authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on
  public.daily_sales, public.garap_sessions, public.finance_transactions,
  public.distributions, public.news
to authenticated;
grant select on public.stock_bags to authenticated;
revoke all on public.stock_bag_entries from public, anon, authenticated;
grant select (id, pit_stop_id, amount, created_by, actor_username, is_baseline, created_at)
  on public.stock_bag_entries to authenticated;
grant select, insert, update, delete on public.annual_income to authenticated;
grant select, insert, update on public.site_settings to authenticated;
grant select, insert on public.donation_submissions to anon, authenticated;
grant delete on public.donation_submissions to authenticated;
grant select on public.site_settings to anon, authenticated;

insert into public.events (id, code, name, year, is_demo)
values (
  '00000000-0000-4000-8000-000000000001',
  'BALAP-TEST-2026',
  'BALAP 15 - 2026',
  2026,
  true
)
on conflict (code) do nothing;

insert into public.pit_stops (id, event_id, code, name, category)
values
  ('00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000001', 'PS1', 'Pit Stop 1', 'Pakaian'),
  ('00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000001', 'PS2', 'Pit Stop 2', 'Pakaian dan jilbab'),
  ('00000000-0000-4000-8000-000000000013', '00000000-0000-4000-8000-000000000001', 'PS3', 'Pit Stop 3', 'Pakaian dan perlengkapan rumah tangga'),
  ('00000000-0000-4000-8000-000000000014', '00000000-0000-4000-8000-000000000001', 'PS4', 'Pit Stop 4', 'Barang selain tekstil'),
  ('00000000-0000-4000-8000-000000000015', '00000000-0000-4000-8000-000000000001', 'PS5', 'Pit Stop 5', 'Barang pilihan')
on conflict (event_id, code) do update
  set name = excluded.name,
      category = excluded.category;

insert into public.stock_bags (pit_stop_id, incoming_count, opened_count)
select id, 0, 0
from public.pit_stops
where event_id = '00000000-0000-4000-8000-000000000001'
on conflict (pit_stop_id) do nothing;

