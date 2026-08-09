-- Run this in the Supabase Dashboard: SQL Editor > New query

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  title text not null,
  status text default 'todo' check (status in ('todo', 'in_progress', 'done')),
  is_pinned boolean default false not null,
  category text default 'uncategorized' not null,
  created_at timestamptz default now()
);

-- If the table already exists without these columns (e.g. they were added to
-- the app after the table was first created), run this to bring it up to date:
-- alter table tasks add column if not exists is_pinned boolean default false not null;
-- alter table tasks add column if not exists category text default 'uncategorized' not null;

alter table tasks enable row level security;

-- Users can only see, create, update, and delete their own tasks.
create policy "Users can view their own tasks"
  on tasks for select
  using (auth.uid() = user_id);

create policy "Users can insert their own tasks"
  on tasks for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own tasks"
  on tasks for update
  using (auth.uid() = user_id);

create policy "Users can delete their own tasks"
  on tasks for delete
  using (auth.uid() = user_id);
