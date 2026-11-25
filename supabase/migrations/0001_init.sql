-- ===========================================================================
-- DukaanLine AI — initial schema (spec §71)
--
-- Money is stored as integer paise everywhere. There is no numeric/float
-- money column in this database, deliberately.
--
-- Row Level Security is enabled on every tenant table and the default is
-- DENY. A shop can only ever see its own rows.
-- ===========================================================================

create extension if not exists "pgcrypto";

-- --------------------------------------------------------------------------
-- Enums
-- --------------------------------------------------------------------------
create type shop_type   as enum ('sweets', 'water', 'grocery', 'pharmacy');
create type order_type  as enum ('pickup', 'delivery');
create type order_status as enum ('new', 'accepted', 'callback', 'cancelled', 'done');
create type call_outcome as enum ('order_captured','callback_required','no_order','transferred','active');
create type provider_mode as enum ('simulated', 'live');
create type actor_type  as enum ('customer', 'owner', 'agent', 'system');
create type item_unit   as enum ('kg','piece','can','bottle','pack','strip','sachet','roll');

-- --------------------------------------------------------------------------
-- shops
-- --------------------------------------------------------------------------
create table shops (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  type              shop_type not null,
  owner_user_id     uuid references auth.users(id) on delete set null,
  owner_name        text not null,
  owner_wa_phone    text,
  forward_number    text,
  locality          text,
  city              text,
  language_default  text not null default 'hi',
  supported_languages text[] not null default array['hi','en'],
  greeting          jsonb not null default '{}'::jsonb,
  sheet_id          text,
  delivery_areas    text[] not null default '{}',
  min_order_paise   integer not null default 0 check (min_order_paise >= 0),
  open_hours        jsonb not null default '{"open":"09:00","close":"21:00"}'::jsonb,
  timezone          text not null default 'Asia/Kolkata',
  catalogue_version integer not null default 1,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- --------------------------------------------------------------------------
-- shop_memberships — who may act for a shop
-- --------------------------------------------------------------------------
create table shop_memberships (
  id         uuid primary key default gen_random_uuid(),
  shop_id    uuid not null references shops(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  role       text not null default 'owner' check (role in ('owner','staff')),
  created_at timestamptz not null default now(),
  unique (shop_id, user_id)
);
create index on shop_memberships (user_id);

-- Helper: is the calling user a member of this shop?
create or replace function is_shop_member(target_shop uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from shop_memberships m
    where m.shop_id = target_shop and m.user_id = auth.uid()
  );
$$;

-- --------------------------------------------------------------------------
-- menu_items
-- --------------------------------------------------------------------------
create table menu_items (
  id                  uuid primary key default gen_random_uuid(),
  shop_id             uuid not null references shops(id) on delete cascade,
  -- Stable business identity from the sheet, e.g. SWEET-001. NOT the row no.
  external_item_id    text not null,
  sheet_row           integer,
  name                text not null,
  category            text,
  aliases             text[] not null default '{}',
  unit                item_unit not null,
  price_paise         integer not null check (price_paise >= 0),
  in_stock            boolean not null default true,
  needs_prescription  boolean not null default false,
  quantity_step       numeric(10,3) not null default 1 check (quantity_step > 0),
  max_quantity        numeric(10,3) not null default 100 check (max_quantity > 0),
  active              boolean not null default true,
  version             integer not null default 1,
  updated_at          timestamptz not null default now(),
  unique (shop_id, external_item_id)
);
create index on menu_items (shop_id) where active;
create index on menu_items using gin (aliases);

-- --------------------------------------------------------------------------
-- customers
-- --------------------------------------------------------------------------
create table customers (
  id                 uuid primary key default gen_random_uuid(),
  shop_id            uuid not null references shops(id) on delete cascade,
  phone_normalized   text not null,
  name               text,
  preferred_language text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (shop_id, phone_normalized)
);

-- --------------------------------------------------------------------------
-- calls
-- --------------------------------------------------------------------------
create table calls (
  id               uuid primary key default gen_random_uuid(),
  shop_id          uuid not null references shops(id) on delete cascade,
  provider_call_id text,
  caller_phone     text,
  language         text,
  started_at       timestamptz not null default now(),
  ended_at         timestamptz,
  transcript       jsonb not null default '[]'::jsonb,
  tool_log         jsonb not null default '[]'::jsonb,
  outcome          call_outcome not null default 'active',
  mode             provider_mode not null default 'simulated',
  -- Call logs expire; orders are business records and do not (spec §73).
  retention_until  timestamptz,
  unique (shop_id, provider_call_id)
);
create index on calls (shop_id, started_at desc);

-- --------------------------------------------------------------------------
-- orders
-- --------------------------------------------------------------------------
create table orders (
  id                    uuid primary key default gen_random_uuid(),
  -- Human-facing identifier. Never show the UUID (spec §89).
  display_id            text not null,
  shop_id               uuid not null references shops(id) on delete cascade,
  customer_id           uuid references customers(id) on delete set null,
  call_id               uuid references calls(id) on delete set null,
  caller_phone          text,
  customer_name         text,
  type                  order_type not null,
  address_text          text,
  landmark              text,
  -- Line items with their SNAPSHOTTED unit prices.
  items                 jsonb not null,
  total_paise           integer not null check (total_paise >= 0),
  status                order_status not null default 'new',
  language              text,
  customer_confirmed_at timestamptz,
  owner_accepted_at     timestamptz,
  scheduled_for         timestamptz,
  source                text not null default 'voice',
  safety_flags          text[] not null default '{}',
  catalogue_version     integer,
  -- Prevents a retried place_order from creating a second order.
  idempotency_key       text not null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  unique (shop_id, display_id),
  unique (shop_id, idempotency_key),
  -- An order cannot be accepted without the customer having confirmed it.
  constraint accepted_requires_confirmation check (
    owner_accepted_at is null or customer_confirmed_at is not null
  )
);
create index on orders (shop_id, created_at desc);
create index on orders (shop_id, status);

-- --------------------------------------------------------------------------
-- order_events — the audit trail behind every status change
-- --------------------------------------------------------------------------
create table order_events (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references orders(id) on delete cascade,
  shop_id         uuid not null references shops(id) on delete cascade,
  event_type      text not null,
  previous_status order_status,
  new_status      order_status,
  actor_type      actor_type not null,
  actor_id        text,
  reason          text,
  metadata        jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now()
);
create index on order_events (order_id, created_at);

-- --------------------------------------------------------------------------
-- message_events — outbound messaging, with HONEST delivery state
-- --------------------------------------------------------------------------
create table message_events (
  id                  uuid primary key default gen_random_uuid(),
  shop_id             uuid not null references shops(id) on delete cascade,
  order_id            uuid references orders(id) on delete cascade,
  channel             text not null,
  recipient_type      text not null check (recipient_type in ('owner','customer')),
  provider_message_id text,
  template_name       text,
  -- 'delivered' is only ever written from a provider delivery webhook, never
  -- because an API call returned 200 (spec §64).
  status              text not null default 'queued'
                      check (status in ('queued','sent','delivered','failed','simulated')),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index on message_events (shop_id, created_at desc);

-- --------------------------------------------------------------------------
-- catalogue_sync_logs
-- --------------------------------------------------------------------------
create table catalogue_sync_logs (
  id           uuid primary key default gen_random_uuid(),
  shop_id      uuid not null references shops(id) on delete cascade,
  started_at   timestamptz not null default now(),
  completed_at timestamptz,
  rows_read    integer,
  rows_changed integer,
  status       text not null default 'running',
  errors       jsonb not null default '[]'::jsonb,
  source       text
);
create index on catalogue_sync_logs (shop_id, started_at desc);

-- --------------------------------------------------------------------------
-- notifications
-- --------------------------------------------------------------------------
create table notifications (
  id                uuid primary key default gen_random_uuid(),
  shop_id           uuid not null references shops(id) on delete cascade,
  type              text not null,
  title             text not null,
  message           text,
  related_entity_id text,
  read_at           timestamptz,
  created_at        timestamptz not null default now()
);
create index on notifications (shop_id, created_at desc) where read_at is null;

-- ===========================================================================
-- Row Level Security — default deny, membership grants access
-- ===========================================================================
alter table shops               enable row level security;
alter table shop_memberships    enable row level security;
alter table menu_items          enable row level security;
alter table customers           enable row level security;
alter table calls               enable row level security;
alter table orders              enable row level security;
alter table order_events        enable row level security;
alter table message_events      enable row level security;
alter table catalogue_sync_logs enable row level security;
alter table notifications       enable row level security;

create policy shop_read   on shops for select using (is_shop_member(id));
create policy shop_update on shops for update using (is_shop_member(id));

create policy membership_self on shop_memberships
  for select using (user_id = auth.uid());

-- One policy shape for every tenant table: you see your shop's rows, nothing
-- else. The service role bypasses RLS for server-side writes.
create policy tenant_all on menu_items
  for all using (is_shop_member(shop_id)) with check (is_shop_member(shop_id));
create policy tenant_all on customers
  for all using (is_shop_member(shop_id)) with check (is_shop_member(shop_id));
create policy tenant_all on calls
  for all using (is_shop_member(shop_id)) with check (is_shop_member(shop_id));
create policy tenant_all on orders
  for all using (is_shop_member(shop_id)) with check (is_shop_member(shop_id));
create policy tenant_all on order_events
  for all using (is_shop_member(shop_id)) with check (is_shop_member(shop_id));
create policy tenant_all on message_events
  for all using (is_shop_member(shop_id)) with check (is_shop_member(shop_id));
create policy tenant_all on catalogue_sync_logs
  for all using (is_shop_member(shop_id)) with check (is_shop_member(shop_id));
create policy tenant_all on notifications
  for all using (is_shop_member(shop_id)) with check (is_shop_member(shop_id));

-- --------------------------------------------------------------------------
-- updated_at maintenance
-- --------------------------------------------------------------------------
create or replace function touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger t_shops_updated    before update on shops
  for each row execute function touch_updated_at();
create trigger t_orders_updated   before update on orders
  for each row execute function touch_updated_at();
create trigger t_customers_updated before update on customers
  for each row execute function touch_updated_at();
create trigger t_messages_updated before update on message_events
  for each row execute function touch_updated_at();
