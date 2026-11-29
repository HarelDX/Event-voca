-- =====================================================================
-- Event Voca – Part 20 data plan (Supabase / Postgres 15+)
-- STATUS: PLAN FOR APPROVAL. Not applied anywhere yet.
--
-- Principles
--  * Multi-tenant: every row carries org_id. RLS on every table.
--  * Devices never hold a service key. The API (Hetzner) mints a short-lived JWT per device
--    with claims {org_id, branch_id, device_id, role:'device'} → devices READ via RLS + Realtime.
--  * All business WRITES go through the API (idempotent mutations) using the service role,
--    or through SECURITY DEFINER RPCs that check permissions. No direct client inserts.
--  * Offline catch-up: every synced table has sync_seq (global sequence, set by trigger on
--    insert/update). Device pulls rows WHERE sync_seq > cursor. Deletes are soft (deleted_at).
--  * Money = integer agorot. Time = timestamptz (UTC).
-- =====================================================================

create extension if not exists pgcrypto;

create sequence if not exists sync_seq_global;
create or replace function touch_sync() returns trigger language plpgsql as $$
begin
  new.sync_seq := nextval('sync_seq_global');
  new.updated_at := now();
  return new;
end $$;

-- ---------- Organization ----------
create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  vat_number text,                      -- ח.פ / ע.מ
  created_at timestamptz not null default now()
);
create table branches (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id),
  name text not null,
  timezone text not null default 'Asia/Jerusalem'
);
create table departments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id),
  branch_id uuid not null references branches(id),
  name text not null
);
create table rooms (                    -- 16 halls
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id),
  branch_id uuid not null references branches(id),
  name text not null,
  capacity int,
  sort int not null default 0
);

-- ---------- People & permissions ----------
create table roles (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id),
  name text not null,                   -- 'מנהל', 'קופאי', 'מלצר', 'שף', 'צ׳קר', 'מארחת', 'ניקיון'
  permissions text[] not null default '{}'
);
create table employees (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id),
  branch_id uuid not null references branches(id),
  auth_user_id uuid unique references auth.users(id),  -- only managers/owners log in with email
  name text not null,
  phone text,
  pin_hash text not null,               -- staff PIN (scrypt), unique per branch → PIN-only login
  pin_lookup text not null,             -- HMAC(pin, branch secret) for O(1) lookup, never the PIN
  active boolean not null default true,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  unique (branch_id, pin_lookup)
);
create table employee_roles (
  employee_id uuid references employees(id),
  role_id uuid references roles(id),
  primary key (employee_id, role_id)
);
create table employee_sessions (
  token_hash text primary key,
  employee_id uuid not null references employees(id),
  device_id uuid,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

-- ---------- Devices & peripherals ----------
create type workstation_purpose as enum
  ('pos','waiter','kitchen','checker','bar','hostess','cleaning','customer_display','manager','bridge');
create type device_status as enum ('pending','active','revoked');

create table devices (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id),
  branch_id uuid not null references branches(id),
  name text not null,
  kind text not null,                   -- pos_terminal / android_handheld / ipad / kds …
  purpose workstation_purpose not null,
  department_id uuid references departments(id),
  room_id uuid references rooms(id),
  kitchen_station_id uuid,              -- fk added below
  assigned_employee_id uuid references employees(id),
  printer_id uuid,
  payment_terminal_id uuid,
  customer_display_for uuid references devices(id), -- customer screen paired to a POS
  kiosk_mode boolean not null default true,
  auto_lock_seconds int not null default 120,
  status device_status not null default 'pending',
  token_hash text unique,
  last_seen_at timestamptz,
  app_version text,
  battery_pct int,
  charging boolean,
  network text,
  outbox_size int,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  sync_seq bigint, updated_at timestamptz, deleted_at timestamptz
);
create table device_pairing_codes (
  token_hash text primary key,
  code text not null,                   -- 6 digits
  device_id uuid not null references devices(id),
  expires_at timestamptz not null,
  used_at timestamptz,
  created_by uuid references employees(id)
);

create table printers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id),
  branch_id uuid not null references branches(id),
  name text not null,
  role text not null,                   -- receipt/kitchen/bar/checker/document
  connection text not null,             -- cloud_prnt / bridge_escpos / webusb / system
  address text,
  bridge_device_id uuid references devices(id),
  paper_width_mm int not null default 80,
  fallback_printer_id uuid references printers(id),
  has_cash_drawer boolean not null default false,
  cloudprnt_secret_hash text,
  status text not null default 'unknown',
  last_error text,
  sync_seq bigint, updated_at timestamptz, deleted_at timestamptz
);
create table payment_terminals (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id),
  branch_id uuid not null references branches(id),
  name text not null,
  provider text not null,               -- approved adapter id
  integration text not null,            -- cloud_api / bridge_ecr / standalone
  external_id text,
  bridge_device_id uuid references devices(id),
  status text not null default 'unknown',
  sync_seq bigint, updated_at timestamptz, deleted_at timestamptz
);

