/** Safe to run on every start: only creates what is missing. */
export const SCHEMA = `
create table if not exists users (
  id text primary key, email text not null unique, name text not null, password_hash text not null,
  plan text not null default 'free', stripe_customer_id text unique,
  gmail_email text, gmail_refresh_enc text, created_at timestamptz not null default now()
);
create table if not exists sessions (
  token_hash text primary key, user_id text not null references users(id) on delete cascade, expires_at timestamptz not null
);
create table if not exists login_attempts (key text not null, at timestamptz not null default now());
create index if not exists login_attempts_key on login_attempts(key, at);
create table if not exists profiles (
  user_id text primary key references users(id) on delete cascade,
  field text not null, role text not null, years int not null, highlights text not null, link text not null default '',
  city text not null, lat double precision, lng double precision, radius_mi int not null,
  remote boolean not null, in_person boolean not null, ai jsonb not null, updated_at timestamptz not null default now()
);
create table if not exists searches (
  id text primary key, user_id text not null references users(id) on delete cascade,
  status text not null default 'running', stage text not null default 'searching', error text,
  candidates int not null default 0, checked int not null default 0, kept int not null default 0,
  demo boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists searches_user on searches(user_id, created_at);
create unique index if not exists searches_one_running on searches(user_id) where status = 'running';
create table if not exists opportunities (
  id text primary key, user_id text not null references users(id) on delete cascade,
  search_id text not null references searches(id) on delete cascade, rank int not null, demo boolean not null default false,
  url text not null, name text not null, kind text not null, organizer text not null, summary text not null,
  remote boolean not null, place text not null, distance_mi int, deadline date, contact_email text, apply_url text,
  quote text not null, reasons jsonb not null, score int not null, parts jsonb not null,
  status text not null default 'new', subject text not null default '', body text not null default '',
  sent_at timestamptz, sent_via text, follow_up_at date, created_at timestamptz not null default now(),
  unique (user_id, url)
);
create table if not exists proofs (
  id text primary key, user_id text not null references users(id) on delete cascade,
  opportunity_id text not null references opportunities(id) on delete cascade,
  kind text not null, filename text not null, mime text not null, size int not null, data bytea not null,
  created_at timestamptz not null default now()
);
`;
