create table if not exists app_secrets (
  name text primary key,
  value text not null,
  created_at timestamptz not null default now()
);

create table if not exists users (
  id uuid primary key,
  name text not null,
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_user_id_idx on sessions (user_id);
create index if not exists sessions_expires_at_idx on sessions (expires_at);

create table if not exists auth_rate_limits (
  key text primary key,
  count integer not null,
  window_start timestamptz not null
);

create table if not exists categories (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('income', 'expense', 'both')),
  color text not null,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create index if not exists categories_user_id_idx on categories (user_id);

create table if not exists transactions (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  category_id uuid not null references categories(id),
  description text not null,
  amount_cents integer not null check (amount_cents > 0),
  type text not null check (type in ('income', 'expense')),
  payment_method text not null check (
    payment_method in ('pix', 'credit_card', 'debit_card', 'cash', 'transfer', 'boleto')
  ),
  occurred_on date not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists transactions_user_date_idx on transactions (user_id, occurred_on desc);
create index if not exists transactions_user_category_idx on transactions (user_id, category_id);

create table if not exists budgets (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  category_id uuid not null references categories(id) on delete cascade,
  year_month text not null,
  limit_cents integer not null check (limit_cents > 0),
  unique (user_id, category_id, year_month)
);

create index if not exists budgets_user_month_idx on budgets (user_id, year_month);

create table if not exists goals (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  name text not null,
  target_cents integer not null check (target_cents > 0),
  current_cents integer not null default 0 check (current_cents >= 0),
  deadline date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists goals_user_id_idx on goals (user_id);
