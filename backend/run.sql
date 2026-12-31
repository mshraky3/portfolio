-- Private daily page (/run on the API). Own tables in the `portfolio` schema.
-- Additive and safe to re-run. The role `portfolio_app` gets no DELETE: a
-- mistake is marked void, never erased.

create table if not exists portfolio.run_items (
  id bigserial primary key,
  slug text unique,
  sort int not null default 1000,
  lane text not null,
  title text not null,
  why text,
  body text,             -- the message to copy
  url text,
  status text not null default 'ready' check (status in ('ready', 'sent', 'skipped')),
  reason text,
  not_before date,
  created_at timestamptz not null default now(),
  done_at timestamptz
);
create index if not exists run_items_queue_idx on portfolio.run_items (status, sort, id);

create table if not exists portfolio.run_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  day date not null,     -- the day in Riyadh
  kind text not null check (kind in ('sent', 'reply', 'interview', 'offer', 'payment', 'contract', 'skip', 'idea')),
  lane text,
  item_id bigint references portfolio.run_items (id),
  who text not null,
  note text,
  amount numeric(12, 2),
  void boolean not null default false
);
create index if not exists run_log_day_idx on portfolio.run_log (day, kind) where not void;

create table if not exists portfolio.run_kv (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- Only hashes of sign-in links and sessions are stored.
create table if not exists portfolio.run_auth (
  hash text primary key,
  kind text not null check (kind in ('link', 'session')),
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'portfolio_app') then
    grant select, insert, update on portfolio.run_items, portfolio.run_log, portfolio.run_kv, portfolio.run_auth to portfolio_app;
    grant usage, select on all sequences in schema portfolio to portfolio_app;
  end if;
end $$;

-- Steps with a date that are not a message to anyone (check a passport, review
-- the numbers). They show up on their day and never make a day count.
alter table portfolio.run_items add column if not exists counts boolean not null default true;
alter table portfolio.run_log drop constraint if exists run_log_kind_check;
alter table portfolio.run_log add constraint run_log_kind_check
  check (kind in ('sent', 'reply', 'interview', 'offer', 'project', 'payment', 'contract', 'skip', 'idea', 'task'));