-- ---------- Events, menus, guests ----------
create table events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id),
  branch_id uuid not null references branches(id),
  room_id uuid not null references rooms(id),
  name text not null,
  starts_at timestamptz not null,
  guest_count int not null,
  status text not null default 'planned', -- planned/live/closed
  account_id uuid,                      -- fk below
  sync_seq bigint, updated_at timestamptz, deleted_at timestamptz
);
create table menu_items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id),
  name text not null,
  category text not null,               -- starter/main/side/dessert/drink_soft/drink_alcohol/…
  tags text[] not null default '{}',    -- meat/dairy/fish/cold/hot/vegan/gluten_free
  allergens text[] not null default '{}',
  price_agorot int not null default 0,
  sync_seq bigint, updated_at timestamptz, deleted_at timestamptz
);
create table event_menu_lines (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id),
  event_id uuid not null references events(id),
  menu_item_id uuid not null references menu_items(id),
  course int not null,                  -- 1 = first course
  portion text not null,                -- "200 גר׳"
  quantity int not null,                -- planned plates (guests × portion, editable)
  prep_instructions text not null default '',
  sync_seq bigint, updated_at timestamptz, deleted_at timestamptz
);
create table guests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id),
  event_id uuid not null references events(id),
  name text not null,
  phone text,
  party_size int not null default 1,
  table_label text,
  invite_code text unique,              -- QR on the invitation
  notes text,                           -- allergies / VIP
  sync_seq bigint, updated_at timestamptz, deleted_at timestamptz
);
create table guest_checkins (
  guest_id uuid not null references guests(id),
  event_id uuid not null references events(id),
  org_id uuid not null,
  checked_in_at timestamptz not null default now(),
  arrived_count int not null,
  device_id uuid not null references devices(id),
  employee_id uuid not null references employees(id),
  primary key (guest_id, event_id),     -- ← no duplicate check-ins, even from 2 devices at once
  sync_seq bigint, updated_at timestamptz
);

-- ---------- Kitchen: stations, orders, tickets, CHECKER ----------
create table kitchen_stations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id),
  branch_id uuid not null references branches(id),
  name text not null,                   -- מטבח חם / קר / קינוחים / בר / הכנות
  kind text not null,                   -- kitchen / bar / prep / checker
  rules jsonb not null default '[]',    -- [{categories:[], tagsAny:[]}]
  room_ids uuid[],                      -- null = all rooms
  is_default boolean not null default false,
  printer_id uuid references printers(id),
  sync_seq bigint, updated_at timestamptz, deleted_at timestamptz
);
alter table devices add constraint devices_station_fk foreign key (kitchen_station_id) references kitchen_stations(id);

create table orders (
  id uuid primary key,                  -- client-generated (offline-safe)
  org_id uuid not null references organizations(id),
  branch_id uuid not null references branches(id),
  event_id uuid references events(id),
  room_id uuid references rooms(id),
  table_label text,
  version int not null default 1,
  status text not null default 'open',  -- open/sent/served/closed/void
  created_by uuid not null references employees(id),
  created_at timestamptz not null default now(),
  sync_seq bigint, updated_at timestamptz
);
create table order_items (
  id uuid primary key,
  order_id uuid not null references orders(id),
  org_id uuid not null,
  menu_item_id uuid references menu_items(id),
  name text not null,
  category text not null,
  tags text[] not null default '{}',
  quantity int not null,
  course int not null default 1,
  notes text not null default '',
  -- item lifecycle:  new → cooking → ready (station bump) → checked (checker) → served
  status text not null default 'new',
  station_id uuid references kitchen_stations(id),
  ready_at timestamptz,
  checked_at timestamptz,
  checked_by uuid references employees(id),
  sync_seq bigint, updated_at timestamptz
);
-- A course "fire" for an EVENT: the checker releases course N for a room; stations then see the
-- plate counts for that course; the checker counts plates out until the course is complete.
create table course_fires (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  event_id uuid not null references events(id),
  course int not null,
  fired_at timestamptz,                 -- null = held
  fired_by uuid references employees(id),
  plates_planned int not null,
  plates_out int not null default 0,
  completed_at timestamptz,
  unique (event_id, course),
  sync_seq bigint, updated_at timestamptz
);
create table kds_tickets (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  station_id uuid not null references kitchen_stations(id),
  order_id uuid references orders(id),
  course_fire_id uuid references course_fires(id),
  order_version int,
  kind text not null default 'new',     -- new / update / void / course
  status text not null default 'new',   -- new / started / ready / recalled
  created_at timestamptz not null default now(),
  started_at timestamptz,
  ready_at timestamptz,
  unique (station_id, order_id, order_version), -- one ticket per station per order version
  sync_seq bigint, updated_at timestamptz
);
-- Waiter pickup calls produced by the checker ("אולם 3 · שולחן 12 · מוכן לאיסוף")
create table pickup_calls (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  order_id uuid references orders(id),
  course_fire_id uuid references course_fires(id),
  room_id uuid references rooms(id),
  target_employee_id uuid references employees(id), -- null = all waiters in the room
  created_at timestamptz not null default now(),
  acknowledged_at timestamptz,
  acknowledged_by uuid references employees(id),
  sync_seq bigint, updated_at timestamptz
);

