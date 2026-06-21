-- Выполните этот SQL в Supabase: Project -> SQL Editor -> New query -> вставить -> Run

create table if not exists user_states (
  user_id text primary key,        -- telegram user id (как строка)
  username text,
  first_name text,
  state jsonb not null,            -- весь стейт приложения единым JSON
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Индекс для быстрого поиска (на будущее, если понадобится)
create index if not exists idx_user_states_updated_at on user_states (updated_at);