-- ---------- Printing ----------
create table print_rules (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  branch_id uuid not null references branches(id),
  doc_type text not null,               -- receipt/kitchen_ticket/checker_ticket/guest_list/prep_instructions
  filter jsonb not null default '{}',   -- {categories, stationIds, roomIds}
  printer_id uuid not null references printers(id),
  auto boolean not null default true,
  priority int not null default 0,
  sync_seq bigint, updated_at timestamptz, deleted_at timestamptz
);
create table print_jobs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  printer_id uuid not null references printers(id),
  original_printer_id uuid references printers(id),
  doc_type text not null,
  entity_id uuid not null,
  version int not null,
  is_copy boolean not null default false,
  dedupe_key text not null,
  payload jsonb not null,               -- PrintDoc
  status text not null default 'pending', -- pending/sent/printed/failed/moved
  attempts int not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  printed_at timestamptz,
  unique (dedupe_key),                  -- ← never print the same thing twice by accident
  sync_seq bigint, updated_at timestamptz
);

-- ---------- Money ----------
create table accounts (                 -- event account / POS check
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  branch_id uuid not null references branches(id),
  kind text not null,                   -- event / check
  title text not null,
  customer_id uuid,                     -- CRM (other parts)
  total_agorot int not null default 0,
  paid_agorot int not null default 0,
  sync_seq bigint, updated_at timestamptz
);
alter table events add constraint events_account_fk foreign key (account_id) references accounts(id);
create table account_lines (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  account_id uuid not null references accounts(id),
  description text not null,
  amount_agorot int not null,
  vat_rate numeric(5,4) not null,
  created_at timestamptz not null default now()
);
create table payment_intents (
  id uuid primary key,                  -- client-generated = idempotency anchor
  org_id uuid not null,
  branch_id uuid not null,
  account_id uuid not null references accounts(id),
  amount_agorot int not null check (amount_agorot > 0),
  method text not null,                 -- card_integrated / card_standalone / cash
  terminal_id uuid references payment_terminals(id),
  state text not null default 'created',-- created/pending/approved/declined/cancelled/unknown/failed
  provider_ref text,
  approval_code text,
  card_last4 text,
  created_by uuid not null references employees(id),
  created_at timestamptz not null default now(),
  sync_seq bigint, updated_at timestamptz
);
-- Only ONE in-flight payment per account → no double charge even with 2 cashiers.
create unique index one_inflight_payment_per_account
  on payment_intents (account_id) where state in ('created','pending','unknown');

create table payment_events (           -- immutable provider log
  id bigserial primary key,
  intent_id uuid not null references payment_intents(id),
  at timestamptz not null default now(),
  source text not null,                 -- device / webhook / poll / manual
  data jsonb not null
);
create table receipt_sequences (branch_id uuid primary key, last_no bigint not null default 0);
create table receipts (                 -- never deleted; cancellation = credit document
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  branch_id uuid not null,
  number bigint not null,
  kind text not null,                   -- receipt / tax_invoice_receipt / credit
  payment_intent_id uuid references payment_intents(id),
  allocation_number text,               -- "חשבוניות ישראל" (when above threshold)
  amount_agorot int not null,
  vat_agorot int not null,
  issued_at timestamptz not null default now(),
  unique (branch_id, number)
);
create table reconciliation_batches (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  terminal_id uuid not null references payment_terminals(id),
  business_date date not null,
  recorded_agorot int not null,
  settled_agorot int,                   -- entered from acquirer report
  status text not null default 'open',
  unique (terminal_id, business_date)
);

-- ---------- Cleaning & prep ----------
create table cleaning_tasks (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  room_id uuid not null references rooms(id),
  event_id uuid references events(id),
  title text not null,
  due_at timestamptz,
  assigned_employee_id uuid references employees(id),
  done_at timestamptz,
  done_by uuid references employees(id),
  sync_seq bigint, updated_at timestamptz, deleted_at timestamptz
);

-- ---------- Platform ----------
create table idempotency_keys (
  key text primary key,
  org_id uuid not null,
  type text not null,
  device_id uuid,
  ok boolean not null,
  result jsonb,
  created_at timestamptz not null default now()
);
create table audit_log (                -- append-only (no UPDATE/DELETE grants)
  id bigserial primary key,
  org_id uuid not null,
  at timestamptz not null default now(),
  actor_employee_id uuid,
  actor_device_id uuid,
  action text not null,
  target text,
  details jsonb
);
create table settings (                 -- vat_rates[{rate,from}], cash_limit_agorot, min_app_version …
  org_id uuid not null,
  key text not null,
  value jsonb not null,
  primary key (org_id, key)
);

-- ---------- Sync triggers (every synced table) ----------
do $$
declare t text;
begin
  foreach t in array array['devices','printers','payment_terminals','events','menu_items','event_menu_lines',
    'guests','guest_checkins','kitchen_stations','orders','order_items','course_fires','kds_tickets',
    'pickup_calls','print_rules','print_jobs','accounts','payment_intents','cleaning_tasks']
  loop
    execute format('create trigger %I_sync before insert or update on %I for each row execute function touch_sync()', t, t);
    execute format('create index %I_sync_idx on %I (org_id, sync_seq)', t, t);
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

-- ---------- RLS (pattern; repeated per table) ----------
-- Claims come from the JWT the API mints for a device or a signed-in manager.
create or replace function jwt_org() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claims', true)::jsonb->>'org_id','')::uuid $$;
create or replace function jwt_branch() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claims', true)::jsonb->>'branch_id','')::uuid $$;

create policy read_own_branch on events for select
  using (org_id = jwt_org() and branch_id = jwt_branch());
-- …same read policy for every branch-scoped table; NO insert/update/delete policies for clients:
-- writes go through the API (service role) after permission + idempotency checks.

-- Realtime: add the synced tables to the supabase_realtime publication.
-- alter publication supabase_realtime add table kds_tickets, order_items, course_fires, pickup_calls,
--   guest_checkins, payment_intents, print_jobs, devices, printers;

-- =====================================================================
-- Arrival-based auto-fire (per department)
-- Example: table of 10, rule 60% → when 6 have arrived a ticket for 6 first-course plates prints
-- automatically on the department's printer/screen; when all 10 arrive a "completion" ticket for 4.
-- A delay flag (manual, or automatic when the event runs behind schedule) holds firing; on release
-- whatever is due prints at once.
-- =====================================================================
create table auto_fire_rules (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  branch_id uuid not null references branches(id),
  department_id uuid not null references departments(id),
  station_id uuid references kitchen_stations(id),  -- where it prints / shows
  enabled boolean not null default true,
  fire_what text not null,                -- 'course:1' | 'menu_item:<id>' | 'category:bread' …
  threshold_pct int not null check (threshold_pct between 1 and 100), -- 60 = 60% of table seats
  min_guests int not null default 1,      -- never below this
  remainder_mode text not null default 'on_full', -- on_full | after_minutes | none
  remainder_minutes int,
  hold_when_event_delayed boolean not null default true,
  room_ids uuid[],                        -- null = all rooms
  sync_seq bigint, updated_at timestamptz, deleted_at timestamptz
);
create table table_arrivals (             -- fed by hostess check-ins (guests.table_label) or waiter "seated"
  org_id uuid not null,
  event_id uuid not null references events(id),
  table_label text not null,
  seats int not null,
  arrived int not null default 0,
  delayed boolean not null default false, -- manual delay on this table
  primary key (event_id, table_label),
  sync_seq bigint, updated_at timestamptz
);
alter table events add column delayed boolean not null default false; -- whole-event delay (ceremony, speeches)
create table auto_fires (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  rule_id uuid not null references auto_fire_rules(id),
  event_id uuid not null references events(id),
  table_label text not null,
  part text not null,                     -- 'first' | 'completion' | 'full'
  quantity int not null,
  print_job_id uuid references print_jobs(id),
  kds_ticket_id uuid references kds_tickets(id),
  fired_at timestamptz not null default now(),
  unique (rule_id, event_id, table_label, part), -- ← each part fires exactly once
  sync_seq bigint, updated_at timestamptz
);
